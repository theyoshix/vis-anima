/**
 * Glue editing: creating, tuning and removing glue between two art meshes,
 * and keeping it valid when a mesh's vertices change.
 *
 * Pairs are found automatically: outline vertices of the two meshes that
 * lie within a distance of each other in the rest pose, each used at most
 * once, closest first. Gluing is for seams, so interior vertices (which may
 * merely overlap the other mesh) are left alone.
 *
 * @module
 */
import { meshOutlines } from '@vis-anima/authoring';
import type { ArtMesh, Glue, Id, Model } from '@vis-anima/core';
import { poseRig } from './rig-pose.js';

/** A starting distance for finding pairs, in canvas pixels. */
export const DEFAULT_GLUE_DISTANCE = 8;

/**
 * Every mesh's vertices on the canvas in the rest pose (all parameters at
 * their defaults), before any glue.
 *
 * @param model - The model.
 * @returns Positions by mesh id.
 */
export function restPositions(model: Model): Map<Id, Float32Array> {
  const defaults = new Map(model.parameters.map((p) => [p.id, p.default]));
  return poseRig(model, (id) => defaults.get(id) ?? 0).meshes;
}

/**
 * Finds the vertex pairs to glue between two meshes: outline vertices
 * within `distance` of each other in the rest pose, closest first, each
 * vertex in one pair at most.
 *
 * @param model - The model.
 * @param first - The first mesh's id.
 * @param second - The second mesh's id.
 * @param distance - Largest gap, in canvas pixels.
 * @returns Flat pairs: a vertex of the first mesh, then one of the second.
 */
export function findGluePairs(model: Model, first: Id, second: Id, distance: number): number[] {
  const a = model.meshes.find((m) => m.id === first);
  const b = model.meshes.find((m) => m.id === second);
  if (!a || !b) return [];
  const rest = restPositions(model);
  const pa = rest.get(first);
  const pb = rest.get(second);
  if (!pa || !pb) return [];
  const limit = distance / model.canvas.pixelsPerUnit;
  const outlineA = [...new Set(meshOutlines(a.indices).flat())];
  const outlineB = [...new Set(meshOutlines(b.indices).flat())];
  const candidates: [number, number, number][] = [];
  for (const i of outlineA)
    for (const j of outlineB) {
      const d = Math.hypot(pa[i * 2]! - pb[j * 2]!, pa[i * 2 + 1]! - pb[j * 2 + 1]!);
      if (d <= limit) candidates.push([d, i, j]);
    }
  candidates.sort((x, y) => x[0] - y[0]);
  const usedA = new Set<number>();
  const usedB = new Set<number>();
  const pairs: number[] = [];
  for (const [, i, j] of candidates) {
    if (usedA.has(i) || usedB.has(j)) continue;
    usedA.add(i);
    usedB.add(j);
    pairs.push(i, j);
  }
  return pairs;
}

/**
 * A glue id no other glue has.
 *
 * @param model - The model.
 * @returns The id.
 */
function newGlueId(model: Model): Id {
  const taken = new Set((model.glue ?? []).map((g) => g.id));
  let n = taken.size + 1;
  while (taken.has(`Glue${n}`)) n++;
  return `Glue${n}`;
}

/** The result of {@link addGlue}. */
export interface AddGlueResult {
  /** The new model. */
  model: Model;
  /** The new glue's id. */
  id: Id;
}

/**
 * Glues two meshes where their outlines meet.
 *
 * @param model - The model.
 * @param first - The first mesh's id.
 * @param second - The second mesh's id.
 * @param distance - Largest gap to glue, in canvas pixels.
 * @returns The new model and the glue's id.
 * @throws Error when the meshes are the same, already glued, or have no outline vertices that close.
 */
export function addGlue(model: Model, first: Id, second: Id, distance: number): AddGlueResult {
  /**
   * A mesh's display name.
   *
   * @param id - Mesh id.
   * @returns Its name.
   */
  const name = (id: Id) => model.meshes.find((m) => m.id === id)?.name ?? id;
  if (first === second) throw new Error('Glue joins two different meshes.');
  const glued = (model.glue ?? []).some(
    (g) => g.meshes.includes(first) && g.meshes.includes(second),
  );
  if (glued) throw new Error(`${name(first)} and ${name(second)} are already glued.`);
  const pairs = findGluePairs(model, first, second, distance);
  if (!pairs.length)
    throw new Error(
      `No outline vertices of ${name(first)} and ${name(second)} are within ${distance} px of each other.`,
    );
  const id = newGlueId(model);
  const glue: Glue = {
    id,
    name: `${name(first)} + ${name(second)}`,
    meshes: [first, second],
    pairs: Uint16Array.from(pairs),
    weights: new Float32Array(pairs.length / 2).fill(0.5),
    intensity: 1,
  };
  return { model: { ...model, glue: [...(model.glue ?? []), glue] }, id };
}

/** Settings of a glue that can be changed. */
export interface GluePatch {
  /** New name. */
  name?: string;
  /** New strength, 0 to 1. */
  intensity?: number;
  /** One meeting point for every pair, 0 (at the first mesh) to 1 (at the second). */
  weight?: number;
}

/**
 * Changes a glue's name, strength or meeting point.
 *
 * @param model - The model.
 * @param id - Glue id.
 * @param patch - What to change.
 * @returns The new model.
 */
export function updateGlue(model: Model, id: Id, patch: GluePatch): Model {
  /**
   * Keeps a value between 0 and 1.
   *
   * @param v - The value.
   * @returns It, clamped.
   */
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return {
    ...model,
    glue: (model.glue ?? []).map((g) =>
      g.id !== id
        ? g
        : {
            ...g,
            ...(patch.name !== undefined && { name: patch.name }),
            ...(patch.intensity !== undefined && { intensity: clamp(patch.intensity) }),
            ...(patch.weight !== undefined && {
              weights: new Float32Array(g.weights.length).fill(clamp(patch.weight)),
            }),
          },
    ),
  };
}

/**
 * Finds the pairs again, for example after the meshes were moved or edited.
 * The strength and the meeting point (of the first pair) are kept.
 *
 * @param model - The model.
 * @param id - Glue id.
 * @param distance - Largest gap to glue, in canvas pixels.
 * @returns The new model.
 * @throws Error when no outline vertices are that close any more.
 */
export function repairGlue(model: Model, id: Id, distance: number): Model {
  const glue = model.glue?.find((g) => g.id === id);
  if (!glue) return model;
  const pairs = findGluePairs(model, glue.meshes[0], glue.meshes[1], distance);
  if (!pairs.length) throw new Error(`No outline vertices are within ${distance} px any more.`);
  return {
    ...model,
    glue: (model.glue ?? []).map((g) =>
      g.id !== id
        ? g
        : {
            ...g,
            pairs: Uint16Array.from(pairs),
            weights: new Float32Array(pairs.length / 2).fill(g.weights[0] ?? 0.5),
          },
    ),
  };
}

/**
 * Removes a glue.
 *
 * @param model - The model.
 * @param id - Glue id.
 * @returns The new model.
 */
export function deleteGlue(model: Model, id: Id): Model {
  return { ...model, glue: (model.glue ?? []).filter((g) => g.id !== id) };
}

/**
 * Lists the glue a mesh takes part in.
 *
 * @param model - The model.
 * @param mesh - Mesh id.
 * @returns The glue.
 */
export function gluesOf(model: Model, mesh: Id): Glue[] {
  return (model.glue ?? []).filter((g) => g.meshes.includes(mesh));
}

/**
 * Keeps glue valid after a mesh's vertices were renumbered (by deleting
 * vertices or re-meshing): each glued vertex is found again by its texture
 * coordinates, which an edit never changes for a vertex it keeps. Pairs
 * whose vertex is gone are dropped.
 *
 * @param model - The model after the edit.
 * @param before - The mesh before the edit.
 * @returns The model with its glue renumbered.
 */
export function remapGlue(model: Model, before: ArtMesh): Model {
  const after = model.meshes.find((m) => m.id === before.id);
  if (!after || !model.glue?.some((g) => g.meshes.includes(before.id))) return model;
  const byUv = new Map<string, number>();
  for (let i = 0; i < after.uvs.length / 2; i++)
    byUv.set(`${after.uvs[i * 2]},${after.uvs[i * 2 + 1]}`, i);
  /**
   * Finds an old vertex in the edited mesh.
   *
   * @param old - The vertex index before the edit.
   * @returns Its index now, or -1 when it is gone.
   */
  const find = (old: number): number =>
    byUv.get(`${before.uvs[old * 2]},${before.uvs[old * 2 + 1]}`) ?? -1;
  return {
    ...model,
    glue: model.glue.map((g) => {
      const side = g.meshes.indexOf(before.id);
      if (side < 0) return g;
      const pairs: number[] = [];
      const weights: number[] = [];
      for (let k = 0; k * 2 + 1 < g.pairs.length; k++) {
        const pair = [g.pairs[k * 2]!, g.pairs[k * 2 + 1]!];
        const moved = find(pair[side]!);
        if (moved < 0) continue;
        pair[side] = moved;
        pairs.push(...pair);
        weights.push(g.weights[k] ?? 0.5);
      }
      return { ...g, pairs: Uint16Array.from(pairs), weights: Float32Array.from(weights) };
    }),
  };
}

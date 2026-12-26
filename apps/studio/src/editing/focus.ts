/**
 * What to zoom in on for a selection: the area its points cover.
 *
 * @module
 */
import type { Id, Model } from '@vis-anima/core';
import { isInside, type Bounds } from './deformers.js';
import { selectionBounds } from './point-transform.js';
import type { RigPose } from './rig-pose.js';

/**
 * Checks whether a part holds an object, directly or further down.
 *
 * @param model - The model.
 * @param part - The object's own part, or null.
 * @param ancestor - The part that may hold it.
 * @returns True when it does.
 */
function isInPart(model: Model, part: Id | null, ancestor: Id): boolean {
  let current = part;
  for (let guard = 0; current && guard <= model.parts.length; guard++) {
    if (current === ancestor) return true;
    current = model.parts.find((p) => p.id === current)?.parent ?? null;
  }
  return false;
}

/**
 * The area the selection covers on the canvas. With several points selected
 * that is those points; otherwise it is the selected meshes and lattices, and
 * every mesh that the selected deformers and parts hold.
 *
 * @param model - The model.
 * @param pose - Where everything is in the current pose.
 * @param selection - Selected ids; the points belong to the first.
 * @param points - Selected point indices.
 * @returns The area, or null when the selection covers nothing.
 */
export function focusBounds(
  model: Model,
  pose: Pick<RigPose, 'meshes' | 'lattices'>,
  selection: readonly Id[],
  points: readonly number[],
): Bounds | null {
  const first = selection[0];
  const own = first ? (pose.meshes.get(first) ?? pose.lattices.get(first)) : undefined;
  if (own && points.length > 1) return selectionBounds(own, points);

  const shapes: Float32Array[] = [];
  for (const id of selection) {
    const lattice = pose.lattices.get(id);
    if (lattice) shapes.push(lattice);
  }
  for (const mesh of model.meshes) {
    const held = selection.some(
      (id) => mesh.id === id || isInside(model, mesh.id, id) || isInPart(model, mesh.part, id),
    );
    const shape = held ? pose.meshes.get(mesh.id) : undefined;
    if (shape) shapes.push(shape);
  }
  const covered = shapes
    .filter((shape) => shape.length > 1)
    .map((shape) =>
      selectionBounds(
        shape,
        Array.from({ length: shape.length / 2 }, (_, i) => i),
      ),
    );
  if (!covered.length) return null;
  return {
    minX: Math.min(...covered.map((b) => b.minX)),
    minY: Math.min(...covered.map((b) => b.minY)),
    maxX: Math.max(...covered.map((b) => b.maxX)),
    maxY: Math.max(...covered.map((b) => b.maxY)),
  };
}

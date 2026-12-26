/**
 * Rings on the character for posing it by hand: which there are, where each
 * sits, and what dragging one does to the parameters.
 *
 * @module
 */
import type { Id, Model, ParameterDef } from '@vis-anima/core';
import { boundsOf } from './autorig.js';
import { parametersMoving, partsOf, type CharacterPart } from './parts.js';
import { poseRig } from './rig-pose.js';

/** The spot on a mesh a ring stays on. */
export interface RingAnchor {
  /** The mesh. */
  mesh: Id;
  /** The vertices around the spot, and how much each counts, adding up to 1. */
  vertices: readonly (readonly [index: number, weight: number])[];
}

/** A parameter that follows one direction of a drag. */
export interface RingAxis {
  /** The parameter. */
  parameter: Id;
  /** The direction it follows. */
  along: 'x' | 'y';
  /** 1 when dragging right or down raises it, -1 when it lowers it. */
  sign: 1 | -1;
}

/** A ring to drag. */
export interface PoseRing {
  /** Stable id, such as `head`. */
  id: string;
  /** What it moves, such as "Left hand". */
  name: string;
  /** The part it belongs to. */
  part: CharacterPart;
  /** Where it sits. */
  anchor: RingAnchor;
  /** Parameters that follow the drag's direction. */
  axes: RingAxis[];
  /** Parameters worked out so that the anchor stays under the pointer; empty when `axes` are used. */
  reach: Id[];
}

/** Looks up a parameter's value. */
type ValueOf = (id: Id) => number;

/** Drag, in screen pixels, that takes an axis from its middle to its end. */
const THROW_PX = 80;
/** Steps each parameter's range is divided into when choosing a pose to start from. */
const GRID = 14;
/** How much joints bending differently counts against a pose, as a share of the whole reach. */
const EASE = 0.2;

/**
 * Poses one mesh, without the rest of the model.
 *
 * @param model - The model.
 * @param id - The mesh.
 * @returns A function from parameter values to its canvas positions.
 */
function posedAlone(model: Model, id: Id): (valueOf: ValueOf) => Float32Array {
  const deformers = new Map(model.deformers.map((d) => [d.id, d]));
  const meshes = model.meshes.filter((m) => m.id === id);
  const chain = [];
  for (let at = meshes[0]?.parentDeformer; at;) {
    const deformer = deformers.get(at);
    if (!deformer) break;
    chain.push(deformer);
    deformers.delete(at);
    at = deformer.parentDeformer;
  }
  const alone: Model = { ...model, meshes, deformers: chain };
  return (valueOf) => poseRig(alone, valueOf).meshes.get(id) ?? new Float32Array();
}

/**
 * Where a spot on a mesh is.
 *
 * @param anchor - The spot.
 * @param positions - The mesh's vertices.
 * @returns Its x and y.
 */
function spotOn(anchor: RingAnchor, positions: Float32Array): [number, number] {
  let x = 0;
  let y = 0;
  for (const [i, weight] of anchor.vertices) {
    x += weight * (positions[i * 2] ?? 0);
    y += weight * (positions[i * 2 + 1] ?? 0);
  }
  return [x, y];
}

/**
 * Where a ring is.
 *
 * @param model - The model.
 * @param anchor - The spot it stays on.
 * @param valueOf - Parameter values.
 * @returns Canvas x and y.
 */
export function ringPoint(model: Model, anchor: RingAnchor, valueOf: ValueOf): [number, number] {
  return spotOn(anchor, posedAlone(model, anchor.mesh)(valueOf));
}

/**
 * Finds the spot on some meshes at a point, or the vertex nearest it when
 * none of them covers it.
 *
 * @param model - The model.
 * @param rest - Vertex positions by mesh.
 * @param ids - The meshes to look in; later ones are tried first, being in front.
 * @param x - Canvas x.
 * @param y - Canvas y.
 * @returns The spot, or null when the meshes have no vertices.
 */
function anchorNear(
  model: Model,
  rest: ReadonlyMap<Id, Float32Array>,
  ids: readonly Id[],
  x: number,
  y: number,
): RingAnchor | null {
  for (const mesh of [...ids].reverse()) {
    const at = rest.get(mesh) ?? new Float32Array();
    const { indices } = model.meshes.find((m) => m.id === mesh) ?? { indices: [] };
    for (let k = 0; k + 2 < indices.length; k += 3) {
      const [a, b, c] = [indices[k], indices[k + 1], indices[k + 2]] as [number, number, number];
      const [ax, ay] = [at[a * 2] as number, at[a * 2 + 1] as number];
      const [bx, by] = [(at[b * 2] as number) - ax, (at[b * 2 + 1] as number) - ay];
      const [cx, cy] = [(at[c * 2] as number) - ax, (at[c * 2 + 1] as number) - ay];
      const area = bx * cy - by * cx;
      if (!area) continue;
      const u = ((x - ax) * cy - (y - ay) * cx) / area;
      const v = (bx * (y - ay) - by * (x - ax)) / area;
      if (u >= 0 && v >= 0 && u + v <= 1)
        return {
          mesh,
          vertices: [
            [a, 1 - u - v],
            [b, u],
            [c, v],
          ],
        };
    }
  }
  let best: RingAnchor | null = null;
  let distance = Infinity;
  for (const mesh of ids) {
    const at = rest.get(mesh) ?? [];
    for (let i = 0; i + 1 < at.length; i += 2) {
      const d = Math.hypot((at[i] as number) - x, (at[i + 1] as number) - y);
      if (d < distance) {
        distance = d;
        best = { mesh, vertices: [[i / 2, 1]] };
      }
    }
  }
  return best;
}

/**
 * Finds the middle of what a parameter moves most, such as the hand for the wrist.
 *
 * @param model - The model.
 * @param rest - Vertex positions at the defaults, by mesh.
 * @param ids - The meshes to look in.
 * @param def - The parameter.
 * @param defaults - Every parameter's default.
 * @returns The spot there, or null when nothing moves.
 */
function mostMoved(
  model: Model,
  rest: ReadonlyMap<Id, Float32Array>,
  ids: readonly Id[],
  def: ParameterDef,
  defaults: ValueOf,
): RingAnchor | null {
  const end = poseRig(model, (id) => (id === def.id ? def.max : defaults(id))).meshes;
  const moved: [number, number, number][] = [];
  for (const id of ids) {
    const a = rest.get(id) ?? [];
    const b = end.get(id) ?? [];
    for (let i = 0; i + 1 < a.length; i += 2) {
      const x = a[i] as number;
      const y = a[i + 1] as number;
      moved.push([Math.hypot((b[i] as number) - x, (b[i + 1] as number) - y), x, y]);
    }
  }
  const most = moved.reduce((max, [d]) => Math.max(max, d), 0);
  if (!(most > 1e-6)) return null;
  const far = moved.filter(([d]) => d > most / 2);
  const x = far.reduce((sum, p) => sum + p[1], 0) / far.length;
  const y = far.reduce((sum, p) => sum + p[2], 0) / far.length;
  return anchorNear(model, rest, ids, x, y);
}

/**
 * Works out a model's rings: one for each of the head, body, hands and tail
 * that has standard parameters moving it.
 *
 * @param model - The model.
 * @returns The rings.
 */
function findRings(model: Model): PoseRing[] {
  const defs = new Map(model.parameters.map((p) => [p.id, p]));
  /**
   * A parameter's default.
   *
   * @param id - The parameter.
   * @returns Its default value.
   */
  const defaults: ValueOf = (id) => defs.get(id)?.default ?? 0;
  const parts = new Map(partsOf(model).map((p) => [p.id, p]));
  const rest = poseRig(model, defaults).meshes;
  const rings: PoseRing[] = [];

  /**
   * Adds a ring whose parameters follow the drag's direction.
   *
   * @param id - Ring id.
   * @param name - What it moves.
   * @param part - Its part.
   * @param anchor - Where it sits.
   * @param wanted - Parameters and the direction each follows.
   */
  const addAxes = (
    id: string,
    name: string,
    part: CharacterPart,
    anchor: RingAnchor | null,
    wanted: readonly (readonly [Id, 'x' | 'y'])[],
  ) => {
    if (!anchor) return;
    const { own, shared } = parametersMoving(model, part.ids);
    const axes = wanted.flatMap(([parameter, along]): RingAxis[] => {
      const def = defs.get(parameter);
      if (!def || !(own.includes(parameter) || shared.includes(parameter))) return [];
      const [low, high] = [def.min, def.max].map((v) =>
        ringPoint(model, anchor, (p) => (p === parameter ? v : defaults(p))),
      ) as [[number, number], [number, number]];
      const k = along === 'x' ? 0 : 1;
      return [{ parameter, along, sign: high[k] < low[k] ? -1 : 1 }];
    });
    if (axes.length) rings.push({ id, name, part, anchor, axes, reach: [] });
  };

  const face = parts.get('face');
  if (face) {
    const b = boundsOf(rest, face.ids);
    // On the hair above the face, so as not to cover it.
    const on = parts.get('hairFront')?.ids ?? face.ids;
    const anchor = anchorNear(
      model,
      rest,
      on,
      (b.minX + b.maxX) / 2,
      b.minY - (b.maxY - b.minY) * 0.3,
    );
    addAxes('head', 'Head', face, anchor, [
      ['ParamAngleX', 'x'],
      ['ParamAngleY', 'y'],
    ]);
  }
  for (const side of ['L', 'R']) {
    const part = parts.get(`arm${side}`);
    if (!part) continue;
    const { own } = parametersMoving(model, part.ids);
    /**
     * Finds this arm's own parameter; which letter is on which side varies between models.
     *
     * @param pattern - What its id looks like.
     * @returns The parameter, if any.
     */
    const pick = (pattern: RegExp) => defs.get(own.find((p) => pattern.test(p)) ?? '');
    const arm = pick(/^ParamArm[LR]A$/);
    const forearm = pick(/^ParamForearm[LR]$/);
    const tip = pick(/^ParamHand[LR]$/) ?? forearm ?? arm;
    const anchor = tip && mostMoved(model, rest, part.ids, tip, defaults);
    const reach = [arm, forearm].flatMap((def) => def?.id ?? []);
    if (anchor && reach.length)
      rings.push({
        id: `hand${side}`,
        name: `${side === 'L' ? 'Left' : 'Right'} hand`,
        part,
        anchor,
        axes: [],
        reach,
      });
  }
  const body = parts.get('body');
  if (body) {
    const b = boundsOf(rest, body.ids);
    const anchor = anchorNear(
      model,
      rest,
      body.ids,
      (b.minX + b.maxX) / 2,
      b.minY + (b.maxY - b.minY) * 0.3,
    );
    addAxes('body', 'Body', body, anchor, [
      ['ParamBodyAngleX', 'x'],
      ['ParamBodyAngleZ', 'x'],
      ['ParamBodyAngleY', 'y'],
    ]);
  }
  const tail = parts.get('tail');
  const swing = defs.get('ParamTail');
  if (tail && swing)
    addAxes('tail', 'Tail', tail, mostMoved(model, rest, tail.ids, swing, defaults), [
      ['ParamTail', 'x'],
    ]);
  return rings;
}

/** Rings already worked out. */
const known = new WeakMap<Model, PoseRing[]>();

/**
 * A model's rings, worked out once per model.
 *
 * @param model - The model.
 * @returns The rings.
 */
export function ringsOf(model: Model): PoseRing[] {
  let rings = known.get(model);
  if (!rings) known.set(model, (rings = findRings(model)));
  return rings;
}

/**
 * What dragging a ring does.
 *
 * @param model - The model.
 * @param ring - The ring.
 * @param from - Parameter values when the drag began.
 * @param dx - Distance dragged right, in canvas units.
 * @param dy - Distance dragged down, in canvas units.
 * @param scale - Screen pixels per canvas unit.
 * @returns New values for the parameters it sets.
 */
export function dragRing(
  model: Model,
  ring: PoseRing,
  from: ValueOf,
  dx: number,
  dy: number,
  scale: number,
): Record<Id, number> {
  if (ring.reach.length) {
    const [x, y] = ringPoint(model, ring.anchor, from);
    return reachFor(model, ring.anchor, ring.reach, from, [x + dx, y + dy]);
  }
  const out: Record<Id, number> = {};
  for (const { parameter, along, sign } of ring.axes) {
    const def = model.parameters.find((p) => p.id === parameter);
    if (!def) continue;
    const share = ((along === 'x' ? dx : dy) * scale * sign) / THROW_PX;
    const value = from(parameter) + (share * (def.max - def.min)) / 2;
    out[parameter] = Math.min(def.max, Math.max(def.min, value));
  }
  return out;
}

/**
 * Finds the parameter values that bring a spot near a point. Works for
 * any rig, since it only looks at where the spot ends up.
 *
 * Searches a grid over the whole range, then ever closer around the best
 * pose; slopes would be no help, as they change abruptly at every key. Poses
 * where the joints bend together are preferred: they sweep a hand smoothly
 * from low to high, where the nearest pose alone would twist the arm and
 * flip between extremes.
 *
 * @param model - The model.
 * @param anchor - The spot.
 * @param ids - The parameters to use.
 * @param from - Values of the other parameters.
 * @param target - Where to bring the spot, on the canvas.
 * @returns Values for `ids`, within their ranges.
 */
export function reachFor(
  model: Model,
  anchor: RingAnchor,
  ids: readonly Id[],
  from: ValueOf,
  target: readonly [number, number],
): Record<Id, number> {
  const defs = ids.flatMap((id) => model.parameters.find((p) => p.id === id) ?? []);
  const pose = posedAlone(model, anchor.mesh);
  const rest = defs.map((d) => (d.default - d.min) / (d.max - d.min || 1));
  /**
   * Where a pose puts the spot.
   *
   * @param t - Each parameter as a share of its range.
   * @returns Canvas x and y.
   */
  const place = (t: readonly number[]) =>
    spotOn(
      anchor,
      pose((id) => {
        const k = defs.findIndex((d) => d.id === id);
        const def = defs[k];
        return def ? def.min + (t[k] as number) * (def.max - def.min) : from(id);
      }),
    );
  /**
   * Every combination of some steps for each parameter.
   *
   * @param steps - The steps.
   * @returns One list per combination, with a step for each parameter.
   */
  const combine = (steps: readonly number[]) => {
    let all: number[][] = [[]];
    for (let k = 0; k < defs.length; k++) all = all.flatMap((c) => steps.map((v) => [...c, v]));
    return all;
  };

  const tried = combine(Array.from({ length: GRID + 1 }, (_, i) => i / GRID)).map((t) => ({
    t,
    at: place(t),
  }));
  const across = tried.map((s) => s.at[0]);
  const down = tried.map((s) => s.at[1]);
  const extent = Math.hypot(
    Math.max(...across) - Math.min(...across),
    Math.max(...down) - Math.min(...down),
  );
  /**
   * How bad a pose is: the distance left, and how differently the joints
   * bend, each measured from rest.
   *
   * @param t - The pose, as shares of the ranges.
   * @param at - Where it puts the spot.
   * @returns The cost.
   */
  const costOf = (t: readonly number[], at: readonly [number, number]) => {
    const bends = t.map((v, k) => v - (rest[k] as number));
    const mean = bends.reduce((sum, v) => sum + v, 0) / (bends.length || 1);
    const strain = Math.hypot(...bends.map((v) => v - mean)) * extent * EASE;
    return Math.hypot(at[0] - target[0], at[1] - target[1], strain);
  };

  let best = rest;
  let cost = costOf(rest, place(rest));
  for (const { t, at } of tried) {
    const c = costOf(t, at);
    if (c < cost) [best, cost] = [t, c];
  }
  const around = combine([-1, 0, 1]);
  for (let size = 0.5 / GRID; size > 5e-4;) {
    const centre = best;
    for (const step of around) {
      const t = centre.map((v, k) => Math.min(1, Math.max(0, v + (step[k] as number) * size)));
      const c = costOf(t, place(t));
      if (c < cost - 1e-12) [best, cost] = [t, c];
    }
    if (best === centre) size /= 2;
  }
  return Object.fromEntries(
    defs.map((d, k) => [d.id, d.min + (best[k] as number) * (d.max - d.min)]),
  );
}

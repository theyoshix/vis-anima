/**
 * Mirroring keys: copying one key's shape onto the other side, flipped
 * left to right. Rig one eye's blink and mirror it onto the other eye, or rig
 * the head turned right and mirror it onto the head turned left.
 *
 * The source key's change from its rest shape is measured on the canvas,
 * flipped about a vertical axis, and applied to the target's rest shape, so
 * the two sides need not have the same mesh: each target point takes the
 * change of the source points nearest its mirror image.
 *
 * Parameters follow the mirror: `ParamEyeLOpen` becomes `ParamEyeROpen`, and
 * horizontal parameters (turns, eye ball X) take the opposite value.
 *
 * @module
 */
import {
  createDefaultParameterValues,
  type Id,
  type KeyformGrid,
  type Model,
  type PointTransform,
} from '@vis-anima/core';
import { activeFormIndex, formParameterValues, keyIndexOf, sampleForm, setForm } from './grid.js';
import { parentDeformerOf, setFormPoints } from './keyform-edit.js';
import { addObjectKey, findObject, gridOf, updateDeformer, updateMesh } from './objects.js';
import { invertPoint, poseDeformers, spaceTransform } from './rig-pose.js';

/** Raised when a key cannot be mirrored. */
export class MirrorError extends Error {
  /**
   * Creates the error.
   *
   * @param message - What is wrong.
   */
  constructor(message: string) {
    super(message);
    this.name = 'MirrorError';
  }
}

/** Side words that swap, both ways. */
const SIDE_WORDS: readonly (readonly [string, string])[] = [
  ['L', 'R'],
  ['l', 'r'],
  ['Left', 'Right'],
  ['left', 'right'],
  ['LEFT', 'RIGHT'],
];

/**
 * Swaps the side in a name: `Eye L` and `Eye R`, `brow_left` and
 * `brow_right`, `左目` and `右目`.
 *
 * @param name - The name.
 * @returns The other side's name, or null when the name has no side.
 */
export function swapSideName(name: string): string | null {
  const words = new Map(SIDE_WORDS.flatMap(([a, b]) => [[a, b] as const, [b, a] as const]));
  const pattern = /(^|[\s_.\-()])(L|R|l|r|Left|Right|left|right|LEFT|RIGHT)(?=$|[\s_.\-()\d])/g;
  let swapped = name.replace(
    pattern,
    (_, before: string, word: string) => before + (words.get(word) ?? word),
  );
  swapped = swapped.replace(/[左右]/g, (c) => (c === '左' ? '右' : '左'));
  return swapped === name ? null : swapped;
}

/**
 * Swaps the side in a standard parameter id, such as `ParamEyeLOpen` and
 * `ParamEyeROpen` or `ParamBrowLY` and `ParamBrowRY`: an `L` or `R` after a
 * lower-case letter and before an upper-case letter or the end.
 *
 * @param id - Parameter id.
 * @returns The other side's id, or null when the id has no side.
 */
export function swapSideParameter(id: Id): Id | null {
  const swapped = id.replace(/(?<=[a-z])([LR])(?=[A-Z]|$)/g, (s) => (s === 'L' ? 'R' : 'L'));
  if (swapped !== id) return swapped;
  return swapSideName(id);
}

/** Parameters whose value means a direction on screen, so mirroring negates them. */
export const HORIZONTAL_PARAMETER = /(Angle[XZ]|BallX|BodyAngle[XZ])$/;

/**
 * Finds the object on the other side: same kind, with the side swapped in
 * its name (or id).
 *
 * @param model - The model.
 * @param id - Object id.
 * @returns The counterpart's id, or null when there is none.
 */
export function findCounterpart(model: Model, id: Id): Id | null {
  const found = findObject(model, id);
  if (!found || found.kind === 'part') return null;
  const byName = swapSideName(found.object.name);
  const byId = swapSideName(id);
  const candidates: readonly Named[] =
    found.kind === 'mesh' ? model.meshes : model.deformers.filter((d) => d.kind === found.kind);
  const match = candidates.find(
    (o) =>
      o.id !== id && ((byName !== null && o.name === byName) || (byId !== null && o.id === byId)),
  );
  return match?.id ?? null;
}

/** Anything with an id and a name. */
interface Named {
  /** Id. */
  id: Id;
  /** Name. */
  name: string;
}

/** Any form with an opacity. */
interface WarpOpacity {
  /** Opacity from 0 to 1. */
  opacity: number;
}

/** The points of a warp form. */
interface WarpPoints {
  /** Lattice points. */
  points: Float32Array;
}

/** Options for {@link mirrorKey}. */
export interface MirrorOptions {
  /** Whether a parameter's value is negated (about its default). Defaults to {@link HORIZONTAL_PARAMETER}. */
  isHorizontal?: (parameter: Id) => boolean;
}

/** What {@link mirrorKey} did. */
export interface MirrorResult {
  /** The new model. */
  model: Model;
  /** The target's parameter values at the key that was written. */
  values: Map<Id, number>;
}

/**
 * The parameter values of the mirrored key.
 *
 * @param model - The model.
 * @param values - The source key's values.
 * @param isHorizontal - Which parameters negate.
 * @returns The target key's values.
 */
export function mirrorValues(
  model: Model,
  values: ReadonlyMap<Id, number>,
  isHorizontal: (parameter: Id) => boolean,
): Map<Id, number> {
  const out = new Map<Id, number>();
  for (const [id, value] of values) {
    const swapped = swapSideParameter(id);
    const target =
      swapped !== null && model.parameters.some((p) => p.id === swapped) ? swapped : id;
    const def = model.parameters.find((p) => p.id === target)?.default ?? 0;
    out.set(target, isHorizontal(id) ? 2 * def - value : value);
  }
  return out;
}

/**
 * Maps points into canvas space.
 *
 * @param transform - Local space to canvas.
 * @param points - Local x, y pairs.
 * @returns Canvas x, y pairs.
 */
function toCanvas(transform: PointTransform, points: Float32Array): Float32Array {
  const out = new Float32Array(points.length);
  for (let i = 0; i + 1 < points.length; i += 2) {
    const [x, y] = transform(points[i] as number, points[i + 1] as number);
    out[i] = x;
    out[i + 1] = y;
  }
  return out;
}

/**
 * The horizontal middle of some points.
 *
 * @param points - x, y pairs.
 * @returns Halfway between the smallest and largest x.
 */
function middleX(points: Float32Array): number {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < points.length; i += 2) {
    lo = Math.min(lo, points[i] as number);
    hi = Math.max(hi, points[i] as number);
  }
  return Number.isFinite(lo) ? (lo + hi) / 2 : 0;
}

/**
 * The change at a point, blended from the nearest source points by inverse
 * distance.
 *
 * @param rest - Source rest points.
 * @param deltas - Source changes, x, y pairs.
 * @param x - Where to sample.
 * @param y - Where to sample.
 * @returns The change.
 */
export function sampleDelta(
  rest: Float32Array,
  deltas: Float32Array,
  x: number,
  y: number,
): [number, number] {
  const nearest: [number, number][] = [];
  for (let i = 0; i + 1 < rest.length; i += 2) {
    const d = Math.hypot((rest[i] as number) - x, (rest[i + 1] as number) - y);
    if (d < 1e-9) return [deltas[i] as number, deltas[i + 1] as number];
    nearest.push([d, i]);
  }
  nearest.sort((a, b) => a[0] - b[0]);
  let wx = 0;
  let wy = 0;
  let total = 0;
  for (const [d, i] of nearest.slice(0, 4)) {
    const w = 1 / (d * d);
    wx += (deltas[i] as number) * w;
    wy += (deltas[i + 1] as number) * w;
    total += w;
  }
  return total > 0 ? [wx / total, wy / total] : [0, 0];
}

/**
 * Mirrors one key of an object onto its counterpart (or onto itself at the
 * mirrored parameter values). The target gets keys at the mirrored values
 * if it lacks them; its form there is replaced.
 *
 * @param model - The model.
 * @param sourceId - The object with the key to copy.
 * @param formIndex - The key (form) to copy.
 * @param targetId - The object to write to; may be the source itself.
 * @param options - Which parameters are horizontal.
 * @returns The new model and the key that was written.
 * @throws MirrorError when the objects differ in kind, the key would be
 *   copied onto itself, or a form is missing.
 */
export function mirrorKey(
  model: Model,
  sourceId: Id,
  formIndex: number,
  targetId: Id,
  options: MirrorOptions = {},
): MirrorResult {
  const isHorizontal = options.isHorizontal ?? ((p: Id) => HORIZONTAL_PARAMETER.test(p));
  const source = findObject(model, sourceId);
  const target = findObject(model, targetId);
  if (!source || !target || source.kind === 'part' || target.kind === 'part')
    throw new MirrorError('Choose a mesh or deformer to mirror.');
  if (source.kind !== target.kind)
    throw new MirrorError(`${source.object.name} and ${target.object.name} are different kinds.`);
  const sourceGrid = gridOf(source) as KeyformGrid<object>;
  const sourceForm = sourceGrid.forms[formIndex];
  if (!sourceForm) throw new MirrorError('That key does not exist.');

  const defaults = createDefaultParameterValues(model);
  const values = mirrorValues(model, formParameterValues(sourceGrid, formIndex), isHorizontal);
  /**
   * Parameter values of the target key: mirrored, defaults elsewhere.
   *
   * @param id - Parameter id.
   * @returns The value.
   */
  const targetValue = (id: Id) => values.get(id) ?? defaults.get(id) ?? 0;
  /**
   * Parameter defaults.
   *
   * @param id - Parameter id.
   * @returns The default.
   */
  const rest = (id: Id) => defaults.get(id) ?? 0;

  // Make sure the target has a key there (and at the defaults of anything else it is bound to).
  let next = model;
  for (const [id, value] of values) {
    // A newly bound parameter gets a key at its default first, so the rest shape stays.
    const before = findObject(next, targetId);
    if (before && !gridOf(before).parameters.includes(id))
      next = addObjectKey(next, targetId, id, rest(id));
    next = addObjectKey(next, targetId, id, value);
  }
  const boundTarget = findObject(next, targetId);
  if (!boundTarget || boundTarget.kind === 'part') return { model, values };
  const grid = gridOf(boundTarget);
  grid.parameters.forEach((p, d) => {
    if (!values.has(p) && keyIndexOf(grid.keys[d] ?? [], rest(p)) < 0)
      next = addObjectKey(next, targetId, p, rest(p));
  });
  const keyed = findObject(next, targetId);
  if (!keyed || keyed.kind === 'part') return { model, values };
  const targetGrid = gridOf(keyed) as KeyformGrid<object>;
  const targetIndex = activeFormIndex(targetGrid, targetValue);
  if (targetIndex === null) throw new MirrorError('Could not find the mirrored key.');
  if (sourceId === targetId && targetIndex === formIndex)
    throw new MirrorError('This key is its own mirror image; choose a key away from the middle.');

  // Spaces at rest, so parents' own keys do not count twice.
  const posed = poseDeformers(model, rest);
  const sourceSpace = spaceTransform(posed, parentDeformerOf(source));
  const targetSpace = spaceTransform(posed, parentDeformerOf(keyed));
  const sourceRest = sampleForm(sourceGrid, rest);
  const targetRest = sampleForm(targetGrid, rest);

  if (keyed.kind === 'rotation' && source.kind === 'rotation') {
    const from = sourceForm as (typeof source.object.keyforms.forms)[number];
    const fromRest = sourceRest as typeof from;
    const toRest = targetRest as typeof from;
    const turned = toRest.angle - (from.angle - fromRest.angle);
    const scale = toRest.scale * (from.scale / (fromRest.scale || 1));
    const restOrigins = toCanvas(
      sourceSpace,
      new Float32Array([fromRest.originX, fromRest.originY]),
    );
    const moved = toCanvas(sourceSpace, new Float32Array([from.originX, from.originY]));
    const targetOrigin = toCanvas(targetSpace, new Float32Array([toRest.originX, toRest.originY]));
    const [ox, oy] = invertPoint(
      targetSpace,
      [
        (targetOrigin[0] as number) - ((moved[0] as number) - (restOrigins[0] as number)),
        (targetOrigin[1] as number) + ((moved[1] as number) - (restOrigins[1] as number)),
      ],
      [toRest.originX, toRest.originY],
    );
    next = updateDeformer(next, targetId, (d) => {
      if (d.kind !== 'rotation') return d;
      const form = d.keyforms.forms[targetIndex];
      if (!form) return d;
      return {
        ...d,
        keyforms: setForm(d.keyforms, targetIndex, {
          ...form,
          angle: turned,
          scale,
          originX: ox,
          originY: oy,
          opacity: from.opacity,
        }),
      };
    });
    return { model: next, values };
  }

  /**
   * A mesh form's vertices or a warp form's lattice points.
   *
   * @param form - The form.
   * @returns Its points.
   */
  const pointsOf = (form: object): Float32Array =>
    'positions' in form ? (form.positions as Float32Array) : (form as WarpPoints).points;
  const restCanvas = toCanvas(sourceSpace, pointsOf(sourceRest));
  const formCanvas = toCanvas(sourceSpace, pointsOf(sourceForm));
  const deltas = new Float32Array(formCanvas.length);
  for (let i = 0; i < deltas.length; i++)
    deltas[i] = (formCanvas[i] as number) - (restCanvas[i] as number);
  const targetLocal = pointsOf(targetRest);
  const targetCanvas = toCanvas(targetSpace, targetLocal);
  const axis =
    sourceId === targetId ? middleX(restCanvas) : (middleX(restCanvas) + middleX(targetCanvas)) / 2;

  const out = new Float32Array(targetLocal.length);
  for (let i = 0; i + 1 < targetCanvas.length; i += 2) {
    const x = targetCanvas[i] as number;
    const y = targetCanvas[i + 1] as number;
    const [dx, dy] = sampleDelta(restCanvas, deltas, 2 * axis - x, y);
    const local = invertPoint(
      targetSpace,
      [x - dx, y + dy],
      [targetLocal[i] as number, targetLocal[i + 1] as number],
    );
    out[i] = local[0];
    out[i + 1] = local[1];
  }
  next = setFormPoints(next, targetId, targetIndex, out);
  // Opacity follows the source key; draw order stays the target's own.
  const opacity = (sourceForm as WarpOpacity).opacity;
  // Tint is left as the target's own.
  if (keyed.kind === 'mesh') {
    next = updateMesh(next, targetId, (m) => {
      const form = m.keyforms.forms[targetIndex];
      return form ? { ...m, keyforms: setForm(m.keyforms, targetIndex, { ...form, opacity }) } : m;
    });
  } else {
    next = updateDeformer(next, targetId, (d) => {
      if (d.kind !== 'warp') return d;
      const form = d.keyforms.forms[targetIndex];
      return form ? { ...d, keyforms: setForm(d.keyforms, targetIndex, { ...form, opacity }) } : d;
    });
  }
  return { model: next, values };
}

/**
 * Posing: turning parameter values into final mesh vertices, opacity, tint and
 * draw order, ready for a renderer.
 *
 * Each deformer becomes a function that maps points from its own space into
 * canvas units. Deformers are evaluated parents first, so a child's lattice or
 * pivot is placed by its parent before the child moves its own contents.
 *
 * @module
 */
import { applyGlue } from './glue.js';
import { computeKeyformWeights, type KeyformWeight } from './keyform.js';
import type {
  ArtMesh,
  Deformer,
  Id,
  KeyformColor,
  KeyformGrid,
  Model,
  Part,
  Rgb,
  RotationDeformer,
  WarpDeformer,
} from './model.js';

/** Maps a point from one space into canvas units. */
export type PointTransform = (x: number, y: number) => [number, number];

/** One mesh, posed and ready to draw. */
export interface PosedMesh {
  /** The source mesh (UVs, indices, texture, blend mode, masks). */
  mesh: ArtMesh;
  /** Vertex positions as x, y pairs in canvas units. */
  positions: Float32Array;
  /** Final opacity from 0 to 1, including parent deformers. */
  opacity: number;
  /** Blended draw order. */
  drawOrder: number;
  /** Final multiply tint. */
  multiply: Rgb;
  /** Final screen tint. */
  screen: Rgb;
}

/** A posed model. */
export interface Pose {
  /** Visible meshes, back to front. */
  meshes: PosedMesh[];
  /** Posed meshes by id, including ones not drawn (hidden or fully transparent), for masking. */
  byId: Map<Id, PosedMesh>;
}

/** Evaluates poses for one model, reusing its buffers between frames. */
export interface PoseEvaluator {
  /**
   * Poses the model.
   *
   * @param valueOf - Current value of a parameter by id.
   * @param options - Optional part opacity overrides.
   * @returns The pose. Its arrays are reused by the next call.
   */
  evaluate(valueOf: (id: Id) => number, options?: EvaluateOptions): Pose;
}

/** Extra inputs to {@link PoseEvaluator.evaluate}. */
export interface EvaluateOptions {
  /**
   * Opacity multiplier for a part, from motions or part switching. It applies
   * to the part's meshes and to its child parts. Omitted means 1 for every part.
   */
  partOpacity?: (id: Id) => number;
}

/**
 * Computes every part's accumulated opacity: its keyform opacity, times any
 * override, times its parent part's opacity.
 *
 * @param parts - The model's parts.
 * @param valueOf - Current value of a parameter by id.
 * @param override - Optional per-part multiplier.
 * @returns Opacity by part id.
 */
export function posePartOpacities(
  parts: readonly Part[],
  valueOf: (id: Id) => number,
  override?: (id: Id) => number,
): Map<Id, number> {
  const byId = new Map(parts.map((p) => [p.id, p]));
  const result = new Map<Id, number>();
  /**
   * Computes one part's opacity, visiting its parents first.
   *
   * @param part - The part.
   * @param depth - How many parents deep the walk is.
   * @returns The accumulated opacity.
   */
  const visit = (part: Part, depth: number): number => {
    const known = result.get(part.id);
    if (known !== undefined) return known;
    const keyed =
      part.keyforms.forms.length === 0
        ? 1
        : blendNumber(
            part.keyforms,
            computeKeyformWeights(part.keyforms, valueOf),
            (f) => f.opacity,
          );
    const own = keyed * (override?.(part.id) ?? 1);
    const parent = part.parent === null ? undefined : byId.get(part.parent);
    // The depth guard stops a malformed parent cycle from recursing forever.
    const opacity = parent && depth < parts.length ? own * visit(parent, depth + 1) : own;
    result.set(part.id, opacity);
    return opacity;
  };
  for (const part of parts) visit(part, 0);
  return result;
}

/** State of one deformer after posing. */
export interface PosedDeformer {
  /** Maps the deformer's child space into canvas units. */
  transform: PointTransform;
  /** Accumulated opacity. */
  opacity: number;
  /** Accumulated tint. */
  color: KeyformColor;
  /**
   * True when the transform is affine (every rotation deformer): child
   * rotation deformers then compose with it exactly. Omitted means false
   * (warp deformers bend space).
   */
  affine?: boolean;
}

/**
 * The transform that leaves points unchanged.
 *
 * @param x - X coordinate.
 * @param y - Y coordinate.
 * @returns The same point.
 */
export const IDENTITY: PointTransform = (x, y) => [x, y];

/** A tint that changes nothing. */
export const NO_TINT: KeyformColor = { multiply: [1, 1, 1], screen: [0, 0, 0] };

/**
 * Creates a pose evaluator for a model.
 *
 * @param model - The model to pose.
 * @returns The evaluator.
 */
export function createPoseEvaluator(model: Model): PoseEvaluator {
  const order = sortDeformersParentsFirst(model.deformers);
  const buffers = new Map<Id, Float32Array>(
    model.meshes.map((m) => [m.id, new Float32Array(m.uvs.length)]),
  );

  return {
    /**
     * See {@link PoseEvaluator.evaluate}.
     *
     * @param valueOf - Current value of a parameter by id.
     * @param options - Optional part opacity overrides.
     * @returns The pose.
     */
    evaluate(valueOf, options = {}) {
      const partOpacity = posePartOpacities(model.parts, valueOf, options.partOpacity);

      const posedDeformers = new Map<Id, PosedDeformer>();
      for (const deformer of order) {
        const parent = deformer.parentDeformer
          ? posedDeformers.get(deformer.parentDeformer)
          : undefined;
        posedDeformers.set(deformer.id, poseDeformer(deformer, parent, valueOf));
      }

      const meshes: PosedMesh[] = [];
      const byId = new Map<Id, PosedMesh>();
      model.meshes.forEach((mesh) => {
        const parent = mesh.parentDeformer ? posedDeformers.get(mesh.parentDeformer) : undefined;
        const weights = computeKeyformWeights(mesh.keyforms, valueOf);
        const out = buffers.get(mesh.id) as Float32Array;
        blendPositions(mesh.keyforms, weights, (f) => f.positions, out);
        applyTransform(parent?.transform ?? IDENTITY, out);

        const color = combineColors(parent?.color ?? NO_TINT, blendColor(mesh.keyforms, weights));
        const posed: PosedMesh = {
          mesh,
          positions: out,
          opacity:
            blendNumber(mesh.keyforms, weights, (f) => f.opacity) *
            (parent?.opacity ?? 1) *
            (mesh.part === null ? 1 : (partOpacity.get(mesh.part) ?? 1)),
          drawOrder: roundDrawOrder(blendNumber(mesh.keyforms, weights, (f) => f.drawOrder)),
          multiply: color.multiply,
          screen: color.screen,
        };
        byId.set(mesh.id, posed);
        if (mesh.visible !== false && posed.opacity > 0) meshes.push(posed);
      });

      // Glue closes seams once every mesh is in place.
      if (model.glue?.length) {
        const positions = new Map([...byId].map(([id, p]) => [id, p.positions]));
        for (const glue of model.glue) applyGlue(glue, positions);
      }

      // Stable sort: equal draw orders keep the model's back-to-front order.
      meshes.sort((a, b) => a.drawOrder - b.drawOrder);
      return { meshes, byId };
    },
  };
}

/**
 * Poses one deformer.
 *
 * @param deformer - The deformer.
 * @param parent - Its posed parent, or undefined when it sits in canvas space.
 * @param valueOf - Current parameter values.
 * @returns The posed deformer.
 */
export function poseDeformer(
  deformer: Deformer,
  parent: PosedDeformer | undefined,
  valueOf: (id: Id) => number,
): PosedDeformer {
  const parentTransform = parent?.transform ?? IDENTITY;
  const parentOpacity = parent?.opacity ?? 1;
  const parentColor = parent?.color ?? NO_TINT;

  if (deformer.kind === 'warp') {
    const weights = computeKeyformWeights(deformer.keyforms, valueOf);
    const points = new Float32Array((deformer.rows + 1) * (deformer.columns + 1) * 2);
    blendPositions(deformer.keyforms, weights, (f) => f.points, points);
    applyTransform(parentTransform, points);
    return {
      transform: createWarpTransform(deformer, points),
      opacity: parentOpacity * blendNumber(deformer.keyforms, weights, (f) => f.opacity),
      color: combineColors(parentColor, blendColor(deformer.keyforms, weights)),
    };
  }

  const weights = computeKeyformWeights(deformer.keyforms, valueOf);
  const form = blendRotation(deformer, weights);
  return {
    transform: createRotationTransform(form, parentTransform, parent?.affine === true),
    // Rotation transforms are affine whatever their parent: under a warp they stay rigid.
    affine: true,
    opacity: parentOpacity * form.opacity,
    color: combineColors(parentColor, blendColor(deformer.keyforms, weights)),
  };
}

/**
 * Builds the transform of a warp deformer from its posed lattice.
 *
 * Child points are given as 0 to 1 across the lattice: x along the columns,
 * y along the rows. Points outside that range are extrapolated from the
 * nearest edge cell.
 *
 * @param deformer - The warp deformer (for its size and interpolation mode).
 * @param points - Posed lattice points in canvas units, row by row.
 * @returns The transform.
 */
export function createWarpTransform(
  deformer: Pick<WarpDeformer, 'rows' | 'columns' | 'quadTransform'>,
  points: Float32Array,
): PointTransform {
  const { rows, columns } = deformer;
  const stride = columns + 1;
  /**
   * Reads one lattice coordinate.
   *
   * @param r - Row.
   * @param c - Column.
   * @param axis - 0 for x, 1 for y.
   * @returns The coordinate.
   */
  const p = (r: number, c: number, axis: number): number =>
    points[(r * stride + c) * 2 + axis] ?? 0;

  return (u, v) => {
    const gx = u * columns;
    const gy = v * rows;
    const c = Math.min(columns - 1, Math.max(0, Math.floor(gx)));
    const r = Math.min(rows - 1, Math.max(0, Math.floor(gy)));
    const fx = gx - c;
    const fy = gy - r;
    const out: [number, number] = [0, 0];
    for (let axis = 0; axis < 2; axis++) {
      const p00 = p(r, c, axis);
      const p01 = p(r, c + 1, axis);
      const p10 = p(r + 1, c, axis);
      const p11 = p(r + 1, c + 1, axis);
      if (deformer.quadTransform) {
        out[axis] =
          p00 * (1 - fx) * (1 - fy) + p01 * fx * (1 - fy) + p10 * (1 - fx) * fy + p11 * fx * fy;
      } else if (fx + fy <= 1) {
        out[axis] = p00 + (p01 - p00) * fx + (p10 - p00) * fy;
      } else {
        out[axis] = p11 + (p10 - p11) * (1 - fx) + (p01 - p11) * (1 - fy);
      }
    }
    return out;
  };
}

/** Blended transform of a rotation deformer. */
export interface BlendedRotation {
  /** Pivot x in the parent's space. */
  originX: number;
  /** Pivot y in the parent's space. */
  originY: number;
  /** Rotation in degrees. */
  angle: number;
  /** Uniform scale. */
  scale: number;
  /** Opacity. */
  opacity: number;
  /** Horizontal mirror. */
  flipX: boolean;
  /** Vertical mirror. */
  flipY: boolean;
  /** Angle the children were authored at. */
  baseAngle: number;
}

/**
 * Blends a rotation deformer's keyforms.
 *
 * @param deformer - The deformer.
 * @param weights - Keyform weights.
 * @returns The blended transform. Flips come from the heaviest keyform.
 */
export function blendRotation(
  deformer: RotationDeformer,
  weights: readonly KeyformWeight[],
): BlendedRotation {
  const forms = deformer.keyforms.forms;
  const heaviest = forms[weights.reduce((best, w) => (w.weight > best.weight ? w : best)).index];
  return {
    originX: blendNumber(deformer.keyforms, weights, (f) => f.originX),
    originY: blendNumber(deformer.keyforms, weights, (f) => f.originY),
    angle: blendNumber(deformer.keyforms, weights, (f) => f.angle),
    scale: blendNumber(deformer.keyforms, weights, (f) => f.scale),
    opacity: blendNumber(deformer.keyforms, weights, (f) => f.opacity),
    flipX: heaviest?.flipX ?? false,
    flipY: heaviest?.flipY ?? false,
    baseAngle: deformer.baseAngle,
  };
}

/**
 * Builds the transform of a rotation deformer.
 *
 * Children are rotated by the deformer's angle minus its base angle (the
 * angle of the parent's space when the children were placed), scaled and
 * mirrored, around the pivot.
 *
 * - On the canvas, that is the whole transform.
 * - Inside another rotation deformer (an affine parent), the result is then
 *   mapped through the parent, so the parent's rotation, scale and mirroring
 *   all carry through exactly.
 * - Inside a warp deformer, the children stay rigid: the pivot follows the
 *   warp, and the warp's local rotation at the pivot is measured and added,
 *   but the warp's stretching does not distort them.
 *
 * @param form - Blended rotation.
 * @param parent - Parent transform into canvas units.
 * @param parentIsAffine - True when the parent is a rotation deformer.
 * @returns The transform.
 */
export function createRotationTransform(
  form: BlendedRotation,
  parent: PointTransform,
  parentIsAffine = false,
): PointTransform {
  const sx = form.flipX ? -1 : 1;
  const sy = form.flipY ? -1 : 1;
  if (parentIsAffine && parent !== IDENTITY) {
    const theta = ((form.angle - form.baseAngle) * Math.PI) / 180;
    const cos = Math.cos(theta) * form.scale;
    const sin = Math.sin(theta) * form.scale;
    return (x, y) => {
      const lx = x * sx;
      const ly = y * sy;
      return parent(form.originX + lx * cos - ly * sin, form.originY + lx * sin + ly * cos);
    };
  }
  const [ox, oy] = parent(form.originX, form.originY);
  const eps = 0.001;
  const [ux, uy] = parent(form.originX, form.originY - eps);
  const parentAngle =
    parent === IDENTITY ? 0 : Math.atan2(ux - ox, -(uy - oy)) - (form.baseAngle * Math.PI) / 180;
  const theta = (form.angle * Math.PI) / 180 + parentAngle;
  const cos = Math.cos(theta) * form.scale;
  const sin = Math.sin(theta) * form.scale;
  return (x, y) => {
    const lx = x * sx;
    const ly = y * sy;
    return [ox + lx * cos - ly * sin, oy + lx * sin + ly * cos];
  };
}

/**
 * Orders deformers so that every parent comes before its children.
 *
 * @param deformers - Deformers in any order.
 * @returns A new array, parents first. Deformers with a missing parent are treated as top-level.
 */
export function sortDeformersParentsFirst(deformers: readonly Deformer[]): Deformer[] {
  const byId = new Map(deformers.map((d) => [d.id, d]));
  const done = new Set<Id>();
  const out: Deformer[] = [];
  /**
   * Adds a deformer after its ancestors.
   *
   * @param d - The deformer.
   * @param depth - Recursion depth, to stop on cycles.
   */
  const visit = (d: Deformer, depth: number): void => {
    if (done.has(d.id) || depth > deformers.length) return;
    const parent = d.parentDeformer ? byId.get(d.parentDeformer) : undefined;
    if (parent) visit(parent, depth + 1);
    done.add(d.id);
    out.push(d);
  };
  for (const d of deformers) visit(d, 0);
  return out;
}

/**
 * Writes the weighted blend of each form's coordinate array into `out`.
 *
 * @param grid - Keyform grid.
 * @param weights - Keyform weights.
 * @param pick - Selects the coordinate array of a form.
 * @param out - Destination; its length decides how many values are blended.
 */
export function blendPositions<T>(
  grid: KeyformGrid<T>,
  weights: readonly KeyformWeight[],
  pick: (form: T) => Float32Array,
  out: Float32Array,
): void {
  out.fill(0);
  for (const { index, weight } of weights) {
    const form = grid.forms[index];
    if (!form) continue;
    const src = pick(form);
    for (let i = 0; i < out.length; i++) out[i] = (out[i] as number) + (src[i] ?? 0) * weight;
  }
}

/**
 * Removes floating-point noise from a blended draw order.
 *
 * Blending equal draw orders (say 500 and 500) can give 499.99999999999994 or
 * 500.00000000000006 depending on the weights. Many meshes usually share a
 * draw order, so that noise would flip their stacking from frame to frame.
 *
 * @param value - Blended draw order.
 * @returns The value rounded to six decimal places.
 */
export function roundDrawOrder(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

/**
 * Blends one number across keyforms.
 *
 * @param grid - Keyform grid.
 * @param weights - Keyform weights.
 * @param pick - Selects the number from a form.
 * @returns The weighted sum.
 */
export function blendNumber<T>(
  grid: KeyformGrid<T>,
  weights: readonly KeyformWeight[],
  pick: (form: T) => number,
): number {
  let sum = 0;
  for (const { index, weight } of weights) {
    const form = grid.forms[index];
    if (form) sum += pick(form) * weight;
  }
  return sum;
}

/** A keyform that may carry a colour tint. */
export interface Tintable {
  /** The tint, when there is one. */
  color?: KeyformColor;
}

/**
 * Blends the colour tint across keyforms. Forms without a tint count as no tint.
 *
 * @param grid - Keyform grid whose forms may carry a `color`.
 * @param weights - Keyform weights.
 * @returns The blended tint.
 */
export function blendColor<T extends Tintable>(
  grid: KeyformGrid<T>,
  weights: readonly KeyformWeight[],
): KeyformColor {
  const multiply: Rgb = [0, 0, 0];
  const screen: Rgb = [0, 0, 0];
  for (const { index, weight } of weights) {
    const c = grid.forms[index]?.color ?? NO_TINT;
    for (let i = 0; i < 3; i++) {
      multiply[i] = (multiply[i] as number) + (c.multiply[i] as number) * weight;
      screen[i] = (screen[i] as number) + (c.screen[i] as number) * weight;
    }
  }
  return { multiply, screen };
}

/**
 * Combines a parent's tint with a child's.
 *
 * @param parent - Outer tint.
 * @param child - Inner tint.
 * @returns Multiplies multiplied together; screens screened together.
 */
export function combineColors(parent: KeyformColor, child: KeyformColor): KeyformColor {
  return {
    multiply: parent.multiply.map((v, i) => v * (child.multiply[i] as number)) as Rgb,
    screen: parent.screen.map((v, i) => 1 - (1 - v) * (1 - (child.screen[i] as number))) as Rgb,
  };
}

/**
 * Transforms x, y pairs in place.
 *
 * @param transform - The transform.
 * @param xy - Coordinates, overwritten with the result.
 */
export function applyTransform(transform: PointTransform, xy: Float32Array): void {
  if (transform === IDENTITY) return;
  for (let i = 0; i + 1 < xy.length; i += 2) {
    const [x, y] = transform(xy[i] as number, xy[i + 1] as number);
    xy[i] = x;
    xy[i + 1] = y;
  }
}

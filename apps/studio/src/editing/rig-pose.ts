/**
 * Posing the rig for editing: where every deformer, lattice point, rotation
 * pivot and vertex sits on the canvas at the current parameter values, and
 * mapping canvas points back into an object's local space.
 *
 * @module
 */
import {
  blendPositions,
  computeKeyformWeights,
  IDENTITY,
  poseDeformer,
  sortDeformersParentsFirst,
  applyTransform,
  type Id,
  type Model,
  type PointTransform,
  type PosedDeformer,
} from '@vis-anima/core';

/** A posed rotation deformer's on-canvas handle. */
export interface RotationHandle {
  /** Pivot on the canvas. */
  origin: [number, number];
  /** Unit vector pointing along the deformer's local "up" (negative y) on the canvas. */
  up: [number, number];
}

/** Everything the editor draws and hit-tests, in canvas units. */
export interface RigPose {
  /** Posed deformers by id. */
  deformers: Map<Id, PosedDeformer>;
  /** Warp lattice points on the canvas, by deformer id. */
  lattices: Map<Id, Float32Array>;
  /** Rotation pivots and directions, by deformer id. */
  rotations: Map<Id, RotationHandle>;
  /** Vertex positions on the canvas, by mesh id (hidden meshes included). */
  meshes: Map<Id, Float32Array>;
}

/**
 * Poses every deformer and mesh.
 *
 * @param model - The model.
 * @param valueOf - Current parameter values.
 * @returns The rig pose.
 */
export function poseRig(model: Model, valueOf: (id: Id) => number): RigPose {
  const deformers = new Map<Id, PosedDeformer>();
  const lattices = new Map<Id, Float32Array>();
  const rotations = new Map<Id, RotationHandle>();
  for (const d of sortDeformersParentsFirst(model.deformers)) {
    const parent = d.parentDeformer ? deformers.get(d.parentDeformer) : undefined;
    const posed = poseDeformer(d, parent, valueOf);
    deformers.set(d.id, posed);
    if (d.kind === 'warp') {
      const points = new Float32Array((d.rows + 1) * (d.columns + 1) * 2);
      blendPositions(
        d.keyforms,
        computeKeyformWeights(d.keyforms, valueOf),
        (f) => f.points,
        points,
      );
      applyTransform(parent?.transform ?? IDENTITY, points);
      lattices.set(d.id, points);
    } else {
      const origin = posed.transform(0, 0);
      const tip = posed.transform(0, -1);
      const dx = tip[0] - origin[0];
      const dy = tip[1] - origin[1];
      const len = Math.hypot(dx, dy) || 1;
      rotations.set(d.id, { origin, up: [dx / len, dy / len] });
    }
  }
  const meshes = new Map<Id, Float32Array>();
  for (const m of model.meshes) {
    const out = new Float32Array(m.uvs.length);
    blendPositions(m.keyforms, computeKeyformWeights(m.keyforms, valueOf), (f) => f.positions, out);
    const parent = m.parentDeformer ? deformers.get(m.parentDeformer) : undefined;
    applyTransform(parent?.transform ?? IDENTITY, out);
    meshes.set(m.id, out);
  }
  return { deformers, lattices, rotations, meshes };
}

/**
 * Poses only the deformers, which is all that is needed to map points
 * between spaces.
 *
 * @param model - The model.
 * @param valueOf - Parameter values.
 * @returns Posed deformers by id.
 */
export function poseDeformers(model: Model, valueOf: (id: Id) => number): Map<Id, PosedDeformer> {
  const deformers = new Map<Id, PosedDeformer>();
  for (const d of sortDeformersParentsFirst(model.deformers)) {
    const parent = d.parentDeformer ? deformers.get(d.parentDeformer) : undefined;
    deformers.set(d.id, poseDeformer(d, parent, valueOf));
  }
  return deformers;
}

/**
 * The transform from a deformer's child space to the canvas.
 *
 * @param pose - The rig pose.
 * @param deformer - Deformer id, or null for canvas space.
 * @returns The transform; identity for null or an unknown id.
 */
export function spaceTransform(
  pose: Pick<RigPose, 'deformers'> | Map<Id, PosedDeformer>,
  deformer: Id | null,
): PointTransform {
  const map = pose instanceof Map ? pose : pose.deformers;
  return (deformer ? map.get(deformer)?.transform : undefined) ?? IDENTITY;
}

/**
 * Finds the local point that a transform maps onto a canvas point, by
 * Newton's method with a numeric Jacobian. Works for every deformer kind,
 * including bent warp lattices.
 *
 * @param transform - Local space to canvas.
 * @param target - The canvas point.
 * @param guess - A local point near the answer, such as the point's position before a drag.
 * @returns The local point (the best estimate when the transform cannot be inverted there).
 */
export function invertPoint(
  transform: PointTransform,
  target: readonly [number, number],
  guess: readonly [number, number],
): [number, number] {
  if (transform === IDENTITY) return [target[0], target[1]];
  let x = guess[0];
  let y = guess[1];
  for (let i = 0; i < 30; i++) {
    const [fx, fy] = transform(x, y);
    const ex = target[0] - fx;
    const ey = target[1] - fy;
    if (Math.abs(ex) + Math.abs(ey) < 1e-9) break;
    const h = 1e-4 * Math.max(1, Math.abs(x), Math.abs(y));
    const [ax, ay] = transform(x + h, y);
    const [bx, by] = transform(x, y + h);
    const j00 = (ax - fx) / h;
    const j10 = (ay - fy) / h;
    const j01 = (bx - fx) / h;
    const j11 = (by - fy) / h;
    const det = j00 * j11 - j01 * j10;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-12) break;
    x += (ex * j11 - ey * j01) / det;
    y += (ey * j00 - ex * j10) / det;
  }
  return [x, y];
}

/**
 * Measures the on-canvas rotation of a space at a point, the same way the
 * pose evaluator does for rotation deformers nested in other deformers.
 *
 * @param transform - Local space to canvas.
 * @param x - Local x.
 * @param y - Local y.
 * @returns The angle in degrees; 0 for the identity.
 */
export function measureSpaceAngle(transform: PointTransform, x: number, y: number): number {
  if (transform === IDENTITY) return 0;
  const [ox, oy] = transform(x, y);
  const [ux, uy] = transform(x, y - 0.001);
  return (Math.atan2(ux - ox, -(uy - oy)) * 180) / Math.PI;
}

/**
 * Hit-testing in canvas units: which mesh, vertex, lattice point or rotation
 * handle is under the pointer.
 *
 * @module
 */
import type { ArtMesh, Id } from '@vis-anima/core';
import type { RotationHandle } from './rig-pose.js';

/**
 * Finds the point nearest to a position, within a radius.
 *
 * @param points - Points as x, y pairs.
 * @param x - Position x.
 * @param y - Position y.
 * @param radius - Largest distance that counts as a hit.
 * @returns The point's index, or -1.
 */
export function hitPoint(points: Float32Array, x: number, y: number, radius: number): number {
  let best = -1;
  let bestDist = radius * radius;
  for (let i = 0; i + 1 < points.length; i += 2) {
    const d = ((points[i] as number) - x) ** 2 + ((points[i + 1] as number) - y) ** 2;
    if (d <= bestDist) {
      bestDist = d;
      best = i / 2;
    }
  }
  return best;
}

/**
 * Lists the points inside a rectangle.
 *
 * @param points - Points as x, y pairs.
 * @param x0 - One corner x.
 * @param y0 - One corner y.
 * @param x1 - Opposite corner x.
 * @param y1 - Opposite corner y.
 * @returns Indices of the points inside.
 */
export function pointsInRect(
  points: Float32Array,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): number[] {
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minY = Math.min(y0, y1);
  const maxY = Math.max(y0, y1);
  const out: number[] = [];
  for (let i = 0; i + 1 < points.length; i += 2) {
    const px = points[i] as number;
    const py = points[i + 1] as number;
    if (px >= minX && px <= maxX && py >= minY && py <= maxY) out.push(i / 2);
  }
  return out;
}

/**
 * Checks whether a position is inside a triangle.
 *
 * @param x - Position x.
 * @param y - Position y.
 * @param ax - Corner A x.
 * @param ay - Corner A y.
 * @param bx - Corner B x.
 * @param by - Corner B y.
 * @param cx - Corner C x.
 * @param cy - Corner C y.
 * @returns True when inside or on an edge.
 */
export function pointInTriangle(
  x: number,
  y: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): boolean {
  const d1 = (x - bx) * (ay - by) - (ax - bx) * (y - by);
  const d2 = (x - cx) * (by - cy) - (bx - cx) * (y - cy);
  const d3 = (x - ax) * (cy - ay) - (cx - ax) * (y - ay);
  const negative = d1 < 0 || d2 < 0 || d3 < 0;
  const positive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(negative && positive);
}

/**
 * Checks whether a position is on a mesh.
 *
 * @param mesh - The mesh (for its triangles).
 * @param positions - Its posed vertices.
 * @param x - Position x.
 * @param y - Position y.
 * @returns True when inside any triangle.
 */
export function hitMeshTriangles(
  mesh: Pick<ArtMesh, 'indices'>,
  positions: Float32Array,
  x: number,
  y: number,
): boolean {
  const idx = mesh.indices;
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const a = (idx[t] as number) * 2;
    const b = (idx[t + 1] as number) * 2;
    const c = (idx[t + 2] as number) * 2;
    if (
      pointInTriangle(
        x,
        y,
        positions[a] as number,
        positions[a + 1] as number,
        positions[b] as number,
        positions[b + 1] as number,
        positions[c] as number,
        positions[c + 1] as number,
      )
    )
      return true;
  }
  return false;
}

/** A mesh as the hit test sees it. */
export interface HitMesh {
  /** The mesh. */
  mesh: Pick<ArtMesh, 'id' | 'indices'>;
  /** Posed vertices on the canvas. */
  positions: Float32Array;
}

/**
 * Finds the topmost mesh under a position.
 *
 * @param meshes - Drawn meshes, back to front.
 * @param x - Position x.
 * @param y - Position y.
 * @returns The mesh id, or null.
 */
export function hitMesh(meshes: readonly HitMesh[], x: number, y: number): Id | null {
  for (let i = meshes.length - 1; i >= 0; i--) {
    const m = meshes[i] as HitMesh;
    if (hitMeshTriangles(m.mesh, m.positions, x, y)) return m.mesh.id;
  }
  return null;
}

/** Which part of a rotation handle was hit. */
export type RotationHandlePart = 'origin' | 'angle';

/**
 * The canvas position of a rotation deformer's angle handle tip.
 *
 * @param handle - The posed handle.
 * @param length - Handle length in canvas units.
 * @returns The tip.
 */
export function rotationHandleTip(handle: RotationHandle, length: number): [number, number] {
  return [handle.origin[0] + handle.up[0] * length, handle.origin[1] + handle.up[1] * length];
}

/**
 * Hit-tests a rotation deformer's handle: the pivot, or the tip of the angle arm.
 *
 * @param handle - The posed handle.
 * @param length - Arm length in canvas units.
 * @param x - Position x.
 * @param y - Position y.
 * @param radius - Largest distance that counts as a hit.
 * @returns The part hit, or null.
 */
export function hitRotationHandle(
  handle: RotationHandle,
  length: number,
  x: number,
  y: number,
  radius: number,
): RotationHandlePart | null {
  const [tx, ty] = rotationHandleTip(handle, length);
  if (Math.hypot(tx - x, ty - y) <= radius) return 'angle';
  if (Math.hypot(handle.origin[0] - x, handle.origin[1] - y) <= radius) return 'origin';
  return null;
}

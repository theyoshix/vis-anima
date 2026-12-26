/**
 * Moving, rotating and scaling a selection of points, with optional soft
 * selection: nearby unselected points follow with a smooth falloff, so a
 * mesh bends instead of creasing.
 *
 * Everything happens on the canvas and is mapped back into the object's
 * parent space, so points follow the pointer exactly inside bent lattices.
 *
 * @module
 */
import type { Bounds } from './deformers.js';
import { sweptAngle, type PointDrag } from './keyform-edit.js';
import { invertPoint } from './rig-pose.js';

/** A change to apply to points on the canvas. */
export type PointOp =
  | {
      /** Discriminator. */
      kind: 'move';
      /** Canvas x offset. */
      dx: number;
      /** Canvas y offset. */
      dy: number;
    }
  | {
      /** Discriminator. */
      kind: 'rotate';
      /** Pivot on the canvas. */
      pivot: readonly [number, number];
      /** Degrees, clockwise on screen. */
      degrees: number;
    }
  | {
      /** Discriminator. */
      kind: 'scale';
      /** Fixed point on the canvas. */
      pivot: readonly [number, number];
      /** Horizontal factor. */
      sx: number;
      /** Vertical factor. */
      sy: number;
    };

/**
 * Applies an operation to one canvas point.
 *
 * @param op - The operation.
 * @param x - Canvas x.
 * @param y - Canvas y.
 * @returns The new point.
 */
export function applyPointOp(op: PointOp, x: number, y: number): [number, number] {
  switch (op.kind) {
    case 'move':
      return [x + op.dx, y + op.dy];
    case 'rotate': {
      const a = (op.degrees * Math.PI) / 180;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const ox = x - op.pivot[0];
      const oy = y - op.pivot[1];
      return [op.pivot[0] + ox * c - oy * s, op.pivot[1] + ox * s + oy * c];
    }
    case 'scale':
      return [op.pivot[0] + (x - op.pivot[0]) * op.sx, op.pivot[1] + (y - op.pivot[1]) * op.sy];
  }
}

/**
 * How strongly each point follows the selection: 1 for selected points,
 * easing to 0 at `radius` from the nearest selected point.
 *
 * @param canvas - All points on the canvas, as x, y pairs.
 * @param selected - Selected point indices.
 * @param radius - Soft selection radius in canvas units; 0 for none.
 * @returns One weight per point.
 */
export function falloffWeights(
  canvas: Float32Array,
  selected: readonly number[],
  radius: number,
): Float32Array {
  const count = Math.floor(canvas.length / 2);
  const weights = new Float32Array(count);
  for (const i of selected) if (i >= 0 && i < count) weights[i] = 1;
  if (radius <= 0 || selected.length === 0) return weights;
  for (let i = 0; i < count; i++) {
    if (weights[i] === 1) continue;
    const x = canvas[i * 2] as number;
    const y = canvas[i * 2 + 1] as number;
    let nearest = Infinity;
    for (const j of selected) {
      const d = Math.hypot(x - (canvas[j * 2] ?? 0), y - (canvas[j * 2 + 1] ?? 0));
      if (d < nearest) nearest = d;
    }
    if (nearest < radius) {
      const t = 1 - nearest / radius;
      weights[i] = t * t * (3 - 2 * t);
    }
  }
  return weights;
}

/**
 * Applies an operation to a drag's points, each in proportion to its
 * weight, and maps the results back into parent space.
 *
 * @param drag - The drag's starting state; `weights` (one per point) default
 *   to 1 for `indices` and 0 for the rest.
 * @param op - The operation, on the canvas.
 * @returns New points for the whole form.
 */
export function transformPoints(drag: PointDrag, op: PointOp): Float32Array {
  const out = drag.startLocal.slice();
  const count = Math.floor(drag.startCanvas.length / 2);
  const weights = drag.weights ?? falloffWeights(drag.startCanvas, drag.indices, 0);
  for (let i = 0; i < count; i++) {
    const w = weights[i] ?? 0;
    if (w <= 0) continue;
    const cx = drag.startCanvas[i * 2] as number;
    const cy = drag.startCanvas[i * 2 + 1] as number;
    const [tx, ty] = applyPointOp(op, cx, cy);
    const [x, y] = invertPoint(
      drag.parent,
      [cx + (tx - cx) * w, cy + (ty - cy) * w],
      [drag.startLocal[i * 2] ?? 0, drag.startLocal[i * 2 + 1] ?? 0],
    );
    out[i * 2] = x;
    out[i * 2 + 1] = y;
  }
  return out;
}

/**
 * The box around some points.
 *
 * @param canvas - All points on the canvas.
 * @param indices - The points to include.
 * @returns The box; all zero for none.
 */
export function selectionBounds(canvas: Float32Array, indices: readonly number[]): Bounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const i of indices) {
    const x = canvas[i * 2];
    const y = canvas[i * 2 + 1];
    if (x === undefined || y === undefined) continue;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  return { minX, minY, maxX, maxY };
}

/** A handle on the selection box: the rotate knob, or a side or corner to scale from. */
export type BoxHandle = 'rotate' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/** Every box handle. */
export const BOX_HANDLES: readonly BoxHandle[] = [
  'rotate',
  'n',
  's',
  'e',
  'w',
  'ne',
  'nw',
  'se',
  'sw',
];

/**
 * Where each handle of a selection box sits on the canvas.
 *
 * @param box - The box.
 * @param rotateOffset - Distance of the rotate knob above the box, in canvas units.
 * @returns Handle positions.
 */
export function boxHandlePositions(
  box: Bounds,
  rotateOffset: number,
): Record<BoxHandle, [number, number]> {
  const cx = (box.minX + box.maxX) / 2;
  const cy = (box.minY + box.maxY) / 2;
  return {
    rotate: [cx, box.minY - rotateOffset],
    n: [cx, box.minY],
    s: [cx, box.maxY],
    e: [box.maxX, cy],
    w: [box.minX, cy],
    ne: [box.maxX, box.minY],
    nw: [box.minX, box.minY],
    se: [box.maxX, box.maxY],
    sw: [box.minX, box.maxY],
  };
}

/**
 * Finds the box handle at a point.
 *
 * @param box - The box.
 * @param rotateOffset - Distance of the rotate knob above the box, in canvas units.
 * @param x - Canvas x.
 * @param y - Canvas y.
 * @param radius - Hit radius in canvas units.
 * @returns The handle, or null.
 */
export function hitBoxHandle(
  box: Bounds,
  rotateOffset: number,
  x: number,
  y: number,
  radius: number,
): BoxHandle | null {
  const positions = boxHandlePositions(box, rotateOffset);
  let best: BoxHandle | null = null;
  let bestDist = radius;
  for (const handle of BOX_HANDLES) {
    const [hx, hy] = positions[handle];
    const d = Math.hypot(x - hx, y - hy);
    if (d <= bestDist) {
      best = handle;
      bestDist = d;
    }
  }
  return best;
}

/**
 * The operation a handle drag means. The rotate knob turns about the box's
 * centre; a side scales along one axis and a corner along both, from the
 * opposite side or corner (or from the centre when `fromCentre` is set).
 * Corners scale uniformly unless `free` is set.
 *
 * @param handle - The handle being dragged.
 * @param box - The box when the drag began.
 * @param from - Pointer canvas position when the drag began.
 * @param to - Pointer canvas position now.
 * @param options - Modifier keys.
 * @returns The operation.
 */
export function handleOp(
  handle: BoxHandle,
  box: Bounds,
  from: readonly [number, number],
  to: readonly [number, number],
  options: HandleOptions = {},
): PointOp {
  const cx = (box.minX + box.maxX) / 2;
  const cy = (box.minY + box.maxY) / 2;
  if (handle === 'rotate')
    return { kind: 'rotate', pivot: [cx, cy], degrees: sweptAngle([cx, cy], from, to) };
  const horizontal = handle.includes('e') ? 1 : handle.includes('w') ? -1 : 0;
  const vertical = handle.includes('s') ? 1 : handle.includes('n') ? -1 : 0;
  const px = options.fromCentre ? cx : horizontal > 0 ? box.minX : horizontal < 0 ? box.maxX : cx;
  const py = options.fromCentre ? cy : vertical > 0 ? box.minY : vertical < 0 ? box.maxY : cy;
  /**
   * Scale factor along one axis: how far the pointer is from the pivot now,
   * compared with when the drag began.
   *
   * @param a - Pointer coordinate at the start.
   * @param b - Pointer coordinate now.
   * @param pivot - Pivot coordinate.
   * @returns The factor; 1 when the start was on the pivot.
   */
  const factor = (a: number, b: number, pivot: number) =>
    Math.abs(a - pivot) < 1e-9 ? 1 : (b - pivot) / (a - pivot);
  let sx = horizontal ? factor(from[0], to[0], px) : 1;
  let sy = vertical ? factor(from[1], to[1], py) : 1;
  if (horizontal && vertical && !options.free) {
    // Uniform: the larger change wins, keeping the sign of each axis.
    const s = Math.abs(sx - 1) > Math.abs(sy - 1) ? sx : sy;
    sx = s;
    sy = s;
  }
  return { kind: 'scale', pivot: [px, py], sx, sy };
}

/** Modifier options for {@link handleOp}. */
export interface HandleOptions {
  /** Scale about the box's centre instead of the opposite side. */
  fromCentre?: boolean;
  /** Let corners scale each axis separately. */
  free?: boolean;
}

/**
 * How far each point of a mesh is from the nearest point it shares an edge
 * with.
 *
 * @param points - Point positions as x, y pairs.
 * @param triangles - Point indices, three per triangle.
 * @returns The distances; infinite for points in no triangle.
 */
export function nearestNeighbours(
  points: ArrayLike<number>,
  triangles: ArrayLike<number>,
): Float64Array {
  const out = new Float64Array(points.length / 2).fill(Infinity);
  for (let t = 0; t + 2 < triangles.length; t += 3) {
    for (let k = 0; k < 3; k++) {
      const a = triangles[t + k] as number;
      const b = triangles[t + ((k + 1) % 3)] as number;
      const length = Math.hypot(
        (points[a * 2] as number) - (points[b * 2] as number),
        (points[a * 2 + 1] as number) - (points[b * 2 + 1] as number),
      );
      out[a] = Math.min(out[a] as number, length);
      out[b] = Math.min(out[b] as number, length);
    }
  }
  return out;
}

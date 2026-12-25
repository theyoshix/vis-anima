import { IDENTITY } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import type { PointDrag } from './keyform-edit.js';
import {
  applyPointOp,
  falloffWeights,
  handleOp,
  hitBoxHandle,
  selectionBounds,
  transformPoints,
} from './point-transform.js';

/** Four points in a row: (0,0), (1,0), (2,0), (3,0). */
const row = new Float32Array([0, 0, 1, 0, 2, 0, 3, 0]);

/**
 * A drag over the row of points in canvas space.
 *
 * @param indices - Selected points.
 * @param weights - Optional soft-selection weights.
 * @returns The drag.
 */
function rowDrag(indices: number[], weights?: Float32Array): PointDrag {
  const drag: PointDrag = { indices, startLocal: row, startCanvas: row, parent: IDENTITY };
  if (weights) drag.weights = weights;
  return drag;
}

describe('applyPointOp', () => {
  it('rotates clockwise on screen (y down) and scales from a pivot', () => {
    const [x, y] = applyPointOp({ kind: 'rotate', pivot: [0, 0], degrees: 90 }, 1, 0);
    expect(x).toBeCloseTo(0, 9);
    expect(y).toBeCloseTo(1, 9);
    expect(applyPointOp({ kind: 'scale', pivot: [1, 1], sx: 2, sy: 3 }, 2, 2)).toEqual([3, 4]);
  });
});

describe('falloffWeights', () => {
  it('is 1 for the selection and eases to 0 at the radius', () => {
    const w = falloffWeights(row, [0], 2);
    expect(w[0]).toBe(1);
    expect(w[1]).toBeCloseTo(0.5, 9); // halfway: smoothstep(0.5)
    expect(w[2]).toBe(0);
    expect(Array.from(falloffWeights(row, [1], 0))).toEqual([0, 1, 0, 0]);
  });
});

describe('transformPoints', () => {
  it('moves only the selection without soft selection', () => {
    const out = transformPoints(rowDrag([1]), { kind: 'move', dx: 0, dy: 1 });
    expect(Array.from(out)).toEqual([0, 0, 1, 1, 2, 0, 3, 0]);
  });

  it('pulls neighbours by their weight', () => {
    const out = transformPoints(rowDrag([0], falloffWeights(row, [0], 2)), {
      kind: 'move',
      dx: 0,
      dy: 2,
    });
    expect(out[1]).toBeCloseTo(2, 6);
    expect(out[3]).toBeCloseTo(1, 6);
    expect(out[5]).toBe(0);
  });
});

describe('selection box handles', () => {
  const box = selectionBounds(row, [1, 2]);

  it('bounds the selected points', () => {
    expect(box).toEqual({ minX: 1, minY: 0, maxX: 2, maxY: 0 });
  });

  it('finds the nearest handle', () => {
    expect(hitBoxHandle(box, 1, 1.5, -1, 0.2)).toBe('rotate');
    expect(hitBoxHandle(box, 1, 2.05, 0, 0.2)).toMatch(/^(e|ne|se)$/);
    expect(hitBoxHandle(box, 1, 5, 5, 0.2)).toBeNull();
  });

  it('scales a side from the opposite side, and corners uniformly', () => {
    const square = { minX: 0, minY: 0, maxX: 2, maxY: 2 };
    expect(handleOp('e', square, [2, 1], [4, 1])).toEqual({
      kind: 'scale',
      pivot: [0, 1],
      sx: 2,
      sy: 1,
    });
    expect(handleOp('se', square, [2, 2], [3, 5])).toEqual({
      kind: 'scale',
      pivot: [0, 0],
      sx: 2.5,
      sy: 2.5,
    });
    expect(handleOp('se', square, [2, 2], [3, 5], { free: true })).toMatchObject({
      sx: 1.5,
      sy: 2.5,
    });
    expect(handleOp('w', square, [0, 1], [-1, 1], { fromCentre: true })).toMatchObject({
      pivot: [1, 1],
      sx: 2,
    });
  });

  it('rotates about the centre by the swept angle', () => {
    const square = { minX: -1, minY: -1, maxX: 1, maxY: 1 };
    const op = handleOp('rotate', square, [0, -2], [2, 0]);
    expect(op.kind).toBe('rotate');
    if (op.kind === 'rotate') expect(op.degrees).toBeCloseTo(90, 9);
  });
});

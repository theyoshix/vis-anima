import { describe, expect, it } from 'vitest';
import { createWarpDeformer } from './deformers.js';
import { focusBounds } from './focus.js';
import { activeFormIndex, nearestKeys } from './grid.js';
import { timeTicks } from './motion-edit.js';
import { nearestNeighbours } from './point-transform.js';
import { poseRig } from './rig-pose.js';
import { testModel } from './test-fixtures.js';
import { screenMapping, toScreen, viewOf } from './viewport.js';

/**
 * Every slider at rest.
 *
 * @returns Zero.
 */
const atRest = () => 0;

describe('zooming to a selection', () => {
  it('covers meshes, what a deformer or part holds, and several points', () => {
    const plain = testModel();
    const pose = poseRig(plain, atRest);
    expect(focusBounds(plain, pose, ['Face'], [])).toEqual({
      minX: -0.5,
      minY: -0.5,
      maxX: 0.5,
      maxY: 0.5,
    });
    expect(focusBounds(plain, pose, ['Face', 'Body'], [])?.maxY).toBe(1.5);
    expect(focusBounds(plain, pose, ['Face'], [0, 1])).toMatchObject({ minY: -0.5, maxY: -0.5 });
    expect(focusBounds(plain, pose, ['Face'], [0])?.maxY).toBe(0.5);
    expect(focusBounds(plain, pose, [], [])).toBeNull();

    const { model, id } = createWarpDeformer(plain, { children: ['Body'], rows: 2, columns: 2 });
    // The deformer's own grid reaches a little further than what it holds.
    expect(focusBounds(model, poseRig(model, atRest), [id], [])?.minY).toBeCloseTo(0.4);

    const grouped = {
      ...plain,
      parts: [
        { ...partLike('outer'), parent: null },
        { ...partLike('inner'), parent: 'outer' },
      ],
      meshes: plain.meshes.map((m) => (m.id === 'Body' ? { ...m, part: 'inner' } : m)),
    };
    expect(focusBounds(grouped, pose, ['outer'], [])?.minY).toBe(0.5);
  });

  it('centres the area in the space there is', () => {
    const { canvas } = testModel();
    const rect = { left: 300, top: 50, width: 400, height: 500 };
    const area = { minX: 0.5, minY: 0.5, maxX: 1, maxY: 1 };
    const m = screenMapping(canvas, 1000, 600, viewOf(canvas, 1000, 600, rect, area));
    const [x0, y0] = toScreen(m, 0.5, 0.5);
    const [x1, y1] = toScreen(m, 1, 1);
    expect((x0 + x1) / 2).toBeCloseTo(500);
    expect((y0 + y1) / 2).toBeCloseTo(300);
    expect(x1 - x0).toBeCloseTo(400 * 0.84);
  });

  it('does not lose itself on a single point', () => {
    const { canvas } = testModel();
    const rect = { left: 0, top: 0, width: 400, height: 400 };
    const area = { minX: 1, minY: 1, maxX: 1, maxY: 1 };
    expect(viewOf(canvas, 400, 400, rect, area).zoom).toBe(12);
  });
});

/**
 * An empty part.
 *
 * @param id - Its id.
 * @returns The part.
 */
function partLike(id: string) {
  return {
    id,
    name: id,
    visible: true,
    keyforms: { parameters: [], keys: [], forms: [{ opacity: 1, drawOrder: 500 }] },
  };
}

describe('small helpers of the detailed tools', () => {
  it('finds the nearest key of every slider', () => {
    const grid = {
      parameters: ['A', 'B'],
      keys: [
        [-30, 0, 30],
        [0, 1],
      ],
    };
    const near = nearestKeys(grid, (id) => (id === 'A' ? 18 : 0.4));
    expect(near).toEqual({ A: 30, B: 0 });
    expect(activeFormIndex(grid, (id) => near[id] ?? 0)).not.toBeNull();
  });

  it('labels a timeline with round times, as many as fit', () => {
    expect(timeTicks(2, 500)).toEqual([0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]);
    expect(timeTicks(2, 100)).toEqual([0, 1, 2]);
    expect(timeTicks(30, 500).length).toBeLessThan(12);
    expect(timeTicks(500, 60)).toEqual([0, 500]);
  });

  it('measures the room around each point of a mesh', () => {
    const room = nearestNeighbours([0, 0, 1, 0, 0, 3, 9, 9], [0, 1, 2]);
    expect(room[0]).toBe(1);
    expect(room[2]).toBe(3);
    expect(room[3]).toBe(Infinity);
  });
});

import type { ArtMesh, Model, RotationDeformer } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import { sliderLabel } from './labels.js';
import { characterParts, isFinished, setFinished } from './parts.js';
import { dragRing, reachFor, ringPoint, ringsOf } from './rings.js';
import { squareMesh, testModel } from './test-fixtures.js';

/**
 * A joint that turns 90 degrees each way.
 *
 * @param id - Deformer id.
 * @param parent - The deformer it is in.
 * @param x - Pivot x in the parent.
 * @returns The deformer.
 */
function joint(id: string, parent: string | null, x: number): RotationDeformer {
  return {
    id,
    name: id,
    kind: 'rotation',
    part: null,
    parentDeformer: parent,
    baseAngle: 0,
    keyforms: {
      parameters: [id],
      keys: [[-10, 10]],
      forms: [-90, 90].map((angle) => ({
        originX: x,
        originY: 0,
        angle,
        scale: 1,
        flipX: false,
        flipY: false,
        opacity: 1,
      })),
    },
  } as unknown as RotationDeformer;
}

/**
 * An arm of two unit-long bones with a square for a hand.
 *
 * @returns The model.
 */
function armModel(): Model {
  const hand: ArtMesh = { ...squareMesh('Hand', 1, 0, 0.1), parentDeformer: 'ParamForearmL' };
  return {
    ...testModel(),
    parameters: ['ParamArmLA', 'ParamForearmL'].map((id) => ({
      id,
      name: id,
      min: -10,
      max: 10,
      default: 0,
    })),
    deformers: [joint('ParamArmLA', null, 0), joint('ParamForearmL', 'ParamArmLA', 1)],
    meshes: [hand],
  };
}

describe('reaching', () => {
  const model = armModel();
  const anchor = { mesh: 'Hand', vertices: [[0, 1]] } as const;
  const ids = ['ParamArmLA', 'ParamForearmL'];
  /**
   * Where the hand ends up for a target.
   *
   * @param x - Target x.
   * @param y - Target y.
   * @returns The hand's position.
   */
  const reached = (x: number, y: number) => {
    const values = reachFor(model, anchor, ids, () => 0, [x, y]);
    for (const v of Object.values(values)) expect(Math.abs(v)).toBeLessThanOrEqual(10);
    return ringPoint(model, anchor, (id) => values[id] ?? 0);
  };

  it('puts the hand where it is dragged, near and far', () => {
    for (const [x, y] of [
      [1.9, 0.3],
      [1.2, -1.2],
      [0.3, 1.8],
      [1, 1],
      [0, -1.9],
    ] as const) {
      const [hx, hy] = reached(x, y);
      // Close rather than exact: it gives a little to keep the joints bending together.
      expect(Math.hypot(hx - x, hy - y)).toBeLessThan(0.2);
    }
  });

  it('moves smoothly along a drag, without flipping the elbow', () => {
    let last: number[] | null = null;
    for (let k = 0; k <= 40; k++) {
      const target = [1.9 - k * 0.03, -k * 0.04] as const;
      const now = Object.values(reachFor(model, anchor, ids, () => 0, target));
      const before = last;
      if (before) now.forEach((v, i) => expect(Math.abs(v - (before[i] ?? 0))).toBeLessThan(1.5));
      last = now;
    }
  });

  it('stretches towards a point out of reach', () => {
    const [x, y] = reached(3, -3);
    expect(Math.hypot(x, y)).toBeCloseTo(2, 1);
    expect(y / x).toBeCloseTo(-1, 1);
  });
});

describe('rings', () => {
  it('turns the way it is dragged, within the range', () => {
    const base = testModel();
    const face = base.meshes[0] as ArtMesh;
    const rest = (face.keyforms.forms[0] as { positions: Float32Array }).positions;
    /**
     * The face moved across.
     *
     * @param dx - How far.
     * @returns The keyform.
     */
    const form = (dx: number) => ({
      positions: rest.map((v, i) => (i % 2 ? v : v + dx)),
      opacity: 1,
      drawOrder: 500,
    });
    const model: Model = {
      ...base,
      meshes: [
        {
          ...face,
          // Raising it moves the face left, so dragging right must lower it.
          keyforms: {
            parameters: ['ParamAngleX'],
            keys: [[-30, 30]],
            forms: [form(0.2), form(-0.2)],
          },
        },
        base.meshes[1] as ArtMesh,
      ],
    };
    const head = ringsOf(model).find((r) => r.id === 'head');
    if (!head) throw new Error('no head ring');
    expect(head.axes).toEqual([{ parameter: 'ParamAngleX', along: 'x', sign: -1 }]);
    expect(dragRing(model, head, () => 0, 0.4, 0, 100)).toEqual({ ParamAngleX: -15 });
    expect(dragRing(model, head, () => 0, -9, 0, 100)).toEqual({ ParamAngleX: 30 });
  });

  it('has none for a model nothing moves', () => {
    expect(ringsOf(testModel())).toEqual([]);
  });
});

describe('finished parts', () => {
  it('counts a part once all its meshes are marked, and undoes it', () => {
    const base = testModel();
    const model = { ...base, meshes: [...base.meshes, squareMesh('Face shadow')] };
    const part = { id: 'x', name: 'X', ids: ['Face', 'Face shadow'] };
    const half = setFinished(model, ['Face'], true);
    expect(isFinished(half, part)).toBe(false);
    const whole = setFinished(half, part.ids, true);
    expect(isFinished(whole, part)).toBe(true);
    expect(setFinished(whole, ['Face'], false).finished).toEqual(['Face shadow']);
  });

  it('asks nothing of a background', () => {
    const base = testModel();
    const model = { ...base, meshes: [...base.meshes, squareMesh('Background')] };
    const scenery = characterParts(model).filter((p) => p.scenery);
    for (const part of scenery) expect(isFinished(model, part)).toBe(true);
  });
});

describe('slider labels', () => {
  it('uses plain words, but keeps a name someone chose', () => {
    const [angle] = testModel().parameters;
    if (!angle) throw new Error('no parameter');
    expect(sliderLabel(angle)).toEqual({ name: 'Head turn', ends: ['left', 'right'] });
    expect(sliderLabel({ ...angle, name: 'Look at me' })).toEqual({ name: 'Look at me' });
  });
});

import { createPoseEvaluator, type Id, type Model } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import { autoRig, guessRoles } from './autorig.js';
import { createWarpDeformer } from './deformers.js';
import { activeFormIndex } from './grid.js';
import { setFormPoints, setRotationForm } from './keyform-edit.js';
import {
  findCounterpart,
  mirrorKey,
  MirrorError,
  mirrorValues,
  swapSideName,
  swapSideParameter,
} from './mirror.js';
import { addObjectKey, findObject, gridOf } from './objects.js';
import { squareMesh } from './test-fixtures.js';

/**
 * Two eyes, left and right of x = 0, and the standard parameters.
 *
 * @returns The model.
 */
function eyes(): Model {
  return {
    formatVersion: 1,
    canvas: { width: 10, height: 10, originX: 5, originY: 5, pixelsPerUnit: 1 },
    textures: ['t.png'],
    parameters: [
      { id: 'ParamEyeLOpen', name: 'Eye L Open', min: 0, max: 1, default: 1 },
      { id: 'ParamEyeROpen', name: 'Eye R Open', min: 0, max: 1, default: 1 },
      { id: 'ParamAngleX', name: 'Angle X', min: -30, max: 30, default: 0 },
    ],
    parts: [],
    deformers: [],
    meshes: [
      { ...squareMesh('eyeL', -3, 0, 2), name: 'Eye L' },
      { ...squareMesh('eyeR', 1, 0, 2), name: 'Eye R' },
    ],
  };
}

/**
 * Posed positions of one mesh.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @param values - Parameter values; others at their defaults.
 * @returns x, y pairs.
 */
function posed(model: Model, id: Id, values: Record<Id, number> = {}): number[] {
  const defaults = new Map(model.parameters.map((p) => [p.id, p.default]));
  const pose = createPoseEvaluator(model).evaluate((p) => values[p] ?? defaults.get(p) ?? 0);
  return Array.from(pose.byId.get(id)?.positions ?? []).map((v) => Math.round(v * 1e4) / 1e4);
}

/**
 * The form index of an object at some values.
 *
 * @param model - The model.
 * @param id - Object id.
 * @param values - Parameter values.
 * @returns The form index.
 */
function formAt(model: Model, id: Id, values: Record<Id, number>): number {
  const found = findObject(model, id);
  if (!found) throw new Error(id);
  const defaults = new Map(model.parameters.map((p) => [p.id, p.default]));
  return activeFormIndex(gridOf(found), (p) => values[p] ?? defaults.get(p) ?? 0) ?? -1;
}

describe('side names', () => {
  it('swaps sides in names and parameter ids', () => {
    expect(swapSideName('Eye L')).toBe('Eye R');
    expect(swapSideName('brow_left')).toBe('brow_right');
    expect(swapSideName('Iris R (copy)')).toBe('Iris L (copy)');
    expect(swapSideName('左目')).toBe('右目');
    expect(swapSideName('Lashes')).toBeNull();
    expect(swapSideParameter('ParamEyeLOpen')).toBe('ParamEyeROpen');
    expect(swapSideParameter('ParamBrowRY')).toBe('ParamBrowLY');
    expect(swapSideParameter('ParamAngleX')).toBeNull();
  });

  it('finds the counterpart of the same kind', () => {
    expect(findCounterpart(eyes(), 'eyeL')).toBe('eyeR');
    expect(findCounterpart(eyes(), 'nothing')).toBeNull();
  });

  it('mirrors parameter values: sides swap, turns negate', () => {
    const values = mirrorValues(
      eyes(),
      new Map([
        ['ParamEyeLOpen', 0],
        ['ParamAngleX', 30],
      ]),
      (p) => p === 'ParamAngleX',
    );
    expect([...values]).toEqual([
      ['ParamEyeROpen', 0],
      ['ParamAngleX', -30],
    ]);
  });
});

describe('mirrorKey', () => {
  it("copies one eye's key onto the other, flipped", () => {
    let model = addObjectKey(eyes(), 'eyeL', 'ParamEyeLOpen', 0);
    model = addObjectKey(model, 'eyeL', 'ParamEyeLOpen', 1);
    // Closed: the top edge drops by 1.5 and the outer (left) corner moves out by 0.5.
    model = setFormPoints(model, 'eyeL', 0, new Float32Array([-3.5, 1.5, -1, 1.5, -3, 2, -1, 2]));
    const { model: next, values } = mirrorKey(model, 'eyeL', 0, 'eyeR');
    expect([...values]).toEqual([['ParamEyeROpen', 0]]);
    // The right eye's outer corner is its right one: it moves out to the right.
    expect(posed(next, 'eyeR', { ParamEyeROpen: 0 })).toEqual([1, 1.5, 3.5, 1.5, 1, 2, 3, 2]);
    // Its rest shape and the left eye are untouched.
    expect(posed(next, 'eyeR')).toEqual([1, 0, 3, 0, 1, 2, 3, 2]);
    expect(posed(next, 'eyeL', { ParamEyeLOpen: 0 })).toEqual([-3.5, 1.5, -1, 1.5, -3, 2, -1, 2]);
  });

  it('mirrors an object onto itself at the opposite turn', () => {
    let model = addObjectKey(eyes(), 'eyeR', 'ParamAngleX', 0);
    model = addObjectKey(model, 'eyeR', 'ParamAngleX', 30);
    // Turned right: the whole eye moves right by 1, its right edge a little more.
    model = setFormPoints(model, 'eyeR', 1, new Float32Array([2, 0, 4.5, 0, 2, 2, 4.5, 2]));
    const next = mirrorKey(model, 'eyeR', 1, 'eyeR').model;
    expect(formAt(next, 'eyeR', { ParamAngleX: -30 })).toBeGreaterThanOrEqual(0);
    expect(posed(next, 'eyeR', { ParamAngleX: -30 })).toEqual([-0.5, 0, 2, 0, -0.5, 2, 2, 2]);
  });

  it('refuses to mirror a key onto itself', () => {
    expect(() => mirrorKey(eyes(), 'eyeL', 0, 'eyeL')).toThrow(MirrorError);
  });

  it('mirrors warp lattices through their parents', () => {
    let model = createWarpDeformer(eyes(), {
      children: ['eyeL'],
      name: 'Eye L',
      rows: 2,
      columns: 2,
    }).model;
    model = createWarpDeformer(model, {
      children: ['eyeR'],
      name: 'Eye R',
      rows: 2,
      columns: 2,
    }).model;
    const left = model.deformers.find((d) => d.name === 'Eye L')?.id ?? '';
    const right = findCounterpart(model, left) ?? '';
    expect(right).not.toBe('');
    model = addObjectKey(model, left, 'ParamEyeLOpen', 0);
    model = addObjectKey(model, left, 'ParamEyeLOpen', 1);
    const form = findObject(model, left);
    if (form?.kind !== 'warp') throw new Error('warp');
    // Squash the left eye's lattice to its bottom.
    const pts = form.object.keyforms.forms[0]?.points.slice() ?? new Float32Array();
    for (let i = 1; i < pts.length; i += 2) pts[i] = 0.9 + (pts[i] as number) * 0.1;
    model = setFormPoints(model, left, 0, pts);
    const next = mirrorKey(model, left, 0, right).model;
    const closedL = posed(next, 'eyeL', { ParamEyeLOpen: 0 });
    const closedR = posed(next, 'eyeR', { ParamEyeROpen: 0 });
    // Same heights on both sides.
    expect(closedR.filter((_, i) => i % 2 === 1)).toEqual(closedL.filter((_, i) => i % 2 === 1));
  });

  it('mirrors rotation keys with the opposite angle', () => {
    const source = eyes();
    const roles = guessRoles(source);
    roles.set('eyeL', 'face');
    roles.set('eyeR', 'body');
    const rigged = autoRig(source, { roles, physics: false, expressions: false }).model;
    const head = rigged.deformers.find((d) => d.name === 'Head')?.id ?? '';
    // Give the head a key at AngleX 30 that tilts it by 5 degrees.
    let model = addObjectKey(rigged, head, 'ParamAngleX', 0);
    model = addObjectKey(model, head, 'ParamAngleX', 30);
    const index = formAt(model, head, { ParamAngleX: 30 });
    model = setRotationForm(model, head, index, { angle: 5 });
    const next = mirrorKey(model, head, index, head).model;
    const found = findObject(next, head);
    if (found?.kind !== 'rotation') throw new Error('rotation');
    const mirrored = found.object.keyforms.forms[formAt(next, head, { ParamAngleX: -30 })];
    expect(mirrored?.angle).toBeCloseTo(-5, 6);
  });
});

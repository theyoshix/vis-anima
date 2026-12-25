import { evaluateCurve, type Model, type MotionCurve } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import {
  addPhysicsSetting,
  appendParticle,
  createExpression,
  createPhysicsOutput,
  createPhysicsSetting,
  neutralExpressionValue,
  removeExpressionParameter,
  removeParticle,
  setExpressionParameter,
  uniqueName,
  updateExpression,
  updatePhysicsSetting,
} from './behaviour-edit.js';
import { createRotationDeformer, createWarpDeformer } from './deformers.js';
import { createHistory, pushHistory, redo, replacePresent, undo } from './history.js';
import { hitMesh, hitPoint, hitRotationHandle, pointsInRect } from './hit-test.js';
import {
  createCurve,
  curvePoints,
  deleteCurvePoint,
  insertCurvePoint,
  moveBezierHandle,
  moveCurvePoint,
  setSegmentType,
  playheadAt,
} from './motion-edit.js';
import { addObjectKey } from './objects.js';
import {
  addParameter,
  deleteParameter,
  keysOutsideRange,
  ParameterEditError,
  parameterKeys,
  renameParameter,
  updateParameter,
} from './parameters.js';
import { poseRig } from './rig-pose.js';
import { testModel } from './test-fixtures.js';
import { DEFAULT_VIEW, panBy, screenMapping, toCanvas, toScreen, zoomAt } from './viewport.js';

describe('history', () => {
  it('undoes and redoes', () => {
    let h = createHistory(1);
    h = pushHistory(h, 2, 'two');
    h = pushHistory(h, 3, 'three');
    h = undo(h);
    expect(h.present.state).toBe(2);
    h = redo(h);
    expect(h.present.state).toBe(3);
    h = undo(undo(h));
    h = pushHistory(h, 9, 'nine');
    expect(h.future).toHaveLength(0);
    expect(undo(h).present.state).toBe(1);
  });

  it('replaces the present without an undo step', () => {
    const h = replacePresent(createHistory(1), 5);
    expect(h.present.state).toBe(5);
    expect(h.past).toHaveLength(0);
  });
});

describe('motion curves', () => {
  const curve = createCurve('parameter', 'ParamAngleX', 0, 2);

  it('inserts points by splitting segments', () => {
    const { curve: c, index } = insertCurvePoint(curve, 1, 10);
    expect(index).toBe(1);
    expect(curvePoints(c).map((p) => p.time)).toEqual([0, 1, 2]);
    expect(evaluateCurve(c, 0.5)).toBeCloseTo(5);
  });

  it('splits a bezier segment keeping its shape elsewhere', () => {
    let c: MotionCurve = { ...curve, segments: [{ type: 'linear', end: { time: 2, value: 10 } }] };
    c = setSegmentType(c, 0, 'bezier');
    c = moveBezierHandle(c, 0, 1, 0.5, 8);
    const before = evaluateCurve(c, 1.5);
    const mid = evaluateCurve(c, 0.8);
    const split = insertCurvePoint(c, 0.8, mid).curve;
    expect(split.segments).toHaveLength(2);
    expect(evaluateCurve(split, 1.5)).toBeCloseTo(before, 3);
  });

  it('moves points within their neighbours and deletes them', () => {
    let c = insertCurvePoint(curve, 1, 10).curve;
    c = moveCurvePoint(c, 1, 5, 3);
    expect(curvePoints(c)[1]?.time).toBeLessThan(2);
    expect(curvePoints(c)[1]?.value).toBe(3);
    c = deleteCurvePoint(c, 1);
    expect(curvePoints(c)).toHaveLength(2);
    expect(deleteCurvePoint(c, 1)).toBe(c);
  });

  it('appends and prepends points with lines', () => {
    const c = insertCurvePoint(curve, 3, 1).curve;
    expect(curvePoints(c).at(-1)).toEqual({ time: 3, value: 1 });
    const d = insertCurvePoint({ ...curve, start: { time: 0.5, value: 0 } }, 0, 4).curve;
    expect(d.start).toEqual({ time: 0, value: 4 });
  });
});

describe('expressions', () => {
  it('sets, replaces and removes parameter entries', () => {
    let e = createExpression('happy');
    e = setExpressionParameter(e, 'ParamAngleX', 1, 'add');
    e = setExpressionParameter(e, 'ParamAngleX', 2, 'multiply');
    expect(e.parameters).toEqual([{ id: 'ParamAngleX', value: 2, blend: 'multiply' }]);
    e = removeExpressionParameter(e, 'ParamAngleX');
    expect(e.parameters).toHaveLength(0);
    expect(neutralExpressionValue('multiply', 0)).toBe(1);
    expect(neutralExpressionValue('overwrite', 0.7)).toBe(0.7);
  });

  it('updates the model list', () => {
    const model = updateExpression(
      { ...testModel(), expressions: [createExpression('a')] },
      0,
      null,
    );
    expect(model.expressions).toEqual([]);
    expect(uniqueName(['a', 'a 2'], 'a')).toBe('a 3');
  });
});

describe('physics', () => {
  it('builds chains and keeps outputs pointing at valid particles', () => {
    let s = createPhysicsSetting('Hair', 'Hair', 'ParamAngleX');
    s = appendParticle(appendParticle(s));
    expect(s.particles).toHaveLength(4);
    expect(s.particles[3]?.position[1]).toBe(30);
    s = { ...s, outputs: [createPhysicsOutput('ParamHair', 3)] };
    s = removeParticle(s, 2);
    expect(s.outputs[0]?.particle).toBe(2);
    let model = addPhysicsSetting(testModel(), s);
    expect(model.physics?.gravity).toEqual([0, 1]);
    model = updatePhysicsSetting(model, 0, null);
    expect(model.physics?.settings).toHaveLength(0);
  });
});

describe('parameters', () => {
  it('edits ranges and clamps the default', () => {
    const model = updateParameter(testModel(), 'ParamAngleX', { min: 5, max: 10 });
    expect(model.parameters[0]?.default).toBe(5);
    expect(() => updateParameter(model, 'ParamAngleX', { min: 20 })).toThrow(ParameterEditError);
  });

  it('collects keys and reports unreachable ones', () => {
    let model = addObjectKey(testModel(), 'Face', 'ParamAngleX', -30);
    model = addObjectKey(model, 'Body', 'ParamAngleX', 30);
    expect(parameterKeys(model, 'ParamAngleX')).toEqual([-30, 30]);
    model = updateParameter(model, 'ParamAngleX', { min: -10 });
    expect(keysOutsideRange(model, 'ParamAngleX')).toEqual([-30]);
  });

  it('renames a parameter everywhere', () => {
    let model = addObjectKey(testModel(), 'Face', 'ParamAngleX', 0);
    model = {
      ...model,
      expressions: [setExpressionParameter(createExpression('e'), 'ParamAngleX', 1, 'add')],
    };
    model = renameParameter(model, 'ParamAngleX', 'ParamHeadX');
    expect(model.meshes[0]?.keyforms.parameters).toEqual(['ParamHeadX']);
    expect(model.expressions?.[0]?.parameters[0]?.id).toBe('ParamHeadX');
    expect(() => renameParameter(model, 'ParamHeadX', 'ParamAngleY')).toThrow(ParameterEditError);
  });

  it('adds and deletes parameters, keeping shapes at the default key', () => {
    let model = addParameter(testModel(), { id: 'P', name: 'P', min: 0, max: 1, default: 0 });
    expect(() => addParameter(model, { id: 'P', name: 'P', min: 0, max: 1, default: 0 })).toThrow();
    model = addObjectKey(addObjectKey(model, 'Face', 'P', 0), 'Face', 'P', 1);
    model = deleteParameter(model, 'P');
    expect(model.meshes[0]?.keyforms.parameters).toEqual([]);
    expect(model.meshes[0]?.keyforms.forms).toHaveLength(1);
  });
});

describe('hit testing', () => {
  it('finds points, meshes and handles', () => {
    const model = testModel();
    const pose = poseRig(model, () => 0);
    const face = pose.meshes.get('Face') as Float32Array;
    expect(hitPoint(face, 0.49, 0.49, 0.05)).toBe(3);
    expect(hitPoint(face, 3, 3, 0.05)).toBe(-1);
    expect(pointsInRect(face, -1, -1, 0, 0)).toEqual([0]);
    const meshes = model.meshes.map((mesh) => ({
      mesh,
      positions: pose.meshes.get(mesh.id) as Float32Array,
    }));
    expect(hitMesh(meshes, 0, 0.9)).toBe('Body');
    expect(hitMesh(meshes, 0, -0.4)).toBe('Face');
    expect(hitMesh(meshes, 5, 5)).toBeNull();

    const r = createRotationDeformer(model, { children: ['Face'], origin: [0, 0] });
    const handle = poseRig(r.model, () => 0).rotations.get(r.id);
    if (!handle) throw new Error('missing');
    expect(hitRotationHandle(handle, 0.5, 0, -0.5, 0.05)).toBe('angle');
    expect(hitRotationHandle(handle, 0.5, 0, 0, 0.05)).toBe('origin');
  });

  it('poses warp lattices on the canvas', () => {
    const w = createWarpDeformer(testModel(), {
      children: ['Face'],
      rows: 1,
      columns: 1,
      margin: 0,
    });
    const lattice = poseRig(w.model, () => 0).lattices.get(w.id);
    expect(Array.from(lattice ?? [])).toEqual([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]);
  });
});

describe('viewport', () => {
  const canvas = testModel().canvas;

  it('round-trips screen and canvas coordinates', () => {
    const m = screenMapping(canvas, 800, 400, DEFAULT_VIEW);
    // The 4x4 unit canvas fits the 400px height: 100px per unit, centred.
    expect(m.scale).toBeCloseTo(100);
    expect(toScreen(m, 0, 0)).toEqual([400, 200]);
    const [x, y] = toCanvas(m, 450, 120);
    expect(x).toBeCloseTo(0.5);
    expect(y).toBeCloseTo(-0.8);
  });

  it('zooms about the pointer and pans', () => {
    const view = zoomAt(canvas, 800, 400, DEFAULT_VIEW, 2, 500, 100);
    const before = toCanvas(screenMapping(canvas, 800, 400, DEFAULT_VIEW), 500, 100);
    const after = toCanvas(screenMapping(canvas, 800, 400, view), 500, 100);
    expect(after[0]).toBeCloseTo(before[0]);
    expect(after[1]).toBeCloseTo(before[1]);
    const panned = panBy(canvas, 800, 400, DEFAULT_VIEW, 100, 0);
    expect(toScreen(screenMapping(canvas, 800, 400, panned), 0, 0)[0]).toBeCloseTo(500);
  });
});

describe('motion helpers', () => {
  it('replaces curves and previews values', async () => {
    const { createMotion, replaceCurve, motionValuesAt } = await import('./motion-edit.js');
    const curve = insertCurvePoint(createCurve('parameter', 'ParamAngleX', 0, 2), 1, 30).curve;
    const motion = { ...createMotion('wave'), curves: [curve] };
    let model: Model = { ...testModel(), motions: [motion] };
    expect(motionValuesAt(motion, 0.5)).toEqual({ ParamAngleX: 15 });
    model = replaceCurve(model, 0, 0, null);
    expect(model.motions?.[0]?.curves).toHaveLength(0);
  });
});

describe('playheadAt', () => {
  it('advances, loops and stops at the end', () => {
    expect(playheadAt(0.5, 0.25, 2, false)).toEqual({ time: 0.75, done: false });
    expect(playheadAt(1.5, 1, 2, true)).toEqual({ time: 0.5, done: false });
    expect(playheadAt(1.5, 1, 2, false)).toEqual({ time: 2, done: true });
    expect(playheadAt(0, 1, 0, true).done).toBe(true);
  });
});

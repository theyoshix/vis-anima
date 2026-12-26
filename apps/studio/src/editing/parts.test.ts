import type { Model } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import { createWarpDeformer } from './deformers.js';
import { addObjectKey } from './objects.js';
import { characterParts, parametersMoving, partsOf, plainName } from './parts.js';
import { squareMesh, testModel } from './test-fixtures.js';
import { screenMapping, toScreen, viewInside } from './viewport.js';

function character(): Model {
  return {
    ...testModel(),
    meshes: [
      squareMesh('Back Hair', -0.6, -0.6, 1.2),
      squareMesh('Body', -0.5, 0.5, 1),
      squareMesh('belt_00002.png', -0.2, 1, 0.3),
      squareMesh('Sleeve A', 0.6, 0.6, 0.3),
      squareMesh('Sleeve B', -0.9, 0.6, 0.3),
      squareMesh('Hand B', -0.9, 0.9, 0.2),
      squareMesh('Face', -0.5, -0.5, 1),
    ],
  };
}

describe('character parts', () => {
  it('groups layers into named parts, head to toe', () => {
    const parts = characterParts(character());
    expect(parts.map((p) => p.name)).toEqual([
      'Face',
      'Eyes',
      'Mouth',
      'Back hair',
      'Left arm',
      'Right arm',
      'Body',
      'Belt',
    ]);
    expect(parts.find((p) => p.name === 'Left arm')?.ids).toEqual(['Sleeve B', 'Hand B']);
  });

  it('says what a missing layer would add, but lists it with no meshes', () => {
    const eyes = characterParts(character()).find((p) => p.id === 'eyes');
    expect(eyes?.ids).toEqual([]);
    expect(eyes?.missing).toMatch(/blink/);
  });

  it('puts every mesh in exactly one part', () => {
    const model = character();
    const ids = characterParts(model).flatMap((p) => p.ids);
    expect([...ids].sort()).toEqual(model.meshes.map((m) => m.id).sort());
  });

  it('keeps the parts while only shapes change, and not when a layer is renamed', () => {
    const model = character();
    const first = partsOf(model);
    expect(partsOf(addObjectKey(model, 'Face', 'ParamAngleX', 30))).toBe(first);
    const renamed = {
      ...model,
      meshes: model.meshes.map((m) => (m.id === 'Body' ? { ...m, name: 'Tail' } : m)),
    };
    expect(partsOf(renamed)).not.toBe(first);
    expect(partsOf(null)).toEqual([]);
  });

  it('cleans up layer names', () => {
    expect(plainName('layer-accessory_00002.png')).toBe('Accessory');
    expect(plainName('Red ribbon')).toBe('Red ribbon');
    expect(plainName('00012.png')).toBe('');
  });
});

describe('fitting the view', () => {
  it('centres the canvas in a rectangle of the viewport', () => {
    const { canvas } = testModel();
    const view = viewInside(canvas, 1000, 600, { left: 300, top: 50, width: 400, height: 500 });
    const m = screenMapping(canvas, 1000, 600, view);
    const [x0, y0] = toScreen(m, -2, -2);
    const [x1, y1] = toScreen(m, 2, 2);
    expect([x0, y0, x1, y1].map(Math.round)).toEqual([300, 100, 700, 500]);
  });
});

describe('parameters moving a part', () => {
  it('tells its own from those it shares through a deformer', () => {
    // Not standard ones, which belong to a part whatever they move.
    const parameters = ['Wind', 'Glow'].map((id) => ({
      id,
      name: id,
      min: 0,
      max: 30,
      default: 0,
    }));
    const warp = createWarpDeformer({ ...testModel(), parameters }, { children: ['Face', 'Body'] });
    let model = addObjectKey(warp.model, warp.id, 'Wind', 30);
    model = addObjectKey(model, 'Face', 'Glow', 30);
    expect(parametersMoving(model, ['Face'])).toEqual({
      own: ['Glow'],
      shared: ['Wind'],
    });
    expect(parametersMoving(model, ['Body'])).toEqual({ own: [], shared: ['Wind'] });
    expect(parametersMoving(model, ['Face', 'Body']).shared).toEqual([]);
  });

  it('gives the eyes their own sliders, though blinking also moves the brows', () => {
    const base: Model = {
      ...testModel(),
      parameters: [{ id: 'ParamEyeLOpen', name: 'Eye L Open', min: 0, max: 2, default: 1 }],
      meshes: [squareMesh('Face'), squareMesh('Left Eye'), squareMesh('Left Eyebrow')],
    };
    const model = ['Left Eye', 'Left Eyebrow'].reduce(
      (m, id) => addObjectKey(m, id, 'ParamEyeLOpen', 0),
      base,
    );
    expect(parametersMoving(model, ['Left Eye']).own).toEqual(['ParamEyeLOpen']);
    expect(parametersMoving(model, ['Left Eyebrow']).shared).toEqual(['ParamEyeLOpen']);
  });

  it('keeps a slider with the part it is about when it also nudges a neighbour', () => {
    const base: Model = {
      ...testModel(),
      meshes: [squareMesh('Sleeve'), squareMesh('Hand'), squareMesh('Body')],
    };
    const model = base.meshes.reduce((m, x) => addObjectKey(m, x.id, 'ParamAngleX', 30), base);
    expect(parametersMoving(model, ['Sleeve', 'Hand']).own).toEqual(['ParamAngleX']);
    expect(parametersMoving(model, ['Body']).shared).toEqual(['ParamAngleX']);
  });
});

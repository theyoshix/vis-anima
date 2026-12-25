import { describe, expect, it } from 'vitest';
import { findHeadMeshes, framingRegion, poseBounds } from './framing.js';
import type { ArtMesh, Model } from './model.js';
import { createPoseEvaluator } from './pose.js';

/** A triangle covering a box, optionally shifted right by ParamAngleX. */
function box(id: string, x: number, y: number, w: number, h: number, turns: boolean): ArtMesh {
  const at = (dx: number) => ({
    positions: new Float32Array([x + dx, y, x + w + dx, y, x + dx, y + h, x + w + dx, y + h]),
    opacity: 1,
    drawOrder: 500,
  });
  return {
    id,
    name: id,
    part: null,
    parentDeformer: null,
    texture: 0,
    uvs: new Float32Array(8),
    indices: new Uint16Array([0, 1, 2, 1, 2, 3]),
    blendMode: 'normal',
    masks: [],
    invertMask: false,
    culling: false,
    keyforms: turns
      ? { parameters: ['ParamAngleX'], keys: [[0, 30]], forms: [at(0), at(0.1)] }
      : { parameters: [], keys: [], forms: [at(0)] },
  };
}

/** A figure 10 units tall with a 2-unit head on top. */
function figure(withHead = true): Model {
  return {
    formatVersion: 1,
    canvas: { width: 1000, height: 1000, originX: 500, originY: 0, pixelsPerUnit: 100 },
    textures: [],
    parameters: withHead ? [{ id: 'ParamAngleX', name: 'X', min: -30, max: 30, default: 0 }] : [],
    parts: [],
    deformers: [],
    meshes: [box('Head', -1, 0, 2, 2, withHead), box('Body', -2, 2, 4, 8, false)],
  };
}

describe('framing', () => {
  it('finds the head by what moves with the head parameter', () => {
    const model = figure();
    expect([...findHeadMeshes(model, createPoseEvaluator(model))]).toEqual(['Head']);
    expect(findHeadMeshes(figure(false), createPoseEvaluator(figure(false))).size).toBe(0);
  });

  it('frames the face, a portrait and the whole figure', () => {
    const model = figure();
    const evaluator = createPoseEvaluator(model);
    const head = findHeadMeshes(model, evaluator);
    const pose = evaluator.evaluate(() => 0);
    expect(poseBounds(pose)).toEqual({ x: -2, y: 0, width: 4, height: 10 });

    const face = framingRegion('face', pose, head);
    expect(face.x + face.width / 2).toBeCloseTo(0);
    expect(face.width).toBeCloseTo(1.7);

    const portrait = framingRegion('portrait', pose, head);
    expect(portrait.y).toBeLessThan(0); // a little room above the head
    expect(portrait.y + portrait.height).toBeGreaterThan(2); // down past the chin
    expect(portrait.y + portrait.height).toBeLessThan(5); // but not the whole body

    const full = framingRegion('full', pose, head);
    expect(full.height).toBeGreaterThan(10);
  });

  it('guesses the top of a model with no head parameter', () => {
    const model = figure(false);
    const pose = createPoseEvaluator(model).evaluate(() => 0);
    const portrait = framingRegion('portrait', pose, new Set());
    expect(portrait.y + portrait.height).toBeLessThan(5);
  });
});

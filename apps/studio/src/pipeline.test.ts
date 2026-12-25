// End to end: a layered PSD becomes a rigged model, is saved as .anima,
// plays in the player's animator, and merges with another model.
import { createImage, importPsd, type RgbaImage } from '@vis-anima/authoring';
import { createPoseEvaluator, readAnima, type Model, type WarpDeformer } from '@vis-anima/core';
import { Animator } from '@vis-anima/player';
import { writePsd, type Layer } from 'ag-psd';
import { describe, expect, it } from 'vitest';
import {
  encodeAtlasPage,
  importPsdDocument,
  mergeDocuments,
  namespaceFromName,
  psdResultToDocument,
} from './authoring-io.js';
import { createWarpDeformer } from './editing/deformers.js';
import { keyIndexOf } from './editing/grid.js';
import { formPoints, setFormPoints } from './editing/keyform-edit.js';
import { addObjectKey, findObject } from './editing/objects.js';
import { addParameter } from './editing/parameters.js';
import { openAnima, saveAnima } from './load-model.js';

/** A filled disc of one colour on a transparent square. */
function disc(size: number, color: [number, number, number, number]): RgbaImage {
  const image = createImage(size, size);
  const c = size / 2;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (Math.hypot(x + 0.5 - c, y + 0.5 - c) <= c - 1) image.data.set(color, (y * size + x) * 4);
  return image;
}

/** A PSD pixel layer. */
function layer(name: string, left: number, top: number, image: RgbaImage): Layer {
  return {
    name,
    left,
    top,
    right: left + image.width,
    bottom: top + image.height,
    imageData: { width: image.width, height: image.height, data: image.data },
  };
}

/** A small character: a body, and a head group with a face and an eye. */
function characterPsd(): Uint8Array {
  return new Uint8Array(
    writePsd({
      width: 200,
      height: 200,
      children: [
        layer('Body', 50, 90, disc(100, [200, 40, 40, 255])),
        {
          name: 'Head',
          children: [
            layer('Face', 60, 10, disc(80, [240, 200, 170, 255])),
            layer('Eye', 110, 40, disc(12, [20, 20, 20, 255])),
          ],
        },
      ],
    }),
  );
}

/** Every mesh's posed vertices. */
function posed(model: Model, values: Record<string, number>): Map<string, number[]> {
  const pose = createPoseEvaluator(model).evaluate((id) => values[id] ?? 0);
  return new Map([...pose.byId].map(([id, m]) => [id, Array.from(m.positions)]));
}

/** The largest coordinate difference between two poses. */
function maxDifference(a: Map<string, number[]>, b: Map<string, number[]>): number {
  let max = 0;
  for (const [id, pts] of a) {
    const other = b.get(id) ?? [];
    pts.forEach((v, i) => (max = Math.max(max, Math.abs(v - (other[i] ?? NaN)))));
  }
  return max;
}

/**
 * Rigs a head turn: a warp around the head's meshes, keyed on ParamAngleX
 * at 0 and 30, with the lattice shifted right at 30.
 */
function rigHeadTurn(model: Model): { model: Model; shift: number } {
  let next = addParameter(model, {
    id: 'ParamAngleX',
    name: 'Angle X',
    min: -30,
    max: 30,
    default: 0,
  });
  const headMeshes = next.meshes.filter((m) => m.name !== 'Body').map((m) => m.id);
  const created = createWarpDeformer(next, { children: headMeshes, rows: 2, columns: 2 });
  next = addObjectKey(created.model, created.id, 'ParamAngleX', 0);
  next = addObjectKey(next, created.id, 'ParamAngleX', 30);
  const warp = next.deformers.find((d) => d.id === created.id) as WarpDeformer;
  const at30 = keyIndexOf(warp.keyforms.keys[0] ?? [], 30);
  const points = formPoints(findObject(next, created.id)!, at30).slice();
  const shift = 0.25 * Math.abs((points[2] ?? 1) - (points[0] ?? 0)); // a quarter of a cell
  for (let i = 0; i < points.length; i += 2) points[i] = (points[i] ?? 0) + shift;
  return { model: setFormPoints(next, created.id, at30, points), shift };
}

describe('PSD to player, end to end', () => {
  it('imports, rigs, saves, reloads and animates a model', async () => {
    const doc = await importPsdDocument(characterPsd(), 'Character');
    expect(doc.model.meshes.map((m) => m.name)).toEqual(['Body', 'Face', 'Eye']);
    expect(doc.model.parts.map((p) => p.name)).toEqual(['Head']);
    expect(doc.textures).toHaveLength(1);

    const { model: rigged } = rigHeadTurn(doc.model);
    const rest = posed(rigged, {});
    const turned = posed(rigged, { ParamAngleX: 30 });
    expect(maxDifference(rest, turned)).toBeGreaterThan(0);
    // The body is not in the warp and stays put.
    const body = rigged.meshes.find((m) => m.name === 'Body')?.id as string;
    expect(turned.get(body)).toEqual(rest.get(body));

    // Save and reopen: the pose is the same.
    const bytes = saveAnima({ ...doc, model: rigged });
    const reopened = openAnima(bytes, 'Character');
    expect(reopened.name).toBe('Character');
    expect(maxDifference(turned, posed(reopened.model, { ParamAngleX: 30 }))).toBeLessThan(1e-6);
    expect(readAnima(bytes).textures[0]).toEqual(doc.textures[0]);

    // The player's animator turns the head when the LLM says look right.
    const animator = new Animator(reopened.model, { idle: false });
    animator.apply({ type: 'look_at', x: 1, y: 0 });
    animator.update(0);
    animator.update(1000);
    expect(animator.valueOf('ParamAngleX')).toBe(30);
    const played = createPoseEvaluator(reopened.model).evaluate((id) => animator.valueOf(id));
    const playedPose = new Map([...played.byId].map(([id, m]) => [id, Array.from(m.positions)]));
    expect(maxDifference(turned, playedPose)).toBeLessThan(1e-6);
  });

  it('merges a second model into the first', async () => {
    const options = { encode: encodeAtlasPage };
    const base = await importPsd(characterPsd(), options);
    const hat = await importPsd(
      new Uint8Array(
        writePsd({
          width: 64,
          height: 64,
          children: [layer('Hat', 0, 0, disc(64, [40, 40, 200, 255]))],
        }),
      ),
      options,
    );
    const merged = mergeDocuments(
      { model: base.model, pixels: base.textures.map((t) => t.image) },
      { model: hat.model, pixels: hat.textures.map((t) => t.image) },
      { namespace: namespaceFromName('Hat.anima'), placement: { x: 68, y: 0 } },
    );
    expect(merged.model.meshes.map((m) => m.name)).toEqual(['Body', 'Face', 'Eye', 'Hat']);
    expect(merged.model.meshes[3]?.id.startsWith('Hat.')).toBe(true);

    // The result is a valid document that saves and reopens.
    const doc = psdResultToDocument(base, 'Character');
    const saved = openAnima(
      saveAnima({ ...doc, model: merged.model, textures: merged.textures }),
      'Merged',
    );
    expect(saved.model.meshes).toHaveLength(4);
    expect(saved.textures).toHaveLength(merged.model.textures.length);
  });
});

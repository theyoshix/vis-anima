import type { ArtMesh, Model } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import { createImage, type RgbaImage } from './image.js';
import { mergeModels, type ModelSource } from './merge.js';
import { layersToModel, type LayerNode } from './psd.js';

type Color = [number, number, number, number];

function square(size: number, color: Color): RgbaImage {
  const image = createImage(size, size);
  for (let i = 0; i < size * size; i++) image.data.set(color, i * 4);
  return image;
}

function img(
  name: string,
  left: number,
  top: number,
  image: RgbaImage,
  clipping = false,
): LayerNode {
  return {
    kind: 'image',
    name,
    image,
    left,
    top,
    opacity: 1,
    visible: true,
    blendMode: 'normal',
    clipping,
  };
}

/** Texture colour a mesh shows at canvas position (px, py), or null if outside. */
function sample(
  textures: readonly RgbaImage[],
  mesh: ArtMesh,
  px: number,
  py: number,
): Color | null {
  const pos = mesh.keyforms.forms[0]!.positions;
  const idx = mesh.indices;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t]!, idx[t + 1]!, idx[t + 2]!];
    const [ax, ay, bx, by, cx, cy] = [
      pos[a * 2]!,
      pos[a * 2 + 1]!,
      pos[b * 2]!,
      pos[b * 2 + 1]!,
      pos[c * 2]!,
      pos[c * 2 + 1]!,
    ];
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    const wa = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / det;
    const wb = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / det;
    const wc = 1 - wa - wb;
    if (wa < -1e-6 || wb < -1e-6 || wc < -1e-6) continue;
    const u = wa * mesh.uvs[a * 2]! + wb * mesh.uvs[b * 2]! + wc * mesh.uvs[c * 2]!;
    const v = wa * mesh.uvs[a * 2 + 1]! + wb * mesh.uvs[b * 2 + 1]! + wc * mesh.uvs[c * 2 + 1]!;
    const tex = textures[mesh.texture]!;
    const o = (Math.floor(v * tex.height) * tex.width + Math.floor(u * tex.width)) * 4;
    return [tex.data[o]!, tex.data[o + 1]!, tex.data[o + 2]!, tex.data[o + 3]!];
  }
  return null;
}

/** A small model from layers, with parameters, a keyformed mesh and behaviour. */
function build(colorA: Color, colorB: Color, paramRange: [number, number]): ModelSource {
  const { model, textures } = layersToModel({
    width: 100,
    height: 100,
    children: [
      {
        kind: 'group',
        name: 'Head',
        opacity: 1,
        visible: true,
        blendMode: 'pass through',
        children: [img('Face', 10, 10, square(30, colorA))],
      },
      img('Hair', 50, 50, square(20, colorB)),
      img('Shine', 52, 52, square(8, [255, 255, 255, 255]), true),
    ],
  });
  model.parameters.push(
    { id: 'ParamAngleX', name: 'Angle X', min: paramRange[0], max: paramRange[1], default: 0 },
    { id: 'ParamHair', name: 'Hair', min: 0, max: 1, default: 0 },
  );
  const hair = model.meshes[1]!;
  const form = hair.keyforms.forms[0]!;
  hair.keyforms = {
    parameters: ['ParamHair'],
    keys: [[0, 1]],
    forms: [form, { ...form, positions: form.positions.map((v) => v + 1) }],
  };
  model.expressions = [
    {
      name: 'smile',
      fadeIn: 0.5,
      fadeOut: 0.5,
      parameters: [{ id: 'ParamHair', value: 1, blend: 'add' }],
    },
  ];
  model.motions = [
    {
      name: 'idle',
      group: 'Idle',
      duration: 1,
      loop: true,
      fadeIn: 0,
      fadeOut: 0,
      curves: [
        { target: 'parameter', id: 'ParamAngleX', start: { time: 0, value: 0 }, segments: [] },
        {
          target: 'partOpacity',
          id: model.parts[0]!.id,
          start: { time: 0, value: 1 },
          segments: [],
        },
      ],
      events: [],
    },
  ];
  model.parameterSets = [{ name: 'LipSync', ids: ['ParamHair'] }];
  model.glue = [
    {
      id: 'Seam',
      name: 'Seam',
      meshes: [model.meshes[0]!.id, hair.id],
      pairs: Uint16Array.from([0, 0]),
      weights: Float32Array.from([0.5]),
      intensity: 1,
    },
  ];
  return { model, textures: textures.map((t) => t.image) };
}

const RED: Color = [255, 0, 0, 255];
const GREEN: Color = [0, 255, 0, 255];
const BLUE: Color = [0, 0, 255, 255];
const YELLOW: Color = [255, 255, 0, 255];

describe('mergeModels', () => {
  const base = build(RED, GREEN, [-30, 30]);
  const added = build(BLUE, YELLOW, [-45, 45]);

  it('keeps every mesh and namespaces the added ids', () => {
    const { model, idMap } = mergeModels(base, added, { namespace: 'b' });
    expect(model.meshes).toHaveLength(base.model.meshes.length + added.model.meshes.length);
    const ids = model.meshes.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of added.model.meshes) expect(idMap.meshes.get(m.id)).toBe(`b.${m.id}`);
    // Base keeps its ids and comes first.
    expect(ids.slice(0, base.model.meshes.length)).toEqual(base.model.meshes.map((m) => m.id));
  });

  it('leaves its inputs unchanged', () => {
    const uvs = base.model.meshes.map((m) => m.uvs.slice());
    mergeModels(base, added);
    base.model.meshes.forEach((m, i) => expect(m.uvs).toEqual(uvs[i]));
    expect(base.model.meshes).toHaveLength(3);
  });

  it('remaps parts, masks, keyform parameters and behaviour', () => {
    const { model, idMap } = mergeModels(base, added, {
      namespace: 'b',
      parameters: 'unify-standard',
    });
    const head = added.model.parts[0]!.id;
    const newHead = idMap.parts.get(head)!;
    const wrapper = model.parts.find((p) => p.name === 'b')!;
    expect(model.parts.find((p) => p.id === newHead)!.parent).toBe(wrapper.id);
    const face = model.meshes.find((m) => m.id === idMap.meshes.get(added.model.meshes[0]!.id))!;
    expect(face.part).toBe(newHead);
    const hair = model.meshes.find((m) => m.id === idMap.meshes.get(added.model.meshes[1]!.id))!;
    expect(hair.part).toBe(wrapper.id);
    expect(hair.keyforms.parameters).toEqual(['b.ParamHair']);
    const shine = model.meshes.find((m) => m.id === idMap.meshes.get(added.model.meshes[2]!.id))!;
    expect(shine.masks).toEqual([hair.id]);
    // Behaviour.
    expect(model.expressions!.map((e) => e.name)).toEqual(['smile', 'b.smile']);
    expect(model.expressions![1]!.parameters[0]!.id).toBe('b.ParamHair');
    const motion = model.motions![1]!;
    expect(motion.name).toBe('b.idle');
    expect(motion.curves[0]!.id).toBe('ParamAngleX');
    expect(motion.curves[1]!.id).toBe(newHead);
    expect(model.parameterSets).toEqual([{ name: 'LipSync', ids: ['ParamHair', 'b.ParamHair'] }]);
    expect(model.glue!.map((g) => g.id)).toEqual(['Seam', 'b.Seam']);
    expect(model.glue![1]!.meshes).toEqual([face.id, hair.id]);
    // Finished meshes stay finished, under their new ids.
    const [first] = added.model.meshes;
    const done = mergeModels(base, { ...added, model: { ...added.model, finished: [first!.id] } });
    expect(done.model.finished).toEqual([done.idMap.meshes.get(first!.id)]);
    // Every reference in the merged model resolves.
    const paramIds = new Set(model.parameters.map((p) => p.id));
    const partIds = new Set(model.parts.map((p) => p.id));
    const meshIds = new Set(model.meshes.map((m) => m.id));
    for (const m of model.meshes) {
      if (m.part) expect(partIds.has(m.part)).toBe(true);
      for (const p of m.keyforms.parameters) expect(paramIds.has(p)).toBe(true);
      for (const id of m.masks) expect(meshIds.has(id)).toBe(true);
    }
  });

  it('unifies shared standard parameters and widens their range', () => {
    const { model, warnings } = mergeModels(base, added, { parameters: 'unify-standard' });
    const angle = model.parameters.filter((p) => p.id === 'ParamAngleX');
    expect(angle).toHaveLength(1);
    expect(angle[0]).toMatchObject({ min: -45, max: 45, default: 0 });
    expect(model.parameters.map((p) => p.id)).toEqual([
      'ParamAngleX',
      'ParamHair',
      'merged.ParamHair',
    ]);
    expect(warnings.some((w) => w.includes('ParamAngleX'))).toBe(true);
  });

  it('unifies every shared parameter by default, or none with separate', () => {
    expect(mergeModels(base, added).model.parameters.map((p) => p.id)).toEqual([
      'ParamAngleX',
      'ParamHair',
    ]);
    expect(mergeModels(base, added, { parameters: 'separate' }).model.parameters).toHaveLength(4);
  });

  it('merges parts with the same id on request', () => {
    const { model, idMap } = mergeModels(base, added, { parts: 'merge', wrapPart: false });
    const head = base.model.parts[0]!.id;
    expect(idMap.parts.get(head)).toBe(head);
    expect(model.parts.filter((p) => p.id === head)).toHaveLength(1);
    const face = model.meshes.find((m) => m.id === idMap.meshes.get(added.model.meshes[0]!.id))!;
    expect(face.part).toBe(head);
    const hair = model.meshes.find((m) => m.id === idMap.meshes.get(added.model.meshes[1]!.id))!;
    expect(hair.part).toBeNull();
  });

  it('repacks both models into one atlas with correct uvs', () => {
    const { model, textures } = mergeModels(base, added, { namespace: 'b' });
    expect(textures).toBeDefined();
    const images = textures!.map((t) => t.image);
    expect(model.textures).toEqual(textures!.map((t) => t.path));
    // Canvas centre is the origin; document pixel (x, y) is at (x + 0.5 - 50, y + 0.5 - 50).
    const at = (i: number, x: number, y: number): Color | null =>
      sample(images, model.meshes[i]!, x - 49.5, y - 49.5);
    expect(at(0, 25, 25)).toEqual(RED);
    expect(at(1, 60, 60)).toEqual(GREEN);
    expect(at(3, 25, 25)).toEqual(BLUE);
    expect(at(4, 60, 60)).toEqual(YELLOW);
    expect(at(5, 55, 55)).toEqual([255, 255, 255, 255]);
  });

  it('places the added model on the base canvas', () => {
    const scaled: Model = { ...added.model, canvas: { ...added.model.canvas, pixelsPerUnit: 2 } };
    const { model } = mergeModels(
      base,
      { model: scaled },
      { placement: { x: 10, y: 20, scale: 0.5 } },
    );
    // A vertex at added units u maps to base pixels 10 + 0.5 * (u * 2 + 50).
    const before = scaled.meshes[0]!.keyforms.forms[0]!.positions;
    const after = model.meshes[3]!.keyforms.forms[0]!.positions;
    for (let i = 0; i < before.length; i += 2) {
      expect(after[i]! + 50).toBeCloseTo(10 + 0.5 * (before[i]! * 2 + 50), 4);
      expect(after[i + 1]! + 50).toBeCloseTo(20 + 0.5 * (before[i + 1]! * 2 + 50), 4);
    }
    // Without texture pixels, textures are concatenated.
    expect(model.meshes[3]!.texture).toBe(base.model.textures.length + scaled.meshes[0]!.texture);
  });
});

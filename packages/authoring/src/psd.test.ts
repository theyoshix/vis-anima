import { writePsd, type Layer } from 'ag-psd';
import type { ArtMesh, Model } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import { createImage, type RgbaImage } from './image.js';
import { importPsd, layersToModel, mapBlendMode, type ModelTexture } from './psd.js';

type Color = [number, number, number, number];

/** A layer image: a filled disc of one colour on a transparent square. */
function disc(size: number, color: Color): RgbaImage {
  const image = createImage(size, size);
  const c = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (Math.hypot(x + 0.5 - c, y + 0.5 - c) <= c - 1) image.data.set(color, (y * size + x) * 4);
    }
  }
  return image;
}

function layer(
  name: string,
  left: number,
  top: number,
  image: RgbaImage,
  extra: Partial<Layer> = {},
): Layer {
  return {
    name,
    left,
    top,
    right: left + image.width,
    bottom: top + image.height,
    imageData: { width: image.width, height: image.height, data: image.data },
    ...extra,
  };
}

/**
 * Samples the texture colour a mesh shows at a canvas position: finds the
 * triangle containing it and interpolates the uvs.
 */
function sampleMesh(
  model: Model,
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
    const x = Math.floor(u * tex.width);
    const y = Math.floor(v * tex.height);
    const o = (y * tex.width + x) * 4;
    return [tex.data[o]!, tex.data[o + 1]!, tex.data[o + 2]!, tex.data[o + 3]!];
  }
  void model;
  return null;
}

/** Canvas position (model units) of a document pixel centre. */
function toCanvas(model: Model, x: number, y: number): [number, number] {
  const c = model.canvas;
  return [(x + 0.5 - c.originX) / c.pixelsPerUnit, (y + 0.5 - c.originY) / c.pixelsPerUnit];
}

const RED: Color = [255, 0, 0, 255];
const GREEN: Color = [0, 255, 0, 255];
const BLUE: Color = [0, 0, 255, 255];
const WHITE: Color = [255, 255, 255, 255];

function samplePsd(): Uint8Array {
  return new Uint8Array(
    writePsd({
      width: 200,
      height: 150,
      children: [
        layer('Body', 20, 30, disc(80, RED)),
        layer('Shade', 30, 40, disc(40, BLUE), {
          clipping: true,
          blendMode: 'multiply',
          opacity: 0.5,
        }),
        {
          name: 'Head',
          opacity: 0.8,
          children: [
            layer('Face', 110, 20, disc(60, GREEN)),
            layer('Eye L', 120, 40, disc(10, WHITE)),
          ],
        },
        { name: 'Extras', hidden: true, children: [layer('Hat', 100, 0, disc(30, BLUE))] },
        layer('Glow', 0, 100, disc(20, WHITE), { blendMode: 'screen', hidden: true }),
      ],
    }),
  );
}

describe('importPsd', () => {
  it('turns groups into parts and layers into meshes', async () => {
    const { model, textures, warnings } = await importPsd(samplePsd(), {
      encode: () => new Uint8Array([1, 2, 3]),
    });
    expect(model.parts.map((p) => p.name)).toEqual(['Head', 'Extras']);
    expect(model.parts[0]!.keyforms.forms[0]!.opacity).toBeCloseTo(0.8, 2);
    expect(model.meshes.map((m) => m.name)).toEqual([
      'Body',
      'Shade',
      'Face',
      'Eye L',
      'Hat',
      'Glow',
    ]);
    const byName = new Map(model.meshes.map((m) => [m.name, m]));
    const head = model.parts.find((p) => p.name === 'Head')!;
    expect(byName.get('Face')!.part).toBe(head.id);
    expect(byName.get('Body')!.part).toBeNull();
    // Visibility, opacity, blend modes, clipping.
    expect(byName.get('Hat')!.visible).toBe(false);
    expect(byName.get('Glow')!.visible).toBe(false);
    expect(byName.get('Face')!.visible).toBeUndefined();
    expect(byName.get('Shade')!.blendMode).toBe('multiply');
    expect(byName.get('Shade')!.keyforms.forms[0]!.opacity).toBeCloseTo(0.5, 2);
    expect(byName.get('Shade')!.masks).toEqual([byName.get('Body')!.id]);
    expect(byName.get('Glow')!.blendMode).toBe('additive');
    expect(warnings.some((w) => w.includes('Glow') && w.includes('approximated'))).toBe(true);
    // Draw order follows the layer order.
    const orders = model.meshes.map((m) => m.keyforms.forms[0]!.drawOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    // Textures.
    expect(model.textures).toEqual(textures.map((t: ModelTexture) => t.path));
    expect(textures[0]!.data).toEqual(new Uint8Array([1, 2, 3]));
    // Ids are unique.
    expect(new Set(model.meshes.map((m) => m.id)).size).toBe(model.meshes.length);
  });

  it('maps each mesh onto its own pixels in the atlas', async () => {
    const { model, textures } = await importPsd(samplePsd());
    const images = textures.map((t) => t.image);
    const check = (name: string, x: number, y: number, color: Color): void => {
      const mesh = model.meshes.find((m) => m.name === name)!;
      const [cx, cy] = toCanvas(model, x, y);
      expect(sampleMesh(model, images, mesh, cx, cy)).toEqual(color);
    };
    check('Body', 60, 70, RED);
    check('Shade', 50, 60, BLUE);
    check('Face', 140, 50, GREEN);
    check('Eye L', 125, 45, WHITE);
    check('Hat', 115, 15, BLUE);
  });

  it('places mesh vertices around the layer in canvas units', async () => {
    const { model } = await importPsd(samplePsd(), { pixelsPerUnit: 100 });
    const face = model.meshes.find((m) => m.name === 'Face')!;
    const pos = face.keyforms.forms[0]!.positions;
    for (let i = 0; i < pos.length; i += 2) {
      const px = pos[i]! * 100 + 100;
      const py = pos[i + 1]! * 100 + 75;
      expect(Math.hypot(px - 140, py - 50)).toBeLessThan(30 + 3);
    }
  });
});

describe('layersToModel', () => {
  it('skips empty layers and hidden layers on request', () => {
    const { model, warnings } = layersToModel(
      {
        width: 50,
        height: 50,
        children: [
          {
            kind: 'image',
            name: 'Empty',
            image: createImage(5, 5),
            left: 0,
            top: 0,
            opacity: 1,
            visible: true,
            blendMode: 'normal',
            clipping: false,
          },
          {
            kind: 'image',
            name: 'Hidden',
            image: disc(10, RED),
            left: 0,
            top: 0,
            opacity: 1,
            visible: false,
            blendMode: 'normal',
            clipping: false,
          },
          {
            kind: 'image',
            name: 'Shown',
            image: disc(10, RED),
            left: 0,
            top: 0,
            opacity: 1,
            visible: true,
            blendMode: 'normal',
            clipping: false,
          },
        ],
      },
      { skipHidden: true },
    );
    expect(model.meshes.map((m) => m.name)).toEqual(['Shown']);
    expect(warnings.some((w) => w.includes('Empty'))).toBe(true);
  });

  it('grows the atlas page for a layer taller than 2048 pixels', () => {
    const tall = createImage(40, 2300);
    tall.data.fill(255);
    const { model, textures } = layersToModel({
      width: 100,
      height: 2400,
      children: [
        {
          kind: 'image',
          name: 'Robe',
          image: tall,
          left: 30,
          top: 50,
          opacity: 1,
          visible: true,
          blendMode: 'normal',
          clipping: false,
        },
      ],
    });
    expect(model.meshes).toHaveLength(1);
    expect(textures[0]?.image.height).toBe(4096);
  });

  it('maps blend modes', () => {
    expect(mapBlendMode('multiply')).toEqual({ mode: 'multiply', exact: true });
    expect(mapBlendMode('linear dodge')).toEqual({ mode: 'additive', exact: true });
    expect(mapBlendMode('overlay')).toEqual({ mode: 'normal', exact: false });
  });
});

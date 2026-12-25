import { zipSync, strToU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import { AnimaFormatError, readAnima, writeAnima } from './anima-file.js';
import type { Model } from './model.js';

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

function sampleModel(): Model {
  return {
    formatVersion: 1,
    canvas: { width: 100, height: 200, originX: 50, originY: 100, pixelsPerUnit: 100 },
    textures: ['whatever.png'],
    parameters: [{ id: 'ParamAngleX', name: 'Angle X', min: -30, max: 30, default: 0 }],
    parts: [
      {
        id: 'Head',
        name: 'Head',
        parent: null,
        keyforms: { parameters: [], keys: [], forms: [{ opacity: 1, drawOrder: 500 }] },
      },
    ],
    deformers: [
      {
        id: 'W',
        name: 'W',
        part: 'Head',
        parentDeformer: null,
        kind: 'warp',
        rows: 1,
        columns: 1,
        keyforms: {
          parameters: [],
          keys: [],
          forms: [{ points: new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), opacity: 1 }],
        },
      },
    ],
    meshes: [
      {
        id: 'Face',
        name: 'Face',
        part: 'Head',
        parentDeformer: 'W',
        texture: 0,
        uvs: new Float32Array([0, 0, 1, 0, 0, 1]),
        indices: new Uint16Array([0, 1, 2]),
        blendMode: 'normal',
        masks: [],
        invertMask: false,
        culling: false,
        keyforms: {
          parameters: ['ParamAngleX'],
          keys: [[-30, 30]],
          forms: [
            {
              positions: new Float32Array([0.1, 0.2, 0.3, 0.4, 0.5, 0.6]),
              opacity: 1,
              drawOrder: 500,
            },
            {
              positions: new Float32Array([0.7, 0.8, 0.9, 1.0, 1.1, 1.2]),
              opacity: 0.5,
              drawOrder: 510,
              color: { multiply: [1, 0.5, 1], screen: [0, 0, 0] },
            },
          ],
        },
      },
    ],
    expressions: [
      {
        name: 'happy',
        fadeIn: 0.3,
        fadeOut: 0.3,
        parameters: [{ id: 'ParamAngleX', value: 5, blend: 'add' }],
      },
    ],
    motions: [
      {
        name: 'nod',
        group: 'Idle',
        duration: 1,
        loop: false,
        fadeIn: 0.5,
        fadeOut: 0.5,
        events: [],
        curves: [
          {
            target: 'parameter',
            id: 'ParamAngleX',
            start: { time: 0, value: 0 },
            segments: [{ type: 'linear', end: { time: 1, value: 10 } }],
          },
        ],
      },
    ],
    parameterSets: [{ name: 'LipSync', ids: ['ParamMouthOpenY'] }],
  };
}

describe('writeAnima / readAnima', () => {
  it('round-trips a model, its typed arrays and its textures', () => {
    const bytes = writeAnima(sampleModel(), [PNG], { name: 'Sample', author: 'Me' });
    const { model, textures, meta } = readAnima(bytes);

    expect(meta).toEqual({ name: 'Sample', author: 'Me' });
    expect(model.textures).toEqual(['textures/0.png']);
    expect(Array.from(textures[0]!)).toEqual(Array.from(PNG));

    const original = sampleModel();
    const mesh = model.meshes[0]!;
    expect(mesh.uvs).toBeInstanceOf(Float32Array);
    expect(mesh.indices).toBeInstanceOf(Uint16Array);
    expect(Array.from(mesh.keyforms.forms[1]!.positions)).toEqual(
      Array.from(original.meshes[0]!.keyforms.forms[1]!.positions),
    );
    expect({ ...model, textures: original.textures }).toEqual(original);
  });

  it('rejects files from a newer version', () => {
    const bytes = zipSync({
      'meta.json': strToU8(JSON.stringify({ format: 'vis-anima', formatVersion: 99 })),
      'model.json': strToU8('{}'),
    });
    expect(() => readAnima(bytes)).toThrow(/newer than this version/);
  });

  it('rejects other files', () => {
    expect(() => readAnima(new Uint8Array([1, 2, 3]))).toThrow(AnimaFormatError);
    expect(() => writeAnima(sampleModel(), [new Uint8Array([1, 2, 3, 4])])).toThrow(
      /PNG, JPEG or WebP/,
    );
    expect(() => writeAnima(sampleModel(), [])).toThrow(/texture/);
  });
});

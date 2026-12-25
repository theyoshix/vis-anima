/**
 * Small models for the editing modules' unit tests.
 *
 * @module
 */
import type { ArtMesh, Model } from '@vis-anima/core';

/**
 * A square mesh made of two triangles.
 *
 * @param id - Mesh id.
 * @param x - Left edge in canvas units.
 * @param y - Top edge in canvas units.
 * @param size - Side length.
 * @returns The mesh, in canvas space with one keyform.
 */
export function squareMesh(id: string, x = 0, y = 0, size = 1): ArtMesh {
  return {
    id,
    name: id,
    part: null,
    parentDeformer: null,
    texture: 0,
    uvs: new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
    indices: new Uint16Array([0, 1, 2, 1, 3, 2]),
    blendMode: 'normal',
    masks: [],
    invertMask: false,
    culling: false,
    keyforms: {
      parameters: [],
      keys: [],
      forms: [
        {
          positions: new Float32Array([x, y, x + size, y, x, y + size, x + size, y + size]),
          opacity: 1,
          drawOrder: 500,
        },
      ],
    },
  };
}

/**
 * A model with two square meshes and a head-angle parameter.
 *
 * @returns The model.
 */
export function testModel(): Model {
  return {
    formatVersion: 1,
    canvas: { width: 400, height: 400, originX: 200, originY: 200, pixelsPerUnit: 100 },
    textures: ['t.png'],
    parameters: [
      { id: 'ParamAngleX', name: 'Angle X', min: -30, max: 30, default: 0 },
      { id: 'ParamAngleY', name: 'Angle Y', min: -30, max: 30, default: 0 },
    ],
    parts: [],
    deformers: [],
    meshes: [squareMesh('Face', -0.5, -0.5, 1), squareMesh('Body', -0.5, 0.5, 1)],
  };
}

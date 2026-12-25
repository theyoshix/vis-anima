import { createImage, encodePng } from '@vis-anima/authoring';
import { describe, expect, it } from 'vitest';
import { createStudioStore, currentModel } from '../store.js';
import { addVertex, canvasToUv, distanceToMesh, imageSize, removeVertices } from './mesh-mode.js';
import { squareMesh, testModel } from './test-fixtures.js';

describe('texture sizes', () => {
  it('reads a PNG header', () => {
    expect(imageSize(encodePng(createImage(30, 20)))).toEqual([30, 20]);
  });

  it('reads a JPEG frame header', () => {
    const jpeg = Uint8Array.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x14,
      0x00, 0x1e, 0x03, 0x00, 0x00,
    ]);
    expect(imageSize(jpeg)).toEqual([30, 20]);
  });

  it('gives up on other formats', () => {
    expect(imageSize(Uint8Array.from([1, 2, 3, 4]))).toBeNull();
  });
});

describe('canvas to art', () => {
  const mesh = squareMesh('m', 10, 10, 2);
  const posed = mesh.keyforms.forms[0]!.positions;

  it('maps a click on the posed mesh to texture coordinates', () => {
    const [u, v] = canvasToUv(mesh, posed, 11, 11.5) ?? [NaN, NaN];
    expect(u).toBeCloseTo(0.5);
    expect(v).toBeCloseTo(0.75);
  });

  it('measures how far a click is from the mesh', () => {
    expect(distanceToMesh(mesh, posed, 11, 11)).toBe(0);
    expect(distanceToMesh(mesh, posed, 13, 11)).toBeCloseTo(1);
  });
});

describe('mesh mode in the store', () => {
  /**
   * A store with the test model open and a 100 by 100 texture.
   *
   * @returns The store.
   */
  const openStore = () => {
    const store = createStudioStore();
    store.getState().open({
      model: testModel(),
      textures: [encodePng(createImage(100, 100))],
      name: 'test',
      meta: {},
      warnings: [],
    });
    return store;
  };

  it('only turns on for a mesh, and turns off when the selection moves on', () => {
    const store = openStore();
    store.getState().setMeshMode(true);
    expect(store.getState().meshMode).toBe(false);
    store.getState().select(['Face']);
    store.getState().setMeshMode(true);
    expect(store.getState().meshMode).toBe(true);
    store.getState().select(['Body']);
    expect(store.getState().meshMode).toBe(false);
  });

  it('adds and removes vertices as undo steps, dropping stale point selections', () => {
    const store = openStore();
    store.getState().select(['Face']);
    let added = -1;
    store.getState().edit('Add vertex', (m) => {
      const out = addVertex(m, 'Face', [0.5, 0.25], [100, 100]);
      added = out.index;
      return out.model;
    });
    const face = () => currentModel(store.getState())?.meshes.find((m) => m.id === 'Face');
    expect(face()?.uvs.length).toBe(10);
    store.getState().setSelectedPoints([added]);
    store.getState().undo();
    expect(face()?.uvs.length).toBe(8);
    expect(store.getState().selectedPoints).toEqual([]);
    store.getState().redo();
    store.getState().edit('Delete vertex', (m) => removeVertices(m, 'Face', [added], [100, 100]));
    expect(face()?.uvs.length).toBe(8);
  });
});

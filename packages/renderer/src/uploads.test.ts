import type { ArtMesh } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import { MeshUploads } from './uploads.js';

/**
 * A mesh with just what the cache looks at.
 *
 * @param id - Mesh id.
 * @param vertices - Vertex count.
 * @returns The mesh.
 */
function mesh(id: string, vertices = 3): ArtMesh {
  return {
    id,
    uvs: new Float32Array(vertices * 2),
    indices: new Uint16Array([0, 1, 2]),
  } as unknown as ArtMesh;
}

describe('MeshUploads', () => {
  /**
   * A cache that records uploads and releases by mesh id.
   *
   * @returns The cache and the logs.
   */
  const setup = () => {
    const uploaded: string[] = [];
    const released: string[] = [];
    const cache = new MeshUploads<string>(
      (m) => (uploaded.push(m.id), m.id),
      (b) => void released.push(b),
    );
    return { cache, uploaded, released };
  };

  it('uploads a mesh once while it is unchanged', () => {
    const { cache, uploaded } = setup();
    const a = mesh('a');
    cache.get(a);
    cache.get(a);
    expect(uploaded).toEqual(['a']);
  });

  it('uploads meshes added after the model was set, such as split halves', () => {
    const { cache, uploaded } = setup();
    expect(cache.peek('hand_L')).toBeUndefined();
    expect(cache.get(mesh('hand_L'))).toBe('hand_L');
    expect(uploaded).toEqual(['hand_L']);
  });

  it('re-uploads a mesh whose triangles or uvs were replaced under the same id', () => {
    const { cache, uploaded, released } = setup();
    const before = mesh('torso');
    cache.get(before);
    cache.get({ ...before, uvs: new Float32Array(8) });
    cache.get({ ...before, uvs: before.uvs, indices: new Uint16Array([0, 2, 1]) });
    expect(uploaded).toEqual(['torso', 'torso', 'torso']);
    expect(released).toEqual(['torso', 'torso']);
  });

  it('frees meshes the model no longer has', () => {
    const { cache, released } = setup();
    cache.get(mesh('a'));
    cache.get(mesh('b'));
    cache.prune(new Map([['b', null]]));
    expect(released).toEqual(['a']);
    expect(cache.peek('a')).toBeUndefined();
    cache.clear();
    expect(released).toEqual(['a', 'b']);
  });
});

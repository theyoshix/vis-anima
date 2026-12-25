import { describe, expect, it } from 'vitest';
import { readAnima, writeAnima } from './anima-file.js';
import { applyGlue } from './glue.js';
import type { ArtMesh, Glue, Model } from './model.js';
import { createPoseEvaluator } from './pose.js';

/**
 * A glue between meshes A and B.
 *
 * @param pairs - Flat vertex index pairs.
 * @param weights - One weight per pair.
 * @param intensity - Strength.
 * @returns The glue.
 */
function glue(pairs: number[], weights: number[], intensity = 1): Glue {
  return {
    id: 'G',
    name: 'Seam',
    meshes: ['A', 'B'],
    pairs: Uint16Array.from(pairs),
    weights: Float32Array.from(weights),
    intensity,
  };
}

describe('applyGlue', () => {
  it('pulls each pair to its meeting point, as firmly as the intensity says', () => {
    /**
     * Glues vertex 0 of A, at (0, 0), to vertex 0 of B, at (4, 2).
     *
     * @param weights - The pair's weight.
     * @param intensity - Strength.
     * @returns Both vertices afterwards: A's x and y, then B's.
     */
    const run = (weights: number[], intensity: number) => {
      const positions = new Map([
        ['A', new Float32Array([0, 0, 10, 0])],
        ['B', new Float32Array([4, 2, 99, 99])],
      ]);
      applyGlue(glue([0, 0], weights, intensity), positions);
      return [...positions.get('A')!.subarray(0, 2), ...positions.get('B')!.subarray(0, 2)];
    };
    // Halfway, fully: both at (2, 1).
    expect(run([0.5], 1)).toEqual([2, 1, 2, 1]);
    // Weight 0: the second mesh comes all the way to the first.
    expect(run([0], 1)).toEqual([0, 0, 0, 0]);
    // Half strength: each goes half way to the meeting point.
    expect(run([0.5], 0.5)).toEqual([1, 0.5, 3, 1.5]);
    // No strength: nothing moves.
    expect(run([0.5], 0)).toEqual([0, 0, 4, 2]);
  });

  it('skips pairs naming vertices a mesh does not have, and missing meshes', () => {
    const positions = new Map([
      ['A', new Float32Array([0, 0])],
      ['B', new Float32Array([4, 2])],
    ]);
    applyGlue(glue([0, 7, 0, 0], [0.5, 0.5]), positions);
    expect([...positions.get('A')!]).toEqual([2, 1]);
    expect(() =>
      applyGlue({ ...glue([0, 0], [0.5]), meshes: ['A', 'Z'] }, positions),
    ).not.toThrow();
  });
});

/**
 * A one-triangle mesh.
 *
 * @param id - Mesh id.
 * @param positions - Its three vertices.
 * @returns The mesh.
 */
function tri(id: string, positions: number[]): ArtMesh {
  return {
    id,
    name: id,
    part: null,
    parentDeformer: null,
    texture: 0,
    uvs: new Float32Array(6),
    indices: Uint16Array.from([0, 1, 2]),
    blendMode: 'normal',
    masks: [],
    invertMask: false,
    culling: false,
    keyforms: {
      parameters: [],
      keys: [],
      forms: [{ positions: Float32Array.from(positions), opacity: 1, drawOrder: 500 }],
    },
  };
}

/**
 * Two triangles whose touching corners have drifted apart, glued there.
 *
 * @returns The model.
 */
function model(): Model {
  return {
    formatVersion: 1,
    canvas: { width: 10, height: 10, originX: 0, originY: 0, pixelsPerUnit: 1 },
    textures: ['t.png'],
    parameters: [],
    parts: [],
    deformers: [],
    meshes: [tri('A', [0, 0, 1, 0, 0, 1]), tri('B', [1.2, 0, 2, 0, 2, 1])],
    glue: [glue([1, 0], [0.5])],
  };
}

describe('glue in a pose', () => {
  it('closes the seam after the meshes are posed', () => {
    const pose = createPoseEvaluator(model()).evaluate(() => 0);
    expect(pose.byId.get('A')!.positions[2]).toBeCloseTo(1.1);
    expect(pose.byId.get('B')!.positions[0]).toBeCloseTo(1.1);
    // Unglued vertices stay put.
    expect(pose.byId.get('B')!.positions[2]).toBe(2);
  });

  it('round-trips through a .anima file', () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const { model: back } = readAnima(writeAnima(model(), [png]));
    const g = back.glue?.[0];
    expect(g?.pairs).toBeInstanceOf(Uint16Array);
    expect([...(g?.pairs ?? [])]).toEqual([1, 0]);
    expect([...(g?.weights ?? [])]).toEqual([0.5]);
    expect(g?.intensity).toBe(1);
  });
});

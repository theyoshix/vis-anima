import type { ArtMesh } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import { createImage } from './image.js';
import {
  addMeshVertex,
  locatePoint,
  mapPoint,
  cutMesh,
  meshIslands,
  seamPairs,
  sliceMesh,
  meshOutlines,
  MeshEditError,
  moveMeshVertices,
  remeshArtMesh,
  removeMeshVertices,
  subMesh,
  uvsToArt,
  type ArtSize,
} from './mesh-edit.js';

const SIZE: ArtSize = [200, 200];

/**
 * The two keyforms' maps from art pixels: a scale, and a rotation with a shift.
 *
 * @param form - Which keyform.
 * @param x - Art x.
 * @param y - Art y.
 * @returns The position in that keyform.
 */
function formMap(form: number, x: number, y: number): [number, number] {
  if (form === 0) return [x * 0.01, y * 0.01];
  const a = Math.PI / 6;
  return [Math.cos(a) * x - Math.sin(a) * y + 5, Math.sin(a) * x + Math.cos(a) * y - 3];
}

/**
 * A grid mesh over art pixels 0 to 100, with two keyforms that are affine
 * maps of the art, so any correct resampling matches them exactly.
 *
 * @param cells - Cells along each side.
 * @returns The mesh.
 */
function gridMesh(cells = 2): ArtMesh {
  const art: number[] = [];
  for (let r = 0; r <= cells; r++)
    for (let c = 0; c <= cells; c++) art.push((c * 100) / cells, (r * 100) / cells);
  const indices: number[] = [];
  for (let r = 0; r < cells; r++)
    for (let c = 0; c < cells; c++) {
      const i = r * (cells + 1) + c;
      indices.push(i, i + 1, i + cells + 2, i, i + cells + 2, i + cells + 1);
    }
  const n = art.length / 2;
  const forms = [0, 1].map((f) => {
    const positions = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) positions.set(formMap(f, art[i * 2]!, art[i * 2 + 1]!), i * 2);
    return { positions, opacity: 1, drawOrder: 500 };
  });
  return {
    id: 'm',
    name: 'Grid',
    part: null,
    parentDeformer: null,
    texture: 0,
    uvs: Float32Array.from(art, (p) => p / 200),
    indices: Uint16Array.from(indices),
    blendMode: 'normal',
    masks: [],
    invertMask: false,
    culling: false,
    keyforms: { parameters: ['P'], keys: [[0, 1]], forms },
  };
}

/**
 * Checks that every vertex of every keyform sits where the affine maps put its art spot.
 *
 * @param mesh - The mesh.
 */
function expectAffine(mesh: ArtMesh): void {
  const art = uvsToArt(mesh.uvs, SIZE);
  mesh.keyforms.forms.forEach((form, f) => {
    for (let i = 0; i < art.length / 2; i++) {
      const [x, y] = formMap(f, art[i * 2]!, art[i * 2 + 1]!);
      expect(form.positions[i * 2]).toBeCloseTo(x, 3);
      expect(form.positions[i * 2 + 1]).toBeCloseTo(y, 3);
    }
  });
}

/**
 * Total area of a mesh's triangles in art pixels.
 *
 * @param mesh - The mesh.
 * @returns The area.
 */
function area(mesh: ArtMesh): number {
  const p = uvsToArt(mesh.uvs, SIZE);
  let sum = 0;
  for (let t = 0; t < mesh.indices.length; t += 3) {
    const [a, b, c] = [mesh.indices[t]! * 2, mesh.indices[t + 1]! * 2, mesh.indices[t + 2]! * 2];
    sum += Math.abs(
      (p[b]! - p[a]!) * (p[c + 1]! - p[a + 1]!) - (p[c]! - p[a]!) * (p[b + 1]! - p[a + 1]!),
    );
  }
  return sum / 2;
}

describe('locating points', () => {
  it('finds the triangle a point is in, or the nearest one', () => {
    const mesh = gridMesh();
    const art = uvsToArt(mesh.uvs, SIZE);
    expect(locatePoint(art, mesh.indices, 10, 30)?.inside).toBe(true);
    const outside = locatePoint(art, mesh.indices, -20, 30);
    expect(outside?.inside).toBe(false);
    expect(mapPoint(art, mesh.keyforms.forms[1]!.positions, mesh.indices, 40, 70)).toEqual([
      expect.closeTo(formMap(1, 40, 70)[0], 4),
      expect.closeTo(formMap(1, 40, 70)[1], 4),
    ]);
  });

  it('traces the outline of a mesh', () => {
    const loops = meshOutlines(gridMesh(3).indices);
    expect(loops).toHaveLength(1);
    // A 4 by 4 grid of vertices has 12 on its edge.
    expect(loops[0]).toHaveLength(12);
  });
});

describe('adding a vertex', () => {
  it('inside the mesh keeps every keyform shape', () => {
    const mesh = gridMesh();
    const { mesh: edited, index } = addMeshVertex(mesh, 30 / 200, 20 / 200, SIZE);
    expect(index).toBe(9);
    expect(edited.uvs.length).toBe(20);
    expect(area(edited)).toBeCloseTo(10000, 1);
    expectAffine(edited);
    // Existing vertices keep their exact positions.
    expect(edited.keyforms.forms[1]!.positions.subarray(0, 18)).toEqual(
      mesh.keyforms.forms[1]!.positions,
    );
  });

  it('outside the mesh grows the outline to reach it', () => {
    const { mesh: edited } = addMeshVertex(gridMesh(), 25 / 200, 130 / 200, SIZE);
    expect(meshOutlines(edited.indices)[0]).toContain(9);
    // The nearest outline edge (the bottom-left one, 50 wide) reaches out to the point.
    expect(area(edited)).toBeCloseTo(10000 + (50 * 30) / 2, 1);
    expectAffine(edited);
  });

  it('refuses a vertex on top of another', () => {
    expect(() => addMeshVertex(gridMesh(), 50 / 200, 50 / 200, SIZE)).toThrow(MeshEditError);
  });
});

describe('removing vertices', () => {
  it('drops an interior vertex and re-triangulates', () => {
    const edited = removeMeshVertices(gridMesh(), [4], SIZE);
    expect(edited.uvs.length).toBe(16);
    expect(area(edited)).toBeCloseTo(10000, 1);
    expectAffine(edited);
  });

  it('cuts a corner off the outline', () => {
    const edited = removeMeshVertices(gridMesh(), [0], SIZE);
    expect(area(edited)).toBeCloseTo(10000 - (50 * 50) / 2, 1);
    expectAffine(edited);
  });

  it('refuses to leave an outline with fewer than three vertices', () => {
    const mesh = gridMesh(1);
    expect(() => removeMeshVertices(mesh, [0, 1], SIZE)).toThrow(MeshEditError);
  });
});

describe('moving vertices', () => {
  it('slides a vertex over the art, so it takes that spot’s shape in every keyform', () => {
    const edited = moveMeshVertices(
      gridMesh(),
      new Map([[4, [60 / 200, 40 / 200] as const]]),
      SIZE,
    );
    const art = uvsToArt(edited.uvs, SIZE);
    expect([art[8], art[9]]).toEqual([expect.closeTo(60, 4), expect.closeTo(40, 4)]);
    expectAffine(edited);
  });

  it('can pull the outline outwards', () => {
    const edited = moveMeshVertices(
      gridMesh(),
      new Map([[1, [50 / 200, -20 / 200] as const]]),
      SIZE,
    );
    expect(area(edited)).toBeCloseTo(10000 + (100 * 20) / 2, 1);
    expectAffine(edited);
  });

  it('refuses to make the outline cross itself', () => {
    // The top-middle vertex dragged below the bottom edge.
    const move = new Map([[1, [50 / 200, 140 / 200] as const]]);
    expect(() => moveMeshVertices(gridMesh(), move, SIZE)).toThrow(MeshEditError);
  });

  it('refuses to put an interior vertex outside the mesh', () => {
    const move = new Map([[4, [150 / 200, 50 / 200] as const]]);
    expect(() => moveMeshVertices(gridMesh(), move, SIZE)).toThrow(MeshEditError);
  });
});

describe('re-meshing from the art', () => {
  it('rebuilds a denser mesh over the pixels the old one covered, keeping keyform shapes', () => {
    const page = createImage(200, 200);
    // Opaque art over pixels 10 to 90, and an atlas neighbour the mesh does not cover.
    for (let y = 0; y < 200; y++)
      for (let x = 0; x < 200; x++)
        if ((x >= 10 && x < 90 && y >= 10 && y < 90) || (x >= 120 && y >= 120))
          page.data.set([255, 255, 255, 255], (y * 200 + x) * 4);
    const mesh = gridMesh();
    const coarse = remeshArtMesh(mesh, page, { spacing: 40 });
    const fine = remeshArtMesh(mesh, page, { spacing: 10 });
    expect(fine.uvs.length).toBeGreaterThan(coarse.uvs.length);
    const art = uvsToArt(fine.uvs, SIZE);
    // Within the art plus the auto-mesh margin, never reaching the neighbour.
    for (const p of art) {
      expect(p).toBeGreaterThan(5);
      expect(p).toBeLessThan(95);
    }
    expectAffine(fine);
  });
});

describe('meshIslands and subMesh', () => {
  /**
   * Two grid meshes side by side, as one mesh: two islands.
   *
   * @returns The mesh.
   */
  const twoShapes = (): ArtMesh => {
    const a = gridMesh(1);
    const n = a.uvs.length / 2;
    return {
      ...a,
      uvs: Float32Array.from([...a.uvs, ...a.uvs.map((u, i) => (i % 2 ? u : u + 0.5))]),
      indices: Uint16Array.from([...a.indices, ...a.indices.map((i) => i + n)]),
      keyforms: {
        ...a.keyforms,
        forms: a.keyforms.forms.map((f) => ({
          ...f,
          positions: Float32Array.from([...f.positions, ...f.positions.map((p) => p + 7)]),
        })),
      },
    };
  };

  it('finds each separate shape', () => {
    expect(meshIslands(twoShapes().indices, 8)).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7],
    ]);
    expect(meshIslands(gridMesh(2).indices, 9)).toHaveLength(1);
    // A vertex in no triangle belongs to no island.
    expect(meshIslands(Uint16Array.from([0, 1, 2]), 4)).toEqual([[0, 1, 2]]);
  });

  it('cuts out one shape with its keyforms', () => {
    const mesh = twoShapes();
    const right = subMesh(mesh, [4, 5, 6, 7], 'r', 'Grid R');
    expect(right).toMatchObject({ id: 'r', name: 'Grid R' });
    expect([...right.indices]).toEqual([...gridMesh(1).indices]);
    expect([...right.uvs]).toEqual([...mesh.uvs.slice(8)]);
    right.keyforms.forms.forEach((form, f) =>
      expect([...form.positions]).toEqual([...mesh.keyforms.forms[f]!.positions.slice(8)]),
    );
    expect(() => subMesh(mesh, [0, 4], 'x', 'X')).toThrow(MeshEditError);
  });
});

describe('cutMesh and seamPairs', () => {
  it('cuts along triangle edges, copying the vertices on the cut', () => {
    const mesh = gridMesh(2);
    // The left column of cells is one piece, the rest the other.
    const { meshes, origins } = cutMesh(
      mesh,
      [0, 0, 1, 1, 0, 0, 1, 1],
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
    );
    expect(meshes.map((m) => m.id)).toEqual(['a', 'b']);
    expect(origins).toEqual([
      [0, 1, 4, 3, 7, 6],
      [1, 2, 5, 4, 8, 7],
    ]);
    for (const m of meshes) {
      expect(m.indices.length).toBe(12);
      expectAffine(m);
    }
    expect(seamPairs(origins[0]!, origins[1]!)).toEqual([1, 0, 2, 3, 4, 5]);
  });

  it('leaves out pieces with no triangles', () => {
    const { meshes } = cutMesh(
      gridMesh(1),
      [1, 1],
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
    );
    expect(meshes.map((m) => m.id)).toEqual(['b']);
  });
});

describe('sliceMesh', () => {
  /**
   * Total triangle area of a mesh's first keyform.
   *
   * @param mesh - The mesh.
   * @returns The area.
   */
  const area = (mesh: ArtMesh) => {
    const p = mesh.keyforms.forms[0]!.positions;
    let sum = 0;
    for (let t = 0; t < mesh.indices.length; t += 3) {
      const [a, b, c] = [mesh.indices[t]!, mesh.indices[t + 1]!, mesh.indices[t + 2]!];
      sum +=
        ((p[b * 2]! - p[a * 2]!) * (p[c * 2 + 1]! - p[a * 2 + 1]!) -
          (p[c * 2]! - p[a * 2]!) * (p[b * 2 + 1]! - p[a * 2 + 1]!)) /
        2;
    }
    return sum;
  };

  it('splits the triangles a line crosses, keeping every keyform', () => {
    const mesh = gridMesh(2);
    const { mesh: sliced, positions } = sliceMesh(
      mesh,
      mesh.keyforms.forms[0]!.positions,
      [0.25, 0],
      [0.25, 1],
    );
    expect(positions).toEqual(sliced.keyforms.forms[0]!.positions);
    expect(sliced.uvs.length / 2).toBeGreaterThan(9);
    expect(area(sliced)).toBeCloseTo(area(mesh), 9);
    expectAffine(sliced);
    for (let t = 0; t < sliced.indices.length; t += 3) {
      const xs = [0, 1, 2].map((k) => positions[sliced.indices[t + k]! * 2]!);
      expect(Math.min(...xs) >= 0.25 - 1e-6 || Math.max(...xs) <= 0.25 + 1e-6).toBe(true);
    }
  });

  it('leaves a mesh alone where the line runs along its edges', () => {
    const mesh = gridMesh(2);
    const { mesh: sliced } = sliceMesh(mesh, mesh.keyforms.forms[0]!.positions, [0.5, 0], [0.5, 1]);
    expect(sliced.uvs.length).toBe(mesh.uvs.length);
    expect([...sliced.indices]).toEqual([...mesh.indices]);
  });
});

/**
 * Mesh editing: adding, removing and moving the vertices of an art mesh, and
 * replacing its triangles, while every keyform keeps its shape.
 *
 * Edits happen in the art's own pixel space: texture coordinates times the
 * texture's size, where the picture never moves. A vertex that is added or
 * moved there takes, in every keyform, the position that spot of the art
 * already had: the old mesh is sampled at it (inside a triangle, by its
 * barycentric weights; outside, by extending the nearest triangle). Vertices
 * an edit does not touch keep their exact positions. Triangles are rebuilt
 * with a constrained Delaunay triangulation that keeps the mesh's outline.
 *
 * ```ts
 * const size = [1024, 1024] as const; // the texture's size in pixels
 * const { mesh: denser } = addMeshVertex(mesh, 0.42, 0.37, size);
 * const smaller = removeMeshVertices(denser, [3, 4], size);
 * ```
 *
 * @module
 */
import type { ArtMesh } from '@vis-anima/core';
import cdt2d from 'cdt2d';
import {
  autoMesh,
  loopsSelfIntersect,
  pointSegmentDistance,
  type AutoMeshOptions,
  type Loop,
} from './automesh.js';
import { createImage, type RgbaImage } from './image.js';

/** Why a mesh edit could not be made; the message is meant for the user. */
export class MeshEditError extends Error {
  /**
   * Creates the error.
   *
   * @param message - What went wrong, for the user.
   */
  constructor(message: string) {
    super(message);
    this.name = 'MeshEditError';
  }
}

/** A texture's width and height in pixels, which turn texture coordinates into art pixels. */
export type ArtSize = readonly [width: number, height: number];

/** Where a point lies relative to a triangle mesh. */
export interface MeshLocation {
  /** Index of the triangle (not of its first index). */
  triangle: number;
  /** Barycentric weights of the triangle's three corners; some are negative outside it. */
  weights: [number, number, number];
  /** True when the point is inside the triangle (edges included). */
  inside: boolean;
}

/** Corners within this barycentric distance of zero count as inside, so shared edges match. */
const INSIDE_EPSILON = 1e-6;
/** Two vertices closer than this, in art pixels, count as the same place. */
export const MIN_VERTEX_SPACING = 0.5;
/** Most vertices a mesh can have: indices are 16-bit. */
export const MAX_MESH_VERTICES = 65535;

/**
 * Barycentric weights of a point in one triangle.
 *
 * @param points - Vertex positions as x, y pairs.
 * @param indices - Triangle vertex indices.
 * @param triangle - Which triangle.
 * @param x - Point x.
 * @param y - Point y.
 * @returns The weights, or null for a degenerate (zero-area) triangle.
 */
export function barycentric(
  points: ArrayLike<number>,
  indices: ArrayLike<number>,
  triangle: number,
  x: number,
  y: number,
): [number, number, number] | null {
  const a = indices[triangle * 3]! * 2;
  const b = indices[triangle * 3 + 1]! * 2;
  const c = indices[triangle * 3 + 2]! * 2;
  const [ax, ay, bx, by, cx, cy] = [
    points[a]!,
    points[a + 1]!,
    points[b]!,
    points[b + 1]!,
    points[c]!,
    points[c + 1]!,
  ];
  const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  if (Math.abs(det) < 1e-12) return null;
  const wa = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det;
  const wb = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
  return [wa, wb, 1 - wa - wb];
}

/**
 * Finds the triangle a point is in or, outside the mesh, the nearest one.
 *
 * @param points - Vertex positions as x, y pairs.
 * @param indices - Triangle vertex indices.
 * @param x - Point x.
 * @param y - Point y.
 * @returns The triangle and weights, or null when the mesh has no usable triangle.
 */
export function locatePoint(
  points: ArrayLike<number>,
  indices: ArrayLike<number>,
  x: number,
  y: number,
): MeshLocation | null {
  let best: MeshLocation | null = null;
  let bestDistance = Infinity;
  for (let t = 0; t * 3 + 2 < indices.length; t++) {
    const weights = barycentric(points, indices, t, x, y);
    if (!weights) continue;
    if (weights.every((w) => w >= -INSIDE_EPSILON)) return { triangle: t, weights, inside: true };
    let distance = Infinity;
    for (let k = 0; k < 3; k++) {
      const a = indices[t * 3 + k]! * 2;
      const b = indices[t * 3 + ((k + 1) % 3)]! * 2;
      distance = Math.min(
        distance,
        pointSegmentDistance(x, y, points[a]!, points[a + 1]!, points[b]!, points[b + 1]!),
      );
    }
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { triangle: t, weights, inside: false };
    }
  }
  return best;
}

/**
 * Carries a point from one placement of a mesh to another: finds it among
 * the triangles of `from` and returns the same spot among those of `to`.
 * Turns a click on the posed mesh into art coordinates, for example.
 *
 * @param from - Vertex positions the point is given in.
 * @param to - The same vertices in the other placement.
 * @param indices - Triangle vertex indices, shared by both.
 * @param x - Point x in `from`.
 * @param y - Point y in `from`.
 * @returns The point in `to`, or null when the mesh has no usable triangle.
 */
export function mapPoint(
  from: ArrayLike<number>,
  to: ArrayLike<number>,
  indices: ArrayLike<number>,
  x: number,
  y: number,
): [number, number] | null {
  const hit = locatePoint(from, indices, x, y);
  return hit ? interpolate(to, indices, hit) : null;
}

/**
 * Combines a triangle's corners by barycentric weights.
 *
 * @param points - Vertex positions as x, y pairs.
 * @param indices - Triangle vertex indices.
 * @param at - The triangle and weights.
 * @returns The point.
 */
export function interpolate(
  points: ArrayLike<number>,
  indices: ArrayLike<number>,
  at: MeshLocation,
): [number, number] {
  let x = 0;
  let y = 0;
  for (let k = 0; k < 3; k++) {
    const v = indices[at.triangle * 3 + k]! * 2;
    x += at.weights[k]! * points[v]!;
    y += at.weights[k]! * points[v + 1]!;
  }
  return [x, y];
}

/**
 * Turns texture coordinates into art pixels.
 *
 * @param uvs - Texture coordinates as u, v pairs.
 * @param size - The texture's size.
 * @returns Pixel positions as x, y pairs.
 */
export function uvsToArt(uvs: ArrayLike<number>, size: ArtSize): Float32Array {
  const out = new Float32Array(uvs.length);
  for (let i = 0; i + 1 < uvs.length; i += 2) {
    out[i] = uvs[i]! * size[0];
    out[i + 1] = uvs[i + 1]! * size[1];
  }
  return out;
}

/**
 * Turns art pixels into texture coordinates.
 *
 * @param points - Pixel positions as x, y pairs.
 * @param size - The texture's size.
 * @returns Texture coordinates as u, v pairs.
 */
export function artToUvs(points: ArrayLike<number>, size: ArtSize): Float32Array {
  const out = new Float32Array(points.length);
  for (let i = 0; i + 1 < points.length; i += 2) {
    out[i] = points[i]! / size[0];
    out[i + 1] = points[i + 1]! / size[1];
  }
  return out;
}

/**
 * Finds a mesh's outlines: closed loops of the edges that belong to only
 * one triangle. Outer edges and the edges of holes both count.
 *
 * @param indices - Triangle vertex indices.
 * @returns Loops of vertex indices, each without repeating its first vertex.
 */
export function meshOutlines(indices: ArrayLike<number>): number[][] {
  const count = new Map<string, number>();
  /**
   * A key for an undirected edge.
   *
   * @param a - One end.
   * @param b - The other end.
   * @returns The key.
   */
  const key = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  for (let t = 0; t + 2 < indices.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const e = key(indices[t + k]!, indices[t + ((k + 1) % 3)]!);
      count.set(e, (count.get(e) ?? 0) + 1);
    }
  // Boundary edges keep their triangle's direction, so they chain head to tail.
  const next = new Map<number, number[]>();
  for (let t = 0; t + 2 < indices.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const a = indices[t + k]!;
      const b = indices[t + ((k + 1) % 3)]!;
      if (count.get(key(a, b)) === 1) next.set(a, [...(next.get(a) ?? []), b]);
    }
  const loops: number[][] = [];
  for (const start of [...next.keys()]) {
    while ((next.get(start)?.length ?? 0) > 0) {
      const loop = [start];
      let at = next.get(start)!.pop()!;
      while (at !== start) {
        loop.push(at);
        const out = next.get(at);
        if (!out?.length) break;
        at = out.pop()!;
      }
      if (loop.length >= 3) loops.push(loop);
    }
  }
  return loops;
}

/**
 * Triangulates points inside outlines: a constrained Delaunay triangulation
 * that keeps every outline edge and fills only the inside (holes stay empty).
 *
 * @param points - Vertex positions as x, y pairs, in art pixels.
 * @param loops - Outlines as loops of vertex indices.
 * @returns Triangle vertex indices.
 * @throws MeshEditError when two vertices share a place, an outline crosses
 *   itself or another, or a vertex lies outside every outline.
 */
export function triangulateOutlines(
  points: ArrayLike<number>,
  loops: readonly (readonly number[])[],
): Uint16Array {
  const n = points.length / 2;
  if (n > MAX_MESH_VERTICES)
    throw new MeshEditError(`A mesh can have at most ${MAX_MESH_VERTICES} vertices.`);
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) pts.push([points[i * 2]!, points[i * 2 + 1]!]);
  // Near-duplicates break the triangulation; a grid finds them quickly.
  const cells = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i]!;
    const cx = Math.floor(x / MIN_VERTEX_SPACING);
    const cy = Math.floor(y / MIN_VERTEX_SPACING);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (const j of cells.get(`${cx + dx},${cy + dy}`) ?? []) {
          const [ox, oy] = pts[j]!;
          if (Math.hypot(x - ox, y - oy) < MIN_VERTEX_SPACING)
            throw new MeshEditError('Two vertices would be in the same place.');
        }
    const k = `${cx},${cy}`;
    cells.set(k, [...(cells.get(k) ?? []), i]);
  }
  const coordinateLoops: Loop[] = loops.map((loop) => loop.flatMap((i) => pts[i]!));
  if (loopsSelfIntersect(coordinateLoops))
    throw new MeshEditError('The outline would cross itself.');
  const edges: [number, number][] = [];
  for (const loop of loops) loop.forEach((v, k) => edges.push([v, loop[(k + 1) % loop.length]!]));
  const triangles = cdt2d(pts, edges, { exterior: false });
  const used = new Uint8Array(n);
  for (const t of triangles) for (const v of t) used[v] = 1;
  if (used.includes(0)) throw new MeshEditError('A vertex would be outside the mesh.');
  const indices = new Uint16Array(triangles.length * 3);
  triangles.forEach((t, i) => indices.set(t, i * 3));
  return indices;
}

/**
 * Gives a mesh new vertices and triangles, working out every keyform's
 * positions from the old mesh: a vertex that comes from an old one keeps its
 * positions exactly; any other takes the positions its spot of the art had.
 *
 * @param mesh - The mesh before the edit.
 * @param uvs - The new texture coordinates, one pair per new vertex.
 * @param indices - The new triangles.
 * @param size - The texture's size.
 * @param sources - For each new vertex, the old vertex it is, or -1 for none. Omitted means none.
 * @returns The edited mesh.
 * @throws MeshEditError when the old mesh has no usable triangle to sample.
 */
export function resampleMesh(
  mesh: ArtMesh,
  uvs: Float32Array,
  indices: Uint16Array,
  size: ArtSize,
  sources?: ArrayLike<number>,
): ArtMesh {
  const oldArt = uvsToArt(mesh.uvs, size);
  const newArt = uvsToArt(uvs, size);
  const n = uvs.length / 2;
  const forms = mesh.keyforms.forms.map((f) => ({ ...f, positions: new Float32Array(n * 2) }));
  for (let i = 0; i < n; i++) {
    const source = sources?.[i] ?? -1;
    if (source >= 0) {
      mesh.keyforms.forms.forEach((f, k) => {
        forms[k]!.positions[i * 2] = f.positions[source * 2]!;
        forms[k]!.positions[i * 2 + 1] = f.positions[source * 2 + 1]!;
      });
      continue;
    }
    const at = locatePoint(oldArt, mesh.indices, newArt[i * 2]!, newArt[i * 2 + 1]!);
    if (!at) throw new MeshEditError(`${mesh.name} has no triangles to work from.`);
    mesh.keyforms.forms.forEach((f, k) => {
      const [x, y] = interpolate(f.positions, mesh.indices, at);
      forms[k]!.positions[i * 2] = x;
      forms[k]!.positions[i * 2 + 1] = y;
    });
  }
  return { ...mesh, uvs, indices, keyforms: { ...mesh.keyforms, forms } };
}

/** The result of adding a vertex. */
export interface AddedVertex {
  /** The edited mesh. */
  mesh: ArtMesh;
  /** The new vertex's index. */
  index: number;
}

/**
 * Adds a vertex. Inside the mesh it becomes an interior point; outside, it
 * joins the outline at the nearest edge, so the mesh grows to cover it.
 *
 * @param mesh - The mesh.
 * @param u - Texture u of the new vertex.
 * @param v - Texture v of the new vertex.
 * @param size - The texture's size.
 * @returns The edited mesh and the new vertex's index.
 * @throws MeshEditError when the vertex would sit on another or make the outline cross itself.
 */
export function addMeshVertex(mesh: ArtMesh, u: number, v: number, size: ArtSize): AddedVertex {
  const art = uvsToArt(mesh.uvs, size);
  const n = art.length / 2;
  const [x, y] = [u * size[0], v * size[1]];
  const loops = meshOutlines(mesh.indices);
  const at = locatePoint(art, mesh.indices, x, y);
  if (at && !at.inside) {
    // Outside: split the nearest outline edge at the new vertex.
    let best = { loop: -1, edge: -1, distance: Infinity };
    loops.forEach((loop, l) =>
      loop.forEach((a, k) => {
        const b = loop[(k + 1) % loop.length]!;
        const distance = pointSegmentDistance(
          x,
          y,
          art[a * 2]!,
          art[a * 2 + 1]!,
          art[b * 2]!,
          art[b * 2 + 1]!,
        );
        if (distance < best.distance) best = { loop: l, edge: k, distance };
      }),
    );
    if (best.loop >= 0) loops[best.loop]!.splice(best.edge + 1, 0, n);
  }
  const uvs = new Float32Array(n * 2 + 2);
  uvs.set(mesh.uvs);
  uvs[n * 2] = u;
  uvs[n * 2 + 1] = v;
  const indices = triangulateOutlines(uvsToArt(uvs, size), loops);
  const sources = Array.from({ length: n + 1 }, (_, i) => (i < n ? i : -1));
  return { mesh: resampleMesh(mesh, uvs, indices, size, sources), index: n };
}

/**
 * Removes vertices. A vertex on the outline is cut out of it, so the
 * outline runs straight between its neighbours; an island whose outline
 * loses every vertex goes too.
 *
 * @param mesh - The mesh.
 * @param remove - Indices of the vertices to remove.
 * @param size - The texture's size.
 * @returns The edited mesh.
 * @throws MeshEditError when an outline would keep fewer than three
 *   vertices, nothing would be left, or the outline would cross itself.
 */
export function removeMeshVertices(
  mesh: ArtMesh,
  remove: readonly number[],
  size: ArtSize,
): ArtMesh {
  const gone = new Set(remove);
  const n = mesh.uvs.length / 2;
  const loops: number[][] = [];
  const dropped = new Set<number>();
  for (const loop of meshOutlines(mesh.indices)) {
    const kept = loop.filter((i) => !gone.has(i));
    if (kept.length >= 3) loops.push(kept);
    else if (kept.length === 0) loop.forEach((i) => dropped.add(i));
    else throw new MeshEditError('An outline needs at least three vertices.');
  }
  // Interior vertices of a dropped island go with it.
  const art = uvsToArt(mesh.uvs, size);
  const islands = loops.map((loop) => loop.flatMap((i) => [art[i * 2]!, art[i * 2 + 1]!]));
  const keep: number[] = [];
  for (let i = 0; i < n; i++) {
    if (gone.has(i) || dropped.has(i)) continue;
    if (dropped.size > 0 && !insideAny(art[i * 2]!, art[i * 2 + 1]!, islands)) continue;
    keep.push(i);
  }
  if (keep.length < 3 || loops.length === 0)
    throw new MeshEditError('A mesh needs at least one triangle.');
  const remap = new Map(keep.map((old, i) => [old, i]));
  const uvs = new Float32Array(keep.length * 2);
  keep.forEach((old, i) => uvs.set([mesh.uvs[old * 2]!, mesh.uvs[old * 2 + 1]!], i * 2));
  const indices = triangulateOutlines(
    uvsToArt(uvs, size),
    loops.map((loop) => loop.map((i) => remap.get(i)!)),
  );
  return resampleMesh(mesh, uvs, indices, size, keep);
}

/**
 * Even-odd test against several loops of x, y pairs.
 *
 * @param x - Point x.
 * @param y - Point y.
 * @param loops - The loops.
 * @returns True when inside.
 */
function insideAny(x: number, y: number, loops: readonly number[][]): boolean {
  let inside = false;
  for (const loop of loops) {
    const m = loop.length / 2;
    for (let i = 0, j = m - 1; i < m; j = i++) {
      const [xi, yi, xj, yj] = [loop[i * 2]!, loop[i * 2 + 1]!, loop[j * 2]!, loop[j * 2 + 1]!];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

/**
 * Moves vertices across the art. The picture stays where it is; each moved
 * vertex takes, in every keyform, the position its new spot of the art had.
 *
 * @param mesh - The mesh.
 * @param moves - New texture coordinates by vertex index.
 * @param size - The texture's size.
 * @returns The edited mesh.
 * @throws MeshEditError when a vertex would land on another or outside the
 *   mesh, or the outline would cross itself.
 */
export function moveMeshVertices(
  mesh: ArtMesh,
  moves: ReadonlyMap<number, readonly [number, number]>,
  size: ArtSize,
): ArtMesh {
  const uvs = Float32Array.from(mesh.uvs);
  for (const [i, [u, v]] of moves) {
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  const indices = triangulateOutlines(uvsToArt(uvs, size), meshOutlines(mesh.indices));
  const sources = Array.from({ length: uvs.length / 2 }, (_, i) => (moves.has(i) ? -1 : i));
  return resampleMesh(mesh, uvs, indices, size, sources);
}

/**
 * Rebuilds a mesh from its art, as the PSD import does, with a new density.
 * Only the pixels the mesh already covers are used, so neighbours in the
 * texture atlas never leak in.
 *
 * @param mesh - The mesh.
 * @param page - The texture page the mesh samples.
 * @param options - Auto-mesh options; `spacing` sets the density.
 * @returns The rebuilt mesh.
 * @throws MeshEditError when the mesh covers no opaque pixels.
 */
export function remeshArtMesh(
  mesh: ArtMesh,
  page: RgbaImage,
  options: AutoMeshOptions = {},
): ArtMesh {
  const size: ArtSize = [page.width, page.height];
  const art = uvsToArt(mesh.uvs, size);
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i + 1 < art.length; i += 2) {
    x0 = Math.min(x0, art[i]!);
    x1 = Math.max(x1, art[i]!);
    y0 = Math.min(y0, art[i + 1]!);
    y1 = Math.max(y1, art[i + 1]!);
  }
  const left = Math.max(0, Math.floor(x0));
  const top = Math.max(0, Math.floor(y0));
  const right = Math.min(page.width, Math.ceil(x1));
  const bottom = Math.min(page.height, Math.ceil(y1));
  const image = createImage(Math.max(1, right - left), Math.max(1, bottom - top));
  // Copy only the pixels whose centres the mesh covers.
  for (let t = 0; t * 3 + 2 < mesh.indices.length; t++) {
    let [tx0, ty0, tx1, ty1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0; k < 3; k++) {
      const v = mesh.indices[t * 3 + k]! * 2;
      tx0 = Math.min(tx0, art[v]!);
      tx1 = Math.max(tx1, art[v]!);
      ty0 = Math.min(ty0, art[v + 1]!);
      ty1 = Math.max(ty1, art[v + 1]!);
    }
    for (let y = Math.max(top, Math.floor(ty0)); y < Math.min(bottom, Math.ceil(ty1)); y++)
      for (let x = Math.max(left, Math.floor(tx0)); x < Math.min(right, Math.ceil(tx1)); x++) {
        const w = barycentric(art, mesh.indices, t, x + 0.5, y + 0.5);
        if (!w || w.some((c) => c < -INSIDE_EPSILON)) continue;
        const from = (y * page.width + x) * 4;
        image.data.set(
          page.data.subarray(from, from + 4),
          ((y - top) * image.width + (x - left)) * 4,
        );
      }
  }
  const geometry = autoMesh(image, options);
  if (!geometry) throw new MeshEditError(`${mesh.name} covers no visible pixels.`);
  const points = geometry.positions.map((p, i) => p + (i % 2 === 0 ? left : top));
  return resampleMesh(mesh, artToUvs(points, size), geometry.indices, size);
}

/**
 * Groups a mesh's vertices into islands: sets of vertices joined by
 * triangles. Art with separate shapes on one layer (both hands, both eyes)
 * meshes into one island per shape.
 *
 * @param indices - Triangle vertex indices.
 * @param vertexCount - Number of vertices.
 * @returns Each island's vertices in ascending order; islands ordered by
 *   their first vertex. Vertices in no triangle are left out.
 */
export function meshIslands(indices: ArrayLike<number>, vertexCount: number): number[][] {
  const root = Array.from({ length: vertexCount }, (_, i) => i);
  /**
   * Finds a vertex's island representative, flattening the path.
   *
   * @param i - Vertex index.
   * @returns The representative.
   */
  const find = (i: number): number => {
    while (root[i] !== i) {
      root[i] = root[root[i]!]!;
      i = root[i]!;
    }
    return i;
  };
  const used = new Set<number>();
  for (let t = 0; t + 2 < indices.length; t += 3) {
    const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    used.add(a).add(b).add(c);
    root[find(b)] = find(a);
    root[find(c)] = find(a);
  }
  const islands = new Map<number, number[]>();
  for (let i = 0; i < vertexCount; i++) {
    if (!used.has(i)) continue;
    const r = find(i);
    const list = islands.get(r);
    if (list) list.push(i);
    else islands.set(r, [i]);
  }
  return [...islands.values()].sort((x, y) => x[0]! - y[0]!);
}

/**
 * A mesh made of some of another mesh's vertices and the triangles between
 * them, with every keyform kept. Used to split a mesh into pieces.
 *
 * @param mesh - The mesh.
 * @param vertices - Vertices to keep; triangles using any other are dropped.
 * @param id - The new mesh's id.
 * @param name - The new mesh's name.
 * @returns The new mesh.
 * @throws MeshEditError when no triangle is left.
 */
export function subMesh(
  mesh: ArtMesh,
  vertices: readonly number[],
  id: string,
  name: string,
): ArtMesh {
  const remap = new Map(vertices.map((old, i) => [old, i]));
  const indices: number[] = [];
  for (let t = 0; t + 2 < mesh.indices.length; t += 3) {
    const tri = [mesh.indices[t]!, mesh.indices[t + 1]!, mesh.indices[t + 2]!].map((i) =>
      remap.get(i),
    );
    if (tri.every((i) => i !== undefined)) indices.push(...(tri as number[]));
  }
  if (indices.length === 0) throw new MeshEditError('A mesh needs at least one triangle.');
  /**
   * Picks the kept vertices' x, y pairs out of a flat array.
   *
   * @param source - Pairs for every vertex of the mesh.
   * @returns Pairs for the kept vertices.
   */
  const pick = (source: Float32Array) => {
    const out = new Float32Array(vertices.length * 2);
    vertices.forEach((old, i) => out.set([source[old * 2]!, source[old * 2 + 1]!], i * 2));
    return out;
  };
  return {
    ...mesh,
    id,
    name,
    masks: [...mesh.masks],
    uvs: pick(mesh.uvs),
    indices: Uint16Array.from(indices),
    keyforms: {
      ...mesh.keyforms,
      forms: mesh.keyforms.forms.map((form) => ({ ...form, positions: pick(form.positions) })),
    },
  };
}

/** The id and name of a piece cut by {@link cutMesh}. */
export interface MeshPiece {
  /** The piece's mesh id. */
  id: string;
  /** The piece's mesh name. */
  name: string;
}

/** The result of {@link cutMesh}. */
export interface CutResult {
  /** One mesh per piece that has triangles, in piece order. */
  meshes: ArtMesh[];
  /** For each of those meshes, the original vertex behind each of its vertices. */
  origins: number[][];
}

/**
 * Cuts a mesh into pieces along triangle edges. Each triangle goes to the
 * piece its group names; a vertex on the cut is copied into every piece
 * that uses it, so the pieces can then move apart (and be glued back
 * together with {@link seamPairs}). Every keyform is kept.
 *
 * @param mesh - The mesh.
 * @param groups - The piece of each triangle (index into `pieces`).
 * @param pieces - Id and name for each piece.
 * @returns The pieces that got triangles, and where their vertices came from.
 */
export function cutMesh(
  mesh: ArtMesh,
  groups: ArrayLike<number>,
  pieces: readonly MeshPiece[],
): CutResult {
  const meshes: ArtMesh[] = [];
  const origins: number[][] = [];
  pieces.forEach((piece, g) => {
    const remap = new Map<number, number>();
    const origin: number[] = [];
    const indices: number[] = [];
    for (let t = 0; t * 3 + 2 < mesh.indices.length; t++) {
      if (groups[t] !== g) continue;
      for (let k = 0; k < 3; k++) {
        const old = mesh.indices[t * 3 + k]!;
        let i = remap.get(old);
        if (i === undefined) {
          i = origin.length;
          remap.set(old, i);
          origin.push(old);
        }
        indices.push(i);
      }
    }
    if (indices.length === 0) return;
    /**
     * Picks the piece's vertices' x, y pairs out of a flat array.
     *
     * @param source - Pairs for every vertex of the mesh.
     * @returns Pairs for the piece's vertices.
     */
    const pick = (source: Float32Array) => {
      const out = new Float32Array(origin.length * 2);
      origin.forEach((old, i) => out.set([source[old * 2]!, source[old * 2 + 1]!], i * 2));
      return out;
    };
    meshes.push({
      ...mesh,
      id: piece.id,
      name: piece.name,
      masks: [...mesh.masks],
      uvs: pick(mesh.uvs),
      indices: Uint16Array.from(indices),
      keyforms: {
        ...mesh.keyforms,
        forms: mesh.keyforms.forms.map((form) => ({ ...form, positions: pick(form.positions) })),
      },
    });
    origins.push(origin);
  });
  return { meshes, origins };
}

/**
 * The vertices two pieces of a {@link cutMesh} share along their cut, as
 * glue pairs.
 *
 * @param first - The first piece's origins.
 * @param second - The second piece's origins.
 * @returns Flat pairs: a vertex of the first piece, then its copy in the second.
 */
export function seamPairs(first: readonly number[], second: readonly number[]): number[] {
  const inSecond = new Map(second.map((old, i) => [old, i]));
  const pairs: number[] = [];
  first.forEach((old, i) => {
    const j = inSecond.get(old);
    if (j !== undefined) pairs.push(i, j);
  });
  return pairs;
}

/** The result of {@link sliceMesh}. */
export interface SliceResult {
  /** The sliced mesh. */
  mesh: ArtMesh;
  /** The positions the line was drawn over, with the new vertices added. */
  positions: Float32Array;
}

/**
 * Slices a mesh along a straight line: every triangle the line crosses is
 * split into smaller ones, with new vertices where the line meets its edges,
 * so that no triangle lies on both sides. The new vertices' texture
 * coordinates and keyform positions are interpolated along the edges, so the
 * mesh looks the same in every keyform. Afterwards the mesh can be cut
 * cleanly along the line with {@link cutMesh}.
 *
 * @param mesh - The mesh.
 * @param positions - The vertex positions the line is drawn over, such as one keyform's.
 * @param a - A point on the line.
 * @param b - Another point on the line.
 * @returns The sliced mesh, and the positions with the new vertices added.
 * @throws MeshEditError when the mesh would get too many vertices.
 */
export function sliceMesh(
  mesh: ArtMesh,
  positions: Float32Array,
  a: readonly [number, number],
  b: readonly [number, number],
): SliceResult {
  const n = mesh.uvs.length / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy) || 1;
  // Vertices this close to the line count as on it, so no sliver triangles are made.
  let extent = 0;
  for (let i = 0; i < positions.length; i++) extent = Math.max(extent, Math.abs(positions[i]!));
  const eps = 1e-6 * Math.max(1, extent);
  const side = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const f = (dx * (positions[i * 2 + 1]! - a[1]) - dy * (positions[i * 2]! - a[0])) / length;
    side[i] = Math.abs(f) < eps ? 0 : f;
  }
  // New vertices: [first, second, share of the way from first to second].
  const added: [number, number, number][] = [];
  const onEdge = new Map<string, number>();
  /**
   * The vertex where the line crosses an edge, made once per edge.
   *
   * @param i - One end.
   * @param j - The other end.
   * @returns Its index.
   */
  const cross = (i: number, j: number): number => {
    const key = i < j ? `${i},${j}` : `${j},${i}`;
    let k = onEdge.get(key);
    if (k === undefined) {
      k = n + added.length;
      added.push([i, j, side[i]! / (side[i]! - side[j]!)]);
      onEdge.set(key, k);
    }
    return k;
  };
  const indices: number[] = [];
  for (let t = 0; t + 2 < mesh.indices.length; t += 3) {
    const tri = [mesh.indices[t]!, mesh.indices[t + 1]!, mesh.indices[t + 2]!];
    const s = tri.map((i) => Math.sign(side[i]!));
    if (!(s.includes(1) && s.includes(-1))) {
      indices.push(...tri);
      continue;
    }
    // Rotate so the first vertex is the one alone: on the line, or on its own side.
    const zero = s.indexOf(0);
    const lone =
      zero >= 0 ? zero : s.findIndex((v, k) => v !== s[(k + 1) % 3] && v !== s[(k + 2) % 3]);
    const [p, q, r] = [tri[lone]!, tri[(lone + 1) % 3]!, tri[(lone + 2) % 3]!];
    if (zero >= 0) {
      const m = cross(q, r);
      indices.push(p, q, m, p, m, r);
    } else {
      const m = cross(p, q);
      const o = cross(p, r);
      indices.push(p, m, o, m, q, r, m, r, o);
    }
  }
  const count = n + added.length;
  if (count > MAX_MESH_VERTICES)
    throw new MeshEditError(`Slicing would give the mesh more than ${MAX_MESH_VERTICES} vertices.`);
  /**
   * Adds the new vertices to a flat array of x, y pairs.
   *
   * @param source - Pairs for the old vertices.
   * @returns Pairs for every vertex.
   */
  const extend = (source: Float32Array) => {
    const out = new Float32Array(count * 2);
    out.set(source.subarray(0, n * 2));
    added.forEach(([i, j, s], k) => {
      out[(n + k) * 2] = source[i * 2]! + (source[j * 2]! - source[i * 2]!) * s;
      out[(n + k) * 2 + 1] = source[i * 2 + 1]! + (source[j * 2 + 1]! - source[i * 2 + 1]!) * s;
    });
    return out;
  };
  return {
    mesh: {
      ...mesh,
      uvs: extend(mesh.uvs),
      indices: Uint16Array.from(indices),
      keyforms: {
        ...mesh.keyforms,
        forms: mesh.keyforms.forms.map((form) => ({ ...form, positions: extend(form.positions) })),
      },
    },
    positions: extend(positions),
  };
}

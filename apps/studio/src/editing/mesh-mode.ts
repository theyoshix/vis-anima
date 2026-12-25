/**
 * Mesh mode: editing an art mesh's vertices and triangles in the Studio,
 * on top of the mesh-editing functions of `@vis-anima/authoring`. Those
 * work in the art's pixel space; this module turns canvas clicks into it
 * and applies the edits to the model.
 *
 * @module
 */
import {
  addMeshVertex,
  mapPoint,
  moveMeshVertices,
  pointSegmentDistance,
  remeshArtMesh,
  removeMeshVertices,
  type ArtSize,
  type RgbaImage,
  uvsToArt,
} from '@vis-anima/authoring';
import type { ArtMesh, Id, Model } from '@vis-anima/core';
import { DEFAULT_GLUE_DISTANCE, gluesOf, remapGlue, repairGlue } from './glue.js';
import { updateMesh } from './objects.js';

/**
 * Reads an image's size from its header, without decoding it.
 *
 * @param bytes - An encoded PNG or JPEG.
 * @returns Width and height in pixels, or null for another or a broken format.
 */
export function imageSize(bytes: Uint8Array): ArtSize | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // PNG: the IHDR chunk comes first, width and height at bytes 16 and 20.
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e)
    return [view.getUint32(16), view.getUint32(20)];
  // JPEG: walk the segments to a start-of-frame marker.
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2;
    while (at + 9 < bytes.length && bytes[at] === 0xff) {
      const marker = bytes[at + 1]!;
      const length = view.getUint16(at + 2);
      const frame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
      if (frame) return [view.getUint16(at + 7), view.getUint16(at + 5)];
      at += 2 + length;
    }
  }
  return null;
}

/**
 * The size of the texture a mesh samples, which turns its texture
 * coordinates into art pixels.
 *
 * @param textures - The document's encoded textures.
 * @param mesh - The mesh.
 * @returns The size.
 * @throws Error when the texture's size cannot be read.
 */
export function artSizeOf(textures: readonly Uint8Array[], mesh: ArtMesh): ArtSize {
  const bytes = textures[mesh.texture];
  const size = bytes ? imageSize(bytes) : null;
  if (!size) throw new Error(`Cannot read the size of texture ${mesh.texture}.`);
  return size;
}

/**
 * Turns a canvas point into texture coordinates through a mesh as it is
 * posed on the canvas.
 *
 * @param mesh - The mesh.
 * @param posed - Its vertices on the canvas.
 * @param x - Canvas x.
 * @param y - Canvas y.
 * @returns Texture u and v, or null when the mesh has no usable triangle.
 */
export function canvasToUv(
  mesh: ArtMesh,
  posed: ArrayLike<number>,
  x: number,
  y: number,
): [number, number] | null {
  return mapPoint(posed, mesh.uvs, mesh.indices, x, y);
}

/**
 * How far a canvas point is from a posed mesh: 0 inside it.
 *
 * @param mesh - The mesh.
 * @param posed - Its vertices on the canvas.
 * @param x - Canvas x.
 * @param y - Canvas y.
 * @returns The distance in canvas units.
 */
export function distanceToMesh(
  mesh: ArtMesh,
  posed: ArrayLike<number>,
  x: number,
  y: number,
): number {
  let best = Infinity;
  for (let t = 0; t + 2 < mesh.indices.length; t += 3) {
    const [a, b, c] = [mesh.indices[t]! * 2, mesh.indices[t + 1]! * 2, mesh.indices[t + 2]! * 2];
    const [ax, ay, bx, by, cx, cy] = [
      posed[a]!,
      posed[a + 1]!,
      posed[b]!,
      posed[b + 1]!,
      posed[c]!,
      posed[c + 1]!,
    ];
    const d1 = (x - bx) * (ay - by) - (ax - bx) * (y - by);
    const d2 = (x - cx) * (by - cy) - (bx - cx) * (y - cy);
    const d3 = (x - ax) * (cy - ay) - (cx - ax) * (y - ay);
    const negative = d1 < 0 || d2 < 0 || d3 < 0;
    const positive = d1 > 0 || d2 > 0 || d3 > 0;
    if (!(negative && positive)) return 0;
    best = Math.min(
      best,
      pointSegmentDistance(x, y, ax, ay, bx, by),
      pointSegmentDistance(x, y, bx, by, cx, cy),
      pointSegmentDistance(x, y, cx, cy, ax, ay),
    );
  }
  return best;
}

/**
 * Finds an art mesh in a model.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @returns The mesh.
 * @throws Error when there is no such mesh.
 */
function meshOf(model: Model, id: Id): ArtMesh {
  const mesh = model.meshes.find((m) => m.id === id);
  if (!mesh) throw new Error(`No mesh ${id}.`);
  return mesh;
}

/** The result of {@link addVertex}. */
export interface AddVertexResult {
  /** The new model. */
  model: Model;
  /** The new vertex's index. */
  index: number;
}

/**
 * Adds a vertex to a mesh.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @param uv - Texture coordinates of the new vertex.
 * @param size - The texture's size.
 * @returns The new model and the vertex's index.
 */
export function addVertex(
  model: Model,
  id: Id,
  uv: readonly [number, number],
  size: ArtSize,
): AddVertexResult {
  const { mesh, index } = addMeshVertex(meshOf(model, id), uv[0], uv[1], size);
  return { model: updateMesh(model, id, () => mesh), index };
}

/**
 * Removes vertices from a mesh.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @param vertices - Vertex indices.
 * @param size - The texture's size.
 * @returns The new model.
 */
export function removeVertices(
  model: Model,
  id: Id,
  vertices: readonly number[],
  size: ArtSize,
): Model {
  const before = meshOf(model, id);
  const mesh = removeMeshVertices(before, vertices, size);
  // Glue on the removed vertices goes; the rest is renumbered.
  return remapGlue(
    updateMesh(model, id, () => mesh),
    before,
  );
}

/**
 * Moves vertices of a mesh across its art.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @param moves - New texture coordinates by vertex index.
 * @param size - The texture's size.
 * @returns The new model.
 */
export function moveVertices(
  model: Model,
  id: Id,
  moves: ReadonlyMap<number, readonly [number, number]>,
  size: ArtSize,
): Model {
  const mesh = moveMeshVertices(meshOf(model, id), moves, size);
  return updateMesh(model, id, () => mesh);
}

/**
 * Rebuilds a mesh from its art with a new density.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @param page - The decoded texture page.
 * @param spacing - Distance between interior vertices, in art pixels.
 * @returns The new model.
 */
export function remesh(model: Model, id: Id, page: RgbaImage, spacing: number): Model {
  const mesh = remeshArtMesh(meshOf(model, id), page, { spacing, maxEdgeLength: spacing });
  let out = updateMesh(model, id, () => mesh);
  // Every vertex is new, so glue on this mesh finds its pairs again.
  for (const glue of gluesOf(out, id)) {
    try {
      out = repairGlue(out, glue.id, DEFAULT_GLUE_DISTANCE);
    } catch {
      out = {
        ...out,
        glue: (out.glue ?? []).map((g) =>
          g.id === glue.id ? { ...g, pairs: new Uint16Array(), weights: new Float32Array() } : g,
        ),
      };
    }
  }
  return out;
}

/**
 * The spacing the PSD import would use for a mesh: a sixth of its art's
 * larger side, at least 8 pixels.
 *
 * @param mesh - The mesh.
 * @param size - The texture's size.
 * @returns The spacing in art pixels.
 */
export function suggestedSpacing(mesh: ArtMesh, size: ArtSize): number {
  const art = uvsToArt(mesh.uvs, size);
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i + 1 < art.length; i += 2) {
    x0 = Math.min(x0, art[i]!);
    x1 = Math.max(x1, art[i]!);
    y0 = Math.min(y0, art[i + 1]!);
    y1 = Math.max(y1, art[i + 1]!);
  }
  return Math.round(Math.max(8, Math.max(x1 - x0, y1 - y0) / 6));
}

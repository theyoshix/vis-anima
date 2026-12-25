/**
 * Auto-meshing: turns the opaque area of an image into a triangle mesh.
 *
 * The steps are:
 * 1. Threshold the alpha channel into a mask and grow it by a small margin,
 *    so the mesh covers soft, anti-aliased edges.
 * 2. Trace the mask's outline along pixel edges into closed loops (outer
 *    outlines and holes).
 * 3. Simplify each loop (Douglas-Peucker) and split long edges.
 * 4. Scatter interior points on a staggered grid, so the mesh has vertices
 *    to deform with.
 * 5. Triangulate with a constrained Delaunay triangulation that keeps the
 *    loops as edges and drops faces outside them.
 *
 * @module
 */
import cdt2d from 'cdt2d';
import type { RgbaImage } from './image.js';

/** Triangle mesh geometry in an image's pixel space. */
export interface MeshGeometry {
  /** Vertex positions as x, y pairs, in pixels from the image's top-left corner. */
  positions: Float32Array;
  /** Triangle vertex indices, three per triangle. */
  indices: Uint16Array;
}

/** Options for {@link autoMesh}. */
export interface AutoMeshOptions {
  /** Pixels with alpha above this value count as opaque. Defaults to 8. */
  alphaThreshold?: number;
  /**
   * Pixels to grow the opaque area by before tracing, so the mesh keeps a
   * little transparent border and simplification never cuts into the art.
   * Defaults to 2. Keep the atlas padding larger than this.
   */
  margin?: number;
  /**
   * Largest distance, in pixels, a simplified outline may stray from the
   * traced one. Defaults to 1.5; values below `margin` keep the art covered.
   */
  tolerance?: number;
  /**
   * Spacing of interior points in pixels. Smaller values give denser meshes
   * that bend more smoothly. Defaults to a sixth of the image's larger side,
   * at least 8.
   */
  spacing?: number;
  /** Outline edges longer than this are split. Defaults to `spacing`. */
  maxEdgeLength?: number;
  /** Holes smaller than this area (pixels squared) are filled in. Defaults to 16. */
  minHoleArea?: number;
  /** Separate islands smaller than this area (pixels squared) are dropped. Defaults to 0 (keep all). */
  minIslandArea?: number;
}

/** A closed outline as x, y pairs, without repeating the first point. */
export type Loop = number[];

/** A filled-or-not mask over a grid. */
export interface Mask {
  /** Width in cells. */
  width: number;
  /** Height in cells. */
  height: number;
  /** One byte per cell, 1 for filled. */
  cells: Uint8Array;
}

/**
 * Builds the alpha mask of an image, with `pad` empty cells around it, and
 * grows it by `margin` pixels.
 *
 * @param image - The image.
 * @param alphaThreshold - Opaque if alpha is above this.
 * @param pad - Empty border to add on each side.
 * @param margin - Radius to grow the filled area by.
 * @returns The mask; cell (x, y) is image pixel (x - pad, y - pad).
 */
export function alphaMask(
  image: RgbaImage,
  alphaThreshold: number,
  pad: number,
  margin: number,
): Mask {
  const width = image.width + pad * 2;
  const height = image.height + pad * 2;
  const cells = new Uint8Array(width * height);
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      if ((image.data[(y * image.width + x) * 4 + 3] ?? 0) > alphaThreshold) {
        cells[(y + pad) * width + x + pad] = 1;
      }
    }
  }
  const mask = { width, height, cells };
  return margin > 0 ? dilateMask(mask, margin) : mask;
}

/**
 * Grows the filled area of a mask by a disk.
 *
 * @param mask - The mask.
 * @param radius - Disk radius in cells.
 * @returns A new, grown mask.
 */
export function dilateMask(mask: Mask, radius: number): Mask {
  const { width, height, cells } = mask;
  const out = new Uint8Array(cells);
  const r = Math.ceil(radius);
  const offsets: [number, number][] = [];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++)
      if (dx * dx + dy * dy <= radius * radius + 1e-9) offsets.push([dx, dy]);
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!cells[y * width + x]) continue;
      // Only cells on the edge of the filled area can grow it.
      const edge =
        x === 0 ||
        y === 0 ||
        x === width - 1 ||
        y === height - 1 ||
        !cells[y * width + x - 1] ||
        !cells[y * width + x + 1] ||
        !cells[(y - 1) * width + x] ||
        !cells[(y + 1) * width + x];
      if (!edge) continue;
      for (const [dx, dy] of offsets) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height) out[ny * width + nx] = 1;
      }
    }
  }
  return { width, height, cells: out };
}

/**
 * Fills in diagonal "checkerboard" 2x2 patterns, where two filled cells meet
 * only at a corner. Afterwards every outline corner has a single way on, so
 * traced loops never touch each other. Modifies the mask in place.
 *
 * @param mask - The mask.
 */
export function removeDiagonalContacts(mask: Mask): void {
  const { width, height, cells } = mask;
  let changed = true;
  while (changed) {
    changed = false;
    for (let y = 0; y + 1 < height; y++) {
      for (let x = 0; x + 1 < width; x++) {
        const i = y * width + x;
        const a = cells[i];
        const b = cells[i + 1];
        const c = cells[i + width];
        const d = cells[i + width + 1];
        if (a === d && b === c && a !== b) {
          cells[i] = cells[i + 1] = cells[i + width] = cells[i + width + 1] = 1;
          changed = true;
        }
      }
    }
  }
}

/**
 * Traces the outlines of a mask's filled area along cell edges. Outer
 * outlines run clockwise on screen (positive {@link signedArea}), holes run
 * the other way. Collinear points are left out, so each point is a corner.
 * Call {@link removeDiagonalContacts} first.
 *
 * @param mask - The mask, with no diagonal contacts.
 * @returns The loops, in cell-corner coordinates.
 */
export function traceOutlines(mask: Mask): Loop[] {
  const { width, height, cells } = mask;
  /**
   * Tells whether a cell is filled; cells outside the mask are empty.
   *
   * @param x - Cell x.
   * @param y - Cell y.
   * @returns True when filled.
   */
  const filled = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < width && y < height && cells[y * width + x] === 1;
  const stride = width + 1;
  // next[v] = vertex reached by the boundary edge leaving corner v, or -1.
  const next = new Int32Array(stride * (height + 1)).fill(-1);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!filled(x, y)) continue;
      const tl = y * stride + x;
      const tr = tl + 1;
      const bl = tl + stride;
      const br = bl + 1;
      if (!filled(x, y - 1)) next[tl] = tr;
      if (!filled(x + 1, y)) next[tr] = br;
      if (!filled(x, y + 1)) next[br] = bl;
      if (!filled(x - 1, y)) next[bl] = tl;
    }
  }
  const loops: Loop[] = [];
  for (let start = 0; start < next.length; start++) {
    if (next[start] === -1) continue;
    const corners: number[] = [];
    let v = start;
    do {
      corners.push(v);
      const n = next[v]!;
      next[v] = -1;
      v = n;
    } while (v !== start && v !== -1);
    const loop: Loop = [];
    const count = corners.length;
    for (let i = 0; i < count; i++) {
      const prev = corners[(i + count - 1) % count]!;
      const cur = corners[i]!;
      const nxt = corners[(i + 1) % count]!;
      const dx1 = (cur % stride) - (prev % stride);
      const dy1 = Math.floor(cur / stride) - Math.floor(prev / stride);
      const dx2 = (nxt % stride) - (cur % stride);
      const dy2 = Math.floor(nxt / stride) - Math.floor(cur / stride);
      if (dx1 !== dx2 || dy1 !== dy2) loop.push(cur % stride, Math.floor(cur / stride));
    }
    loops.push(loop);
  }
  return loops;
}

/**
 * Computes a loop's signed area with the shoelace formula. With y pointing
 * down, loops that run clockwise on screen are positive.
 *
 * @param loop - The loop.
 * @returns The signed area.
 */
export function signedArea(loop: Loop): number {
  let sum = 0;
  const n = loop.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    sum += loop[i]! * loop[j + 1]! - loop[j]! * loop[i + 1]!;
  }
  return sum / 2;
}

/**
 * Distance from a point to a line segment.
 *
 * @param px - Point x.
 * @param py - Point y.
 * @param ax - Segment start x.
 * @param ay - Segment start y.
 * @param bx - Segment end x.
 * @param by - Segment end y.
 * @returns The distance.
 */
export function pointSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Simplifies a closed loop with the Douglas-Peucker algorithm: removes
 * points while the result stays within `tolerance` of the original.
 *
 * @param loop - The loop.
 * @param tolerance - Largest allowed deviation in pixels.
 * @returns The simplified loop (at least three points when the input had them).
 */
export function simplifyLoop(loop: Loop, tolerance: number): Loop {
  const n = loop.length / 2;
  if (n <= 3 || tolerance <= 0) return loop.slice();
  // Split the loop at point 0 and the point farthest from it.
  let far = 0;
  let farDist = -1;
  for (let i = 1; i < n; i++) {
    const d = Math.hypot(loop[i * 2]! - loop[0]!, loop[i * 2 + 1]! - loop[1]!);
    if (d > farDist) {
      farDist = d;
      far = i;
    }
  }
  const keep = new Uint8Array(n);
  keep[0] = keep[far] = 1;
  const stack: [number, number][] = [
    [0, far],
    [far, n],
  ];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const ax = loop[a * 2]!;
    const ay = loop[a * 2 + 1]!;
    const bx = loop[(b % n) * 2]!;
    const by = loop[(b % n) * 2 + 1]!;
    let worst = -1;
    let worstDist = tolerance;
    for (let i = a + 1; i < b; i++) {
      const d = pointSegmentDistance(loop[i * 2]!, loop[i * 2 + 1]!, ax, ay, bx, by);
      if (d > worstDist) {
        worstDist = d;
        worst = i;
      }
    }
    if (worst >= 0) {
      keep[worst] = 1;
      stack.push([a, worst], [worst, b]);
    }
  }
  const out: Loop = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(loop[i * 2]!, loop[i * 2 + 1]!);
  if (out.length < 6) {
    // Degenerate after simplifying; keep a triangle of the original.
    const third = Math.floor(n / 3);
    return [0, third, third * 2].flatMap((i) => [loop[i * 2]!, loop[i * 2 + 1]!]);
  }
  return out;
}

/**
 * Inserts points along edges longer than `maxLength`, spacing them evenly.
 *
 * @param loop - The loop.
 * @param maxLength - Longest allowed edge.
 * @returns The subdivided loop.
 */
export function subdivideLoop(loop: Loop, maxLength: number): Loop {
  const n = loop.length / 2;
  const out: Loop = [];
  for (let i = 0; i < n; i++) {
    const ax = loop[i * 2]!;
    const ay = loop[i * 2 + 1]!;
    const bx = loop[((i + 1) % n) * 2]!;
    const by = loop[((i + 1) % n) * 2 + 1]!;
    out.push(ax, ay);
    const pieces = Math.ceil(Math.hypot(bx - ax, by - ay) / maxLength);
    for (let k = 1; k < pieces; k++)
      out.push(ax + ((bx - ax) * k) / pieces, ay + ((by - ay) * k) / pieces);
  }
  return out;
}

/**
 * Tells whether two segments cross or touch, other than at a shared
 * endpoint of neighbouring edges.
 *
 * @param a - Segment as [x1, y1, x2, y2].
 * @param b - Segment as [x1, y1, x2, y2].
 * @returns True when they intersect.
 */
export function segmentsIntersect(a: readonly number[], b: readonly number[]): boolean {
  const [ax, ay, bx, by] = a as [number, number, number, number];
  const [cx, cy, dx, dy] = b as [number, number, number, number];
  /**
   * Which side of line p-q the point r lies on.
   *
   * @param px - P x.
   * @param py - P y.
   * @param qx - Q x.
   * @param qy - Q y.
   * @param rx - R x.
   * @param ry - R y.
   * @returns -1, 0 or 1.
   */
  const orient = (px: number, py: number, qx: number, qy: number, rx: number, ry: number): number =>
    Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  const shared =
    (ax === cx && ay === cy) ||
    (ax === dx && ay === dy) ||
    (bx === cx && by === cy) ||
    (bx === dx && by === dy);
  if (shared) return false;
  const o1 = orient(ax, ay, bx, by, cx, cy);
  const o2 = orient(ax, ay, bx, by, dx, dy);
  const o3 = orient(cx, cy, dx, dy, ax, ay);
  const o4 = orient(cx, cy, dx, dy, bx, by);
  if (o1 !== o2 && o3 !== o4) return true;
  /**
   * Tells whether collinear point r lies within the bounding box of p-q.
   *
   * @param px - P x.
   * @param py - P y.
   * @param qx - Q x.
   * @param qy - Q y.
   * @param rx - R x.
   * @param ry - R y.
   * @returns True when r is on the segment.
   */
  const onSegment = (
    px: number,
    py: number,
    qx: number,
    qy: number,
    rx: number,
    ry: number,
  ): boolean =>
    Math.min(px, qx) <= rx &&
    rx <= Math.max(px, qx) &&
    Math.min(py, qy) <= ry &&
    ry <= Math.max(py, qy);
  return (
    (o1 === 0 && onSegment(ax, ay, bx, by, cx, cy)) ||
    (o2 === 0 && onSegment(ax, ay, bx, by, dx, dy)) ||
    (o3 === 0 && onSegment(cx, cy, dx, dy, ax, ay)) ||
    (o4 === 0 && onSegment(cx, cy, dx, dy, bx, by))
  );
}

/**
 * Lists every edge of every loop as [x1, y1, x2, y2].
 *
 * @param loops - The loops.
 * @returns The edges.
 */
export function loopEdges(loops: readonly Loop[]): number[][] {
  const edges: number[][] = [];
  for (const loop of loops) {
    const n = loop.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      edges.push([loop[i * 2]!, loop[i * 2 + 1]!, loop[j * 2]!, loop[j * 2 + 1]!]);
    }
  }
  return edges;
}

/**
 * Tells whether any two edges of a set of loops cross. Uses a sweep over x
 * so typical outlines are checked quickly.
 *
 * @param loops - The loops.
 * @returns True when some edges intersect.
 */
export function loopsSelfIntersect(loops: readonly Loop[]): boolean {
  const edges = loopEdges(loops).sort((a, b) => Math.min(a[0]!, a[2]!) - Math.min(b[0]!, b[2]!));
  for (let i = 0; i < edges.length; i++) {
    const a = edges[i]!;
    const aMaxX = Math.max(a[0]!, a[2]!);
    for (let j = i + 1; j < edges.length; j++) {
      const b = edges[j]!;
      if (Math.min(b[0]!, b[2]!) > aMaxX) break;
      if (segmentsIntersect(a, b)) return true;
    }
  }
  return false;
}

/**
 * Even-odd point-in-polygon test over several loops (holes included).
 *
 * @param x - Point x.
 * @param y - Point y.
 * @param loops - The loops.
 * @returns True when the point is inside the filled area.
 */
export function pointInLoops(x: number, y: number, loops: readonly Loop[]): boolean {
  let inside = false;
  for (const loop of loops) {
    const n = loop.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = loop[i * 2]!;
      const yi = loop[i * 2 + 1]!;
      const xj = loop[j * 2]!;
      const yj = loop[j * 2 + 1]!;
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

/**
 * Traces and simplifies the outline of an image's opaque area, in image
 * pixel coordinates.
 *
 * @param image - The image.
 * @param options - Tracing options; see {@link AutoMeshOptions}.
 * @returns Outer loops (positive area) and holes (negative area). Empty when the image has no opaque pixels.
 */
export function outlineImage(image: RgbaImage, options: AutoMeshOptions = {}): Loop[] {
  const margin = options.margin ?? 2;
  const pad = Math.ceil(margin) + 1;
  const mask = alphaMask(image, options.alphaThreshold ?? 8, pad, margin);
  removeDiagonalContacts(mask);
  let loops = traceOutlines(mask).map((loop) => loop.map((v) => v - pad));
  // Drop tiny islands and fill tiny holes (only holes with nothing inside them).
  const minHole = options.minHoleArea ?? 16;
  const minIsland = options.minIslandArea ?? 0;
  loops = loops.filter((loop, i) => {
    const area = signedArea(loop);
    if (area > 0) return area >= minIsland;
    if (-area >= minHole) return true;
    return loops.some((other, j) => j !== i && pointInLoops(other[0]!, other[1]!, [loop]));
  });
  let tolerance = options.tolerance ?? 1.5;
  for (let attempt = 0; attempt < 4; attempt++) {
    const simplified = loops.map((loop) => simplifyLoop(loop, tolerance));
    if (!loopsSelfIntersect(simplified)) return simplified;
    tolerance /= 2;
  }
  return loops;
}

/**
 * Builds a triangle mesh covering the opaque area of an image.
 *
 * The mesh covers every pixel with alpha above the threshold and stays
 * within about `margin` pixels of them. Positions are in the image's pixel
 * space, so a caller can offset them into canvas space and map them into an
 * atlas with `atlasUvs` (in the atlas module).
 *
 * @param image - The image, usually one layer cropped to its content.
 * @param options - Thresholds, margin and density.
 * @returns The mesh, or `null` when the image has no opaque pixels.
 * @throws When the mesh would need more than 65535 vertices.
 */
export function autoMesh(image: RgbaImage, options: AutoMeshOptions = {}): MeshGeometry | null {
  let loops = outlineImage(image, options);
  if (loops.length === 0) return null;
  const spacing = options.spacing ?? Math.max(8, Math.max(image.width, image.height) / 6);
  loops = loops.map((loop) => subdivideLoop(loop, options.maxEdgeLength ?? spacing));
  const points: [number, number][] = [];
  const edges: [number, number][] = [];
  for (const loop of loops) {
    const first = points.length;
    const n = loop.length / 2;
    for (let i = 0; i < n; i++) {
      points.push([loop[i * 2]!, loop[i * 2 + 1]!]);
      edges.push([first + i, first + ((i + 1) % n)]);
    }
  }
  // Interior points on a staggered grid, kept away from the outline.
  const boundary = loopEdges(loops);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  const rowStep = (spacing * Math.sqrt(3)) / 2;
  const clearance = spacing * 0.5;
  for (let row = 0, y = minY + rowStep / 2; y < maxY; row++, y += rowStep) {
    for (let x = minX + (row % 2 ? spacing : spacing / 2); x < maxX; x += spacing) {
      if (!pointInLoops(x, y, loops)) continue;
      let near = false;
      for (const e of boundary) {
        if (pointSegmentDistance(x, y, e[0]!, e[1]!, e[2]!, e[3]!) < clearance) {
          near = true;
          break;
        }
      }
      if (!near) points.push([x, y]);
    }
  }
  if (points.length > 65535) {
    throw new Error(`Auto-mesh needs ${points.length} vertices; raise spacing or tolerance`);
  }
  const triangles = cdt2d(points, edges, { exterior: false });
  const positions = new Float32Array(points.length * 2);
  points.forEach(([x, y], i) => {
    positions[i * 2] = x;
    positions[i * 2 + 1] = y;
  });
  const indices = new Uint16Array(triangles.length * 3);
  triangles.forEach((t, i) => indices.set(t, i * 3));
  return compactMesh({ positions, indices });
}

/**
 * Removes vertices no triangle uses and renumbers the rest.
 *
 * @param mesh - The mesh.
 * @returns A mesh with only used vertices.
 */
export function compactMesh(mesh: MeshGeometry): MeshGeometry {
  const count = mesh.positions.length / 2;
  const remap = new Int32Array(count).fill(-1);
  let next = 0;
  for (const i of mesh.indices) if (remap[i] === -1) remap[i] = next++;
  if (next === count) return mesh;
  const positions = new Float32Array(next * 2);
  for (let i = 0; i < count; i++) {
    const j = remap[i]!;
    if (j >= 0) {
      positions[j * 2] = mesh.positions[i * 2]!;
      positions[j * 2 + 1] = mesh.positions[i * 2 + 1]!;
    }
  }
  return { positions, indices: mesh.indices.map((i) => remap[i]!) };
}

/**
 * Builds a mesh of two triangles covering a rectangle. Useful as a fallback.
 *
 * @param width - Rectangle width.
 * @param height - Rectangle height.
 * @returns The mesh, with corners at (0, 0) and (width, height).
 */
export function quadMesh(width: number, height: number): MeshGeometry {
  return {
    positions: new Float32Array([0, 0, width, 0, width, height, 0, height]),
    indices: new Uint16Array([0, 1, 2, 0, 2, 3]),
  };
}

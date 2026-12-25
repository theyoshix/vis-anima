import { describe, expect, it } from 'vitest';
import {
  autoMesh,
  loopsSelfIntersect,
  outlineImage,
  signedArea,
  type MeshGeometry,
} from './automesh.js';
import { createImage, type RgbaImage } from './image.js';

/** An image with opaque pixels wherever `inside(x + 0.5, y + 0.5)` holds. */
function shape(
  width: number,
  height: number,
  inside: (x: number, y: number) => boolean,
): RgbaImage {
  const image = createImage(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (inside(x + 0.5, y + 0.5)) image.data.set([200, 100, 50, 255], (y * width + x) * 4);
    }
  }
  return image;
}

/** Whether a point lies in some triangle of the mesh (edges included). */
function covered(mesh: MeshGeometry, px: number, py: number): boolean {
  const p = mesh.positions;
  for (let t = 0; t < mesh.indices.length; t += 3) {
    const [a, b, c] = [mesh.indices[t]!, mesh.indices[t + 1]!, mesh.indices[t + 2]!];
    const [ax, ay, bx, by, cx, cy] = [
      p[a * 2]!,
      p[a * 2 + 1]!,
      p[b * 2]!,
      p[b * 2 + 1]!,
      p[c * 2]!,
      p[c * 2 + 1]!,
    ];
    const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
    const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
    const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
    const neg = d1 < -1e-9 || d2 < -1e-9 || d3 < -1e-9;
    const pos = d1 > 1e-9 || d2 > 1e-9 || d3 > 1e-9;
    if (!(neg && pos)) return true;
  }
  return false;
}

function triangleArea(mesh: MeshGeometry, t: number): number {
  const p = mesh.positions;
  const [a, b, c] = [mesh.indices[t]!, mesh.indices[t + 1]!, mesh.indices[t + 2]!];
  return Math.abs(
    ((p[b * 2]! - p[a * 2]!) * (p[c * 2 + 1]! - p[a * 2 + 1]!) -
      (p[c * 2]! - p[a * 2]!) * (p[b * 2 + 1]! - p[a * 2 + 1]!)) /
      2,
  );
}

describe('autoMesh', () => {
  const cx = 60;
  const cy = 55;
  const r = 40;
  const circle = shape(120, 110, (x, y) => Math.hypot(x - cx, y - cy) <= r);

  it("covers a filled circle's pixels and stays close to it", () => {
    const margin = 2;
    const mesh = autoMesh(circle, { margin, tolerance: 1.5 })!;
    expect(mesh).not.toBeNull();
    for (let y = 0; y < circle.height; y++) {
      for (let x = 0; x < circle.width; x++) {
        if (circle.data[(y * circle.width + x) * 4 + 3]! > 0) {
          // Every corner of every opaque pixel is inside the mesh.
          for (const [dx, dy] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
            [0.5, 0.5],
          ] as const) {
            expect(covered(mesh, x + dx, y + dy)).toBe(true);
          }
        }
      }
    }
    for (let i = 0; i < mesh.positions.length; i += 2) {
      const d = Math.hypot(mesh.positions[i]! - cx, mesh.positions[i + 1]! - cy);
      expect(d).toBeLessThanOrEqual(r + margin + 2);
    }
    // Total area is close to the circle's.
    let area = 0;
    for (let t = 0; t < mesh.indices.length; t += 3) area += triangleArea(mesh, t);
    expect(area).toBeGreaterThan(Math.PI * r * r);
    expect(area).toBeLessThan(Math.PI * (r + margin + 1.5) ** 2);
  });

  it('adds interior vertices and makes no degenerate triangles', () => {
    const mesh = autoMesh(circle, { spacing: 12 })!;
    let interior = 0;
    for (let i = 0; i < mesh.positions.length; i += 2) {
      if (Math.hypot(mesh.positions[i]! - cx, mesh.positions[i + 1]! - cy) < r - 6) interior++;
    }
    expect(interior).toBeGreaterThan(10);
    for (let t = 0; t < mesh.indices.length; t += 3)
      expect(triangleArea(mesh, t)).toBeGreaterThan(1e-6);
    // Every vertex is used.
    expect(new Set(mesh.indices).size).toBe(mesh.positions.length / 2);
  });

  it('denser spacing gives more vertices', () => {
    const coarse = autoMesh(circle, { spacing: 30 })!;
    const fine = autoMesh(circle, { spacing: 8 })!;
    expect(fine.positions.length).toBeGreaterThan(coarse.positions.length);
  });

  it('keeps holes open', () => {
    const ring = shape(100, 100, (x, y) => {
      const d = Math.hypot(x - 50, y - 50);
      return d <= 45 && d >= 20;
    });
    const loops = outlineImage(ring);
    expect(loops.filter((l) => signedArea(l) > 0)).toHaveLength(1);
    expect(loops.filter((l) => signedArea(l) < 0)).toHaveLength(1);
    const mesh = autoMesh(ring)!;
    expect(covered(mesh, 50, 50)).toBe(false);
    expect(covered(mesh, 50, 50 - 32)).toBe(true);
  });

  it('meshes separate islands and never produces crossing outlines', () => {
    const blobs = shape(
      80,
      40,
      (x, y) => Math.hypot(x - 15, y - 20) < 10 || Math.hypot(x - 60, y - 20) < 12,
    );
    const loops = outlineImage(blobs);
    expect(loops).toHaveLength(2);
    expect(loopsSelfIntersect(loops)).toBe(false);
    const mesh = autoMesh(blobs)!;
    expect(covered(mesh, 15, 20)).toBe(true);
    expect(covered(mesh, 60, 20)).toBe(true);
    expect(covered(mesh, 38, 20)).toBe(false);
  });

  it('handles diagonal pixel contacts and single pixels', () => {
    const image = createImage(6, 6);
    for (const [x, y] of [
      [1, 1],
      [2, 2],
      [3, 3],
      [5, 0],
    ])
      image.data[(y! * 6 + x!) * 4 + 3] = 255;
    const mesh = autoMesh(image, { margin: 0, tolerance: 0 })!;
    for (const [x, y] of [
      [1, 1],
      [2, 2],
      [3, 3],
      [5, 0],
    ])
      expect(covered(mesh, x! + 0.5, y! + 0.5)).toBe(true);
  });

  it('returns null for an empty image', () => {
    expect(autoMesh(createImage(10, 10))).toBeNull();
  });
});

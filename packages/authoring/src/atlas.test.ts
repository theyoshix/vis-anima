import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { buildAtlas, packRectangles, rectsOverlap, type Size } from './atlas.js';
import { contentBounds, createImage, cropImage, encodePng, type RgbaImage } from './image.js';

/** Small deterministic random generator. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function solid(width: number, height: number, rgba: [number, number, number, number]): RgbaImage {
  const image = createImage(width, height);
  for (let i = 0; i < width * height; i++) image.data.set(rgba, i * 4);
  return image;
}

describe('packRectangles', () => {
  it('never overlaps, keeps padding, and stays on the page', () => {
    const random = rng(42);
    const sizes: Size[] = Array.from({ length: 300 }, () => ({
      width: 1 + Math.floor(random() * 120),
      height: 1 + Math.floor(random() * 120),
    }));
    const padding = 3;
    const { placements, pages } = packRectangles(sizes, { maxSize: 512, padding });
    expect(pages.length).toBeGreaterThan(1);
    placements.forEach((p, i) => {
      expect(p.width).toBe(sizes[i]!.width);
      expect(p.height).toBe(sizes[i]!.height);
      const page = pages[p.page]!;
      expect(p.x).toBeGreaterThanOrEqual(padding);
      expect(p.y).toBeGreaterThanOrEqual(padding);
      expect(p.x + p.width + padding).toBeLessThanOrEqual(page.width);
      expect(p.y + p.height + padding).toBeLessThanOrEqual(page.height);
    });
    for (let i = 0; i < placements.length; i++) {
      for (let j = i + 1; j < placements.length; j++) {
        const a = placements[i]!;
        const b = placements[j]!;
        if (a.page !== b.page) continue;
        // Grow one by the padding: they must still not overlap.
        const grown = {
          x: a.x - padding,
          y: a.y - padding,
          width: a.width + 2 * padding,
          height: a.height + 2 * padding,
        };
        expect(rectsOverlap(grown, b)).toBe(false);
      }
    }
  });

  it('uses power-of-two page sizes by default', () => {
    const { pages } = packRectangles([{ width: 100, height: 30 }], { padding: 2 });
    expect(pages[0]).toEqual({ width: 128, height: 64 });
  });

  it('rejects a rectangle larger than a page', () => {
    expect(() => packRectangles([{ width: 600, height: 10 }], { maxSize: 512 })).toThrow(
      /does not fit/,
    );
  });
});

describe('buildAtlas', () => {
  it('copies every image to its placement', () => {
    const images = [
      solid(10, 20, [255, 0, 0, 255]),
      solid(30, 5, [0, 255, 0, 255]),
      solid(7, 7, [0, 0, 255, 128]),
    ];
    const atlas = buildAtlas(images, { padding: 2 });
    images.forEach((image, i) => {
      const p = atlas.placements[i]!;
      const copy = cropImage(atlas.pages[p.page]!, p);
      expect(copy.data).toEqual(image.data);
    });
  });
});

describe('image helpers', () => {
  it('finds content bounds', () => {
    const image = createImage(20, 10);
    image.data[(3 * 20 + 5) * 4 + 3] = 255;
    image.data[(7 * 20 + 12) * 4 + 3] = 1;
    expect(contentBounds(image)).toEqual({ x: 5, y: 3, width: 8, height: 5 });
    expect(contentBounds(createImage(4, 4))).toBeNull();
  });

  it('encodes a PNG whose pixels decode back', () => {
    const image = solid(3, 2, [10, 20, 30, 40]);
    const png = encodePng(image);
    expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const view = new DataView(png.buffer, png.byteOffset);
    const idatLength = view.getUint32(33);
    expect(String.fromCharCode(...png.subarray(37, 41))).toBe('IDAT');
    const raw = inflateSync(png.subarray(41, 41 + idatLength));
    expect(raw.length).toBe(2 * (1 + 3 * 4));
    expect([...raw.subarray(1, 5)]).toEqual([10, 20, 30, 40]);
  });
});

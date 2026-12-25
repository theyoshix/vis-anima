/**
 * Texture atlases: rectangle bin packing (MaxRects, best short side fit)
 * and assembling packed images into atlas pages.
 *
 * @module
 */
import { blitImage, createImage, type Point, type Rect, type RgbaImage } from './image.js';

/** Width and height of something to pack. */
export interface Size {
  /** Width in pixels. */
  width: number;
  /** Height in pixels. */
  height: number;
}

/** Options for {@link packRectangles} and {@link buildAtlas}. */
export interface PackOptions {
  /** Largest page width and height. Defaults to 2048. */
  maxSize?: number;
  /** Empty pixels kept between rectangles and around each page's edges. Defaults to 2. */
  padding?: number;
  /** Round page sizes up to powers of two. Defaults to true. */
  powerOfTwo?: boolean;
}

/** Where one rectangle was placed. */
export interface Placement extends Rect {
  /** Index of the page it is on. */
  page: number;
}

/** Result of {@link packRectangles}. */
export interface PackResult {
  /** One placement per input size, in input order. */
  placements: Placement[];
  /** Size of each page. */
  pages: Size[];
}

/**
 * One page under construction, tracked as a list of maximal free
 * rectangles.
 */
export class MaxRectsBin {
  /** Free areas; they may overlap each other. */
  readonly free: Rect[];
  /** Rightmost used pixel (exclusive), including padding. */
  usedWidth = 0;
  /** Bottommost used pixel (exclusive), including padding. */
  usedHeight = 0;

  /**
   * Creates an empty bin.
   *
   * @param size - Bin width and height.
   * @param padding - Margin kept along the left and top edges; rectangles are inserted already grown by it on their right and bottom.
   */
  constructor(
    readonly size: number,
    readonly padding: number,
  ) {
    this.free = [{ x: padding, y: padding, width: size - padding, height: size - padding }];
  }

  /**
   * Finds the free spot that leaves the smallest leftover on its shorter
   * side, and claims it.
   *
   * @param width - Width including padding.
   * @param height - Height including padding.
   * @returns The top-left corner, or `null` when the rectangle does not fit.
   */
  insert(width: number, height: number): Point | null {
    let best: Rect | null = null;
    let bestShort = Infinity;
    let bestLong = Infinity;
    for (const f of this.free) {
      if (width > f.width || height > f.height) continue;
      const dw = f.width - width;
      const dh = f.height - height;
      const short = Math.min(dw, dh);
      const long = Math.max(dw, dh);
      if (short < bestShort || (short === bestShort && long < bestLong)) {
        best = f;
        bestShort = short;
        bestLong = long;
      }
    }
    if (!best) return null;
    const placed = { x: best.x, y: best.y, width, height };
    this.split(placed);
    this.usedWidth = Math.max(this.usedWidth, placed.x + width);
    this.usedHeight = Math.max(this.usedHeight, placed.y + height);
    return { x: placed.x, y: placed.y };
  }

  /**
   * Removes a newly used rectangle from the free list, replacing every free
   * rectangle it overlaps with the up to four pieces left around it.
   *
   * @param used - The area just placed.
   */
  split(used: Rect): void {
    const next: Rect[] = [];
    for (const f of this.free) {
      if (!rectsOverlap(f, used)) {
        next.push(f);
        continue;
      }
      if (used.x > f.x) next.push({ x: f.x, y: f.y, width: used.x - f.x, height: f.height });
      if (used.x + used.width < f.x + f.width) {
        const x = used.x + used.width;
        next.push({ x, y: f.y, width: f.x + f.width - x, height: f.height });
      }
      if (used.y > f.y) next.push({ x: f.x, y: f.y, width: f.width, height: used.y - f.y });
      if (used.y + used.height < f.y + f.height) {
        const y = used.y + used.height;
        next.push({ x: f.x, y, width: f.width, height: f.y + f.height - y });
      }
    }
    // Drop free rectangles contained in another one.
    this.free.length = 0;
    for (let i = 0; i < next.length; i++) {
      const a = next[i]!;
      let contained = false;
      for (let j = 0; j < next.length && !contained; j++) {
        if (i === j) continue;
        const b = next[j]!;
        if (rectContains(b, a) && (!rectContains(a, b) || j < i)) contained = true;
      }
      if (!contained) this.free.push(a);
    }
  }
}

/**
 * Tells whether two rectangles share any area.
 *
 * @param a - First rectangle.
 * @param b - Second rectangle.
 * @returns True when their interiors intersect.
 */
export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/**
 * Tells whether `outer` fully contains `inner`.
 *
 * @param outer - Possible container.
 * @param inner - Possibly contained rectangle.
 * @returns True when `inner` lies inside `outer`.
 */
export function rectContains(outer: Rect, inner: Rect): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
}

/**
 * Rounds up to the next power of two.
 *
 * @param n - A positive number.
 * @returns The smallest power of two not below `n`.
 */
export function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

/**
 * Packs rectangles onto as few pages as needed. Larger rectangles are placed
 * first; each page is filled with the MaxRects best-short-side-fit rule.
 * Rectangles never overlap, and at least `padding` empty pixels separate
 * them from each other and from the page edges.
 *
 * @param sizes - Rectangles to place. Zero-sized entries get a zero-sized placement at the padding corner of page 0.
 * @param options - Page size, padding and rounding.
 * @returns One placement per input, and the page sizes.
 * @throws When a rectangle cannot fit on an empty page.
 */
export function packRectangles(sizes: readonly Size[], options: PackOptions = {}): PackResult {
  const maxSize = options.maxSize ?? 2048;
  const padding = options.padding ?? 2;
  const powerOfTwo = options.powerOfTwo ?? true;
  const order = sizes
    .map((s, i) => i)
    .sort((a, b) => {
      const sa = sizes[a]!;
      const sb = sizes[b]!;
      return (
        Math.max(sb.width, sb.height) - Math.max(sa.width, sa.height) ||
        sb.width * sb.height - sa.width * sa.height ||
        a - b
      );
    });
  const bins: MaxRectsBin[] = [];
  const placements: Placement[] = sizes.map(() => ({
    page: 0,
    x: padding,
    y: padding,
    width: 0,
    height: 0,
  }));
  for (const index of order) {
    const { width, height } = sizes[index]!;
    if (width <= 0 || height <= 0) continue;
    if (width + 2 * padding > maxSize || height + 2 * padding > maxSize) {
      throw new Error(
        `A ${width}x${height} image does not fit on a ${maxSize}x${maxSize} atlas page`,
      );
    }
    let page = 0;
    let spot: Point | null = null;
    for (; page < bins.length && !spot; page++)
      spot = bins[page]!.insert(width + padding, height + padding);
    if (spot) page--;
    else {
      const bin = new MaxRectsBin(maxSize, padding);
      bins.push(bin);
      page = bins.length - 1;
      spot = bin.insert(width + padding, height + padding)!;
    }
    placements[index] = { page, x: spot.x, y: spot.y, width, height };
  }
  if (bins.length === 0) bins.push(new MaxRectsBin(maxSize, padding));
  const pages = bins.map((bin) => {
    const w = Math.max(1, bin.usedWidth);
    const h = Math.max(1, bin.usedHeight);
    return powerOfTwo
      ? {
          width: Math.min(maxSize, nextPowerOfTwo(w)),
          height: Math.min(maxSize, nextPowerOfTwo(h)),
        }
      : { width: w, height: h };
  });
  return { placements, pages };
}

/** Result of {@link buildAtlas}. */
export interface Atlas {
  /** The atlas page images. */
  pages: RgbaImage[];
  /** Where each input image went, in input order. */
  placements: Placement[];
}

/**
 * Packs images and draws them onto atlas pages.
 *
 * @param images - Images to pack.
 * @param options - Page size, padding and rounding.
 * @returns The pages and where each image went.
 */
export function buildAtlas(images: readonly RgbaImage[], options: PackOptions = {}): Atlas {
  const { placements, pages: sizes } = packRectangles(images, options);
  const pages = sizes.map((s) => createImage(s.width, s.height));
  images.forEach((image, i) => {
    const p = placements[i]!;
    blitImage(image, pages[p.page]!, p.x, p.y);
  });
  return { pages, placements };
}

/**
 * Maps positions in an image's own pixel space to texture coordinates on the
 * atlas page it was packed onto.
 *
 * @param positions - x, y pairs in the source image's pixels.
 * @param placement - Where the image sits on its page.
 * @param page - Size of that page.
 * @returns u, v pairs from 0 to 1 across the page.
 */
export function atlasUvs(positions: ArrayLike<number>, placement: Rect, page: Size): Float32Array {
  const uvs = new Float32Array(positions.length);
  for (let i = 0; i + 1 < positions.length; i += 2) {
    uvs[i] = (placement.x + positions[i]!) / page.width;
    uvs[i + 1] = (placement.y + positions[i + 1]!) / page.height;
  }
  return uvs;
}

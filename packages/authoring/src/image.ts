/**
 * Plain RGBA pixel buffers and the few operations the authoring tools need
 * on them. Nothing here touches the DOM, so it runs in workers, Node and
 * tests alike.
 *
 * @module
 */

/** An 8-bit-per-channel image, rows top to bottom, four bytes (r, g, b, a) per pixel, straight (not premultiplied) alpha. */
export interface RgbaImage {
  /** Width in pixels. */
  width: number;
  /** Height in pixels. */
  height: number;
  /** Pixel bytes, `width * height * 4` of them. */
  data: Uint8ClampedArray;
}

/** An axis-aligned rectangle in pixels. */
export interface Rect {
  /** Left edge. */
  x: number;
  /** Top edge. */
  y: number;
  /** Width. */
  width: number;
  /** Height. */
  height: number;
}

/**
 * Turns an image into encoded file bytes, such as a PNG. Supplied by the
 * caller so the library stays free of browser and Node APIs; in a browser
 * this can wrap `OffscreenCanvas.convertToBlob`, in Node an image library,
 * or use {@link encodePng}.
 */
export type ImageEncoder = (image: RgbaImage) => Uint8Array | Promise<Uint8Array>;

/**
 * Creates a fully transparent image.
 *
 * @param width - Width in pixels.
 * @param height - Height in pixels.
 * @returns The new image.
 */
export function createImage(width: number, height: number): RgbaImage {
  return { width, height, data: new Uint8ClampedArray(width * height * 4) };
}

/**
 * Finds the smallest rectangle holding every pixel whose alpha exceeds a
 * threshold.
 *
 * @param image - The image to scan.
 * @param alphaThreshold - Pixels with alpha above this value count as content.
 * @returns The bounds, or `null` when the image has no content.
 */
export function contentBounds(image: RgbaImage, alphaThreshold = 0): Rect | null {
  const { width, height, data } = image;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) > alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/**
 * Copies a rectangle out of an image. Parts of the rectangle outside the
 * image come out transparent.
 *
 * @param image - Source image.
 * @param rect - Area to copy.
 * @returns A new image of the rectangle's size.
 */
export function cropImage(image: RgbaImage, rect: Rect): RgbaImage {
  const out = createImage(rect.width, rect.height);
  blitImage(image, out, -rect.x, -rect.y);
  return out;
}

/**
 * Copies every pixel of `source` into `target` with its top-left corner at
 * (`x`, `y`), replacing what was there. Pixels falling outside `target` are
 * dropped.
 *
 * @param source - Image to copy from.
 * @param target - Image to copy into; modified in place.
 * @param x - Destination left edge in `target`.
 * @param y - Destination top edge in `target`.
 */
export function blitImage(source: RgbaImage, target: RgbaImage, x: number, y: number): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(target.width, x + source.width);
  const y1 = Math.min(target.height, y + source.height);
  if (x1 <= x0 || y1 <= y0) return;
  for (let ty = y0; ty < y1; ty++) {
    const sy = ty - y;
    const srcStart = (sy * source.width + (x0 - x)) * 4;
    const srcEnd = srcStart + (x1 - x0) * 4;
    target.data.set(source.data.subarray(srcStart, srcEnd), (ty * target.width + x0) * 4);
  }
}

/** Pixel data in any of the layouts a PSD decoder can produce. */
export interface AnyPixelData {
  /** Width in pixels. */
  width: number;
  /** Height in pixels. */
  height: number;
  /** Four channels per pixel: 8-bit (0 to 255), 16-bit (0 to 65535) or float (0 to 1). */
  data: Uint8ClampedArray | Uint8Array | Uint16Array | Float32Array;
}

/**
 * Converts 8-bit, 16-bit or floating-point RGBA data to an 8-bit
 * {@link RgbaImage}. 8-bit data is copied.
 *
 * @param pixels - Source pixels.
 * @returns The converted image.
 */
export function toRgbaImage(pixels: AnyPixelData): RgbaImage {
  const out = createImage(pixels.width, pixels.height);
  const src = pixels.data;
  if (src instanceof Uint16Array) {
    for (let i = 0; i < out.data.length; i++) out.data[i] = (src[i] ?? 0) / 257;
  } else if (src instanceof Float32Array) {
    for (let i = 0; i < out.data.length; i++) out.data[i] = Math.round((src[i] ?? 0) * 255);
  } else {
    out.data.set(src.subarray(0, out.data.length));
  }
  return out;
}

/**
 * Builds the 256-entry CRC-32 lookup table used by PNG chunks.
 *
 * @returns The table.
 */
export function makeCrcTable(): Uint32Array {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
}

/** CRC-32 lookup table, built on first use. */
let crcTable: Uint32Array | undefined;

/**
 * Computes the CRC-32 checksum PNG uses.
 *
 * @param bytes - Data to checksum.
 * @returns The checksum as an unsigned 32-bit integer.
 */
export function crc32(bytes: Uint8Array): number {
  crcTable ??= makeCrcTable();
  let c = 0xffffffff;
  for (const b of bytes) c = (crcTable[(c ^ b) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Wraps raw bytes in a zlib stream made of uncompressed ("stored") deflate
 * blocks. Valid everywhere, but not small.
 *
 * @param raw - Bytes to wrap.
 * @returns The zlib stream.
 */
export function zlibStored(raw: Uint8Array): Uint8Array {
  const blockCount = Math.max(1, Math.ceil(raw.length / 65535));
  const out = new Uint8Array(2 + raw.length + blockCount * 5 + 4);
  out[0] = 0x78;
  out[1] = 0x01;
  let o = 2;
  for (let i = 0; i < blockCount; i++) {
    const start = i * 65535;
    const len = Math.min(65535, raw.length - start);
    out[o++] = i === blockCount - 1 ? 1 : 0;
    out[o++] = len & 0xff;
    out[o++] = len >>> 8;
    out[o++] = ~len & 0xff;
    out[o++] = (~len >>> 8) & 0xff;
    out.set(raw.subarray(start, start + len), o);
    o += len;
  }
  let a = 1;
  let b = 0;
  for (const byte of raw) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  const adler = ((b << 16) | a) >>> 0;
  out[o++] = adler >>> 24;
  out[o++] = (adler >>> 16) & 0xff;
  out[o++] = (adler >>> 8) & 0xff;
  out[o] = adler & 0xff;
  return out;
}

/** Options for {@link encodePng}. */
export interface EncodePngOptions {
  /**
   * Compresses the filtered scanlines into a zlib stream. Defaults to
   * {@link zlibStored}, which does not compress; pass a real deflate (such
   * as `zlib.deflateSync` in Node or `fflate.zlibSync`) for smaller files.
   */
  zlib?: (raw: Uint8Array) => Uint8Array;
}

/**
 * Encodes an image as a PNG file without any platform API.
 *
 * @param image - The image.
 * @param options - Compression hook.
 * @returns The PNG file bytes.
 */
export function encodePng(image: RgbaImage, options: EncodePngOptions = {}): Uint8Array {
  const { width, height, data } = image;
  const rowBytes = width * 4;
  const raw = new Uint8Array((rowBytes + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (rowBytes + 1)] = 0;
    raw.set(data.subarray(y * rowBytes, (y + 1) * rowBytes), y * (rowBytes + 1) + 1);
  }
  const header = new Uint8Array(13);
  const hv = new DataView(header.buffer);
  hv.setUint32(0, width);
  hv.setUint32(4, height);
  header[8] = 8; // bit depth
  header[9] = 6; // colour type: RGBA
  const chunks = [
    pngChunk('IHDR', header),
    pngChunk('IDAT', (options.zlib ?? zlibStored)(raw)),
    pngChunk('IEND', new Uint8Array(0)),
  ];
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const out = new Uint8Array(8 + chunks.reduce((n, c) => n + c.length, 0));
  out.set(signature, 0);
  let o = 8;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

/**
 * Builds one PNG chunk: length, type, data and CRC.
 *
 * @param type - Four-letter chunk type.
 * @param body - Chunk data.
 * @returns The chunk bytes.
 */
export function pngChunk(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + body.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, body.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(body, 8);
  view.setUint32(8 + body.length, crc32(out.subarray(4, 8 + body.length)));
  return out;
}

/** A position in pixels. */
export interface Point {
  /** Horizontal position. */
  x: number;
  /** Vertical position, pointing down. */
  y: number;
}

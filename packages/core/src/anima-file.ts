/**
 * Reading and writing `.anima` files, Vis Anima's own model format.
 *
 * A `.anima` file is a ZIP archive holding:
 * - `meta.json`: format marker, version, and optional name, author and licence;
 * - `model.json`: the {@link Model}, with every typed array replaced by a
 *   reference into `data.bin`;
 * - `data.bin`: the typed arrays (vertex positions, UVs, indices), packed and 4-byte aligned;
 * - `textures/N.png` (or `.jpg`, `.webp`): texture images, in `Model.textures` order.
 *
 * Images are stored as encoded bytes, so this module needs no browser APIs.
 * See `docs/format/anima-format.md` for the full specification.
 *
 * @module
 */
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import { MODEL_FORMAT_VERSION, type Model } from './model.js';

/** The value of `meta.json`'s `format` field. */
export const ANIMA_FORMAT_MARKER = 'vis-anima';

/** Descriptive information stored in `meta.json`. */
export interface AnimaMeta {
  /** Model name. */
  name?: string;
  /** Who made it. */
  author?: string;
  /** Usage terms. */
  license?: string;
}

/** Contents of `meta.json`. */
export interface AnimaMetaFile extends AnimaMeta {
  /** Always {@link ANIMA_FORMAT_MARKER}. */
  format: string;
  /** The model format version the file was written with. */
  formatVersion: number;
}

/** A model with its texture images, as stored in a `.anima` file. */
export interface AnimaContents {
  /** The model. Its `textures` are the image paths inside the archive. */
  model: Model;
  /** Encoded image files, indexed like `model.textures`. */
  textures: Uint8Array[];
  /** Descriptive information. */
  meta: AnimaMeta;
}

/** Thrown when a file is not a readable `.anima` file. */
export class AnimaFormatError extends Error {
  /**
   * Creates the error.
   *
   * @param message - What was wrong with the file.
   */
  constructor(message: string) {
    super(message);
    this.name = 'AnimaFormatError';
  }
}

/** How a typed array is referenced from `model.json`. */
export interface BinaryRef {
  /** Element type. */
  $bin: BinaryType;
  /** Byte offset into `data.bin`. */
  offset: number;
  /** Number of elements. */
  length: number;
}

/** Typed array kinds that can be stored. */
export type BinaryType = 'f32' | 'u16' | 'i32' | 'u8';

/**
 * Writes a model and its textures to `.anima` bytes.
 *
 * @param model - The model.
 * @param textures - Encoded image files (PNG, JPEG or WebP), indexed like `model.textures`.
 * @param meta - Optional name, author and licence.
 * @returns The archive.
 * @throws AnimaFormatError when the texture count doesn't match the model or an image format is unknown.
 */
export function writeAnima(
  model: Model,
  textures: readonly Uint8Array[],
  meta: AnimaMeta = {},
): Uint8Array {
  if (textures.length !== model.textures.length) {
    throw new AnimaFormatError(
      `The model lists ${model.textures.length} texture(s) but ${textures.length} were given.`,
    );
  }
  const paths = textures.map((bytes, i) => `textures/${i}.${imageExtension(bytes)}`);
  const chunks: Uint8Array[] = [];
  let size = 0;

  const json = JSON.stringify({ ...model, textures: paths }, (_key, value: unknown) => {
    const type = binaryTypeOf(value);
    if (!type) return value;
    const array = value as Float32Array | Uint16Array | Int32Array | Uint8Array;
    const padding = (4 - (size % 4)) % 4;
    if (padding) {
      chunks.push(new Uint8Array(padding));
      size += padding;
    }
    const ref: BinaryRef = { $bin: type, offset: size, length: array.length };
    chunks.push(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
    size += array.byteLength;
    return ref;
  });

  const data = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    data.set(chunk, at);
    at += chunk.length;
  }

  const metaFile: AnimaMetaFile = {
    format: ANIMA_FORMAT_MARKER,
    formatVersion: MODEL_FORMAT_VERSION,
    ...meta,
  };
  const files: Zippable = {
    'meta.json': strToU8(JSON.stringify(metaFile, null, 2)),
    'model.json': strToU8(json),
    'data.bin': data,
  };
  // Images are already compressed, so store them as-is.
  textures.forEach((bytes, i) => {
    files[paths[i] as string] = [bytes, { level: 0 }];
  });
  return zipSync(files, { level: 6 });
}

/**
 * Reads `.anima` bytes.
 *
 * @param bytes - The archive.
 * @returns The model, its encoded textures, and descriptive information.
 * @throws AnimaFormatError when the archive is not a `.anima` file, is from a newer version, or is incomplete.
 */
export function readAnima(bytes: Uint8Array): AnimaContents {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new AnimaFormatError('Not a .anima file (not a ZIP archive).');
  }

  const metaBytes = files['meta.json'];
  const modelBytes = files['model.json'];
  if (!metaBytes || !modelBytes)
    throw new AnimaFormatError('Not a .anima file (meta.json or model.json missing).');

  const metaFile = JSON.parse(strFromU8(metaBytes)) as Partial<AnimaMetaFile>;
  if (metaFile.format !== ANIMA_FORMAT_MARKER)
    throw new AnimaFormatError('Not a .anima file (wrong format marker).');
  if (typeof metaFile.formatVersion !== 'number' || metaFile.formatVersion > MODEL_FORMAT_VERSION) {
    throw new AnimaFormatError(
      `This file uses format version ${String(metaFile.formatVersion)}, newer than this version of Vis Anima supports (${MODEL_FORMAT_VERSION}). Update Vis Anima to open it.`,
    );
  }

  const data = files['data.bin'] ?? new Uint8Array(0);
  const model = JSON.parse(strFromU8(modelBytes), (_key, value: unknown) =>
    isBinaryRef(value) ? readBinary(data, value) : value,
  ) as Model;

  const textures = model.textures.map((path) => {
    const image = files[path];
    if (!image) throw new AnimaFormatError(`Texture "${path}" is missing from the file.`);
    return image;
  });

  const meta: AnimaMeta = {};
  if (typeof metaFile.name === 'string') meta.name = metaFile.name;
  if (typeof metaFile.author === 'string') meta.author = metaFile.author;
  if (typeof metaFile.license === 'string') meta.license = metaFile.license;
  return { model, textures, meta };
}

/**
 * Names the storable typed array kind of a value.
 *
 * @param value - Any value.
 * @returns The kind, or undefined when the value is not a storable typed array.
 */
export function binaryTypeOf(value: unknown): BinaryType | undefined {
  if (value instanceof Float32Array) return 'f32';
  if (value instanceof Uint16Array) return 'u16';
  if (value instanceof Int32Array) return 'i32';
  if (value instanceof Uint8Array) return 'u8';
  return undefined;
}

/**
 * Checks whether a parsed JSON value is a reference into `data.bin`.
 *
 * @param value - A parsed value.
 * @returns True for a {@link BinaryRef}.
 */
export function isBinaryRef(value: unknown): value is BinaryRef {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as BinaryRef).$bin === 'string' &&
    typeof (value as BinaryRef).offset === 'number' &&
    typeof (value as BinaryRef).length === 'number'
  );
}

/**
 * Copies a typed array out of `data.bin`. Stored data is little-endian.
 *
 * @param data - Contents of `data.bin`.
 * @param ref - The reference.
 * @returns A new typed array.
 * @throws AnimaFormatError when the reference points outside the data.
 */
export function readBinary(
  data: Uint8Array,
  ref: BinaryRef,
): Float32Array | Uint16Array | Int32Array | Uint8Array {
  const elementSize = ref.$bin === 'u8' ? 1 : ref.$bin === 'u16' ? 2 : 4;
  const end = ref.offset + ref.length * elementSize;
  if (ref.offset < 0 || end > data.length)
    throw new AnimaFormatError('A data reference points outside data.bin.');
  // Copy so the result is aligned and independent of the archive buffer.
  const bytes = data.slice(ref.offset, end);
  switch (ref.$bin) {
    case 'f32':
      return new Float32Array(bytes.buffer);
    case 'u16':
      return new Uint16Array(bytes.buffer);
    case 'i32':
      return new Int32Array(bytes.buffer);
    case 'u8':
      return bytes;
    default:
      throw new AnimaFormatError(`Unknown data type "${String(ref.$bin)}".`);
  }
}

/**
 * Detects an image format from its first bytes.
 *
 * @param bytes - Encoded image.
 * @returns `png`, `jpg` or `webp`.
 * @throws AnimaFormatError for any other format.
 */
export function imageExtension(bytes: Uint8Array): 'png' | 'jpg' | 'webp' {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
    return 'png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpg';
  if (strFromU8(bytes.subarray(0, 4)) === 'RIFF' && strFromU8(bytes.subarray(8, 12)) === 'WEBP')
    return 'webp';
  throw new AnimaFormatError('Textures must be PNG, JPEG or WebP images.');
}

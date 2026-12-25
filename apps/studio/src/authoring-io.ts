/**
 * Building documents with the authoring library: importing a PSD as a new
 * document, and merging another model into the open one.
 *
 * Both produce a whole new document (model plus textures), because textures
 * live outside the undo history. Decoding images uses browser APIs; the rest
 * runs anywhere, which keeps it testable.
 *
 * @module
 */
import {
  encodePng,
  importPsd,
  mergeModels,
  type MergeOptions,
  type PsdImportResult,
  type RgbaImage,
} from '@vis-anima/authoring';
import type { AnimaMeta, Model } from '@vis-anima/core';
import { zlibSync } from 'fflate';
import type { LoadedModel } from './load-model.js';

/**
 * Encodes an atlas page as a compressed PNG.
 *
 * @param image - The page pixels.
 * @returns The PNG file.
 */
export function encodeAtlasPage(image: RgbaImage): Uint8Array {
  return encodePng(image, { zlib: deflatePng });
}

/**
 * Compresses PNG scanlines into a zlib stream.
 *
 * @param raw - Filtered scanlines.
 * @returns The zlib stream.
 */
export function deflatePng(raw: Uint8Array): Uint8Array {
  return zlibSync(raw, { level: 6 });
}

/**
 * Turns a PSD import result into a document.
 *
 * @param result - From `importPsd` with an encoder, so every texture has `data`.
 * @param name - Document name.
 * @returns The document.
 */
export function psdResultToDocument(result: PsdImportResult, name: string): LoadedModel {
  const textures = result.textures.map((t) => {
    if (!t.data) throw new Error(`Atlas page ${t.path} was not encoded.`);
    return t.data;
  });
  return { model: result.model, textures, warnings: result.warnings, name, meta: {} };
}

/**
 * Imports a layered PSD file as a new document: one auto-meshed art mesh per
 * layer, one part per group, packed into texture atlases.
 *
 * @param bytes - The PSD file.
 * @param name - Document name, usually the file name without extension.
 * @returns The document.
 */
export async function importPsdDocument(bytes: Uint8Array, name: string): Promise<LoadedModel> {
  const result = await importPsd(bytes, { encode: encodeAtlasPage });
  if (result.model.meshes.length === 0) throw new Error('The PSD has no pixel layers to import.');
  return psdResultToDocument(result, name);
}

/** A document with its texture pixels, ready to merge. */
export interface MergeSource {
  /** The model. */
  model: Model;
  /** Texture pixels, indexed like `model.textures`. */
  pixels: readonly RgbaImage[];
}

/** The open document after a merge. */
export interface MergedDocument {
  /** The combined model. */
  model: Model;
  /** Encoded textures, indexed like `model.textures`. */
  textures: Uint8Array[];
  /** Conflicts resolved and anything approximated. */
  warnings: string[];
}

/**
 * Merges one model into another and re-encodes the repacked textures.
 *
 * @param base - The open document; its ids, canvas and settings are kept.
 * @param added - The model to bring in.
 * @param options - Namespace, conflict rules and placement.
 * @returns The merged model and textures.
 */
export function mergeDocuments(
  base: MergeSource,
  added: MergeSource,
  options: MergeOptions,
): MergedDocument {
  const result = mergeModels(
    { model: base.model, textures: base.pixels },
    { model: added.model, textures: added.pixels },
    options,
  );
  if (!result.textures) throw new Error('Merging needs the pixels of both models.');
  return {
    model: result.model,
    textures: result.textures.map((t) => t.data ?? encodeAtlasPage(t.image)),
    warnings: result.warnings,
  };
}

/**
 * Suggests a namespace for merged ids from a document name: letters, digits
 * and underscores only, starting with a letter.
 *
 * @param name - Document or file name.
 * @returns The namespace.
 */
export function namespaceFromName(name: string): string {
  const cleaned = name
    .replace(/\.[^.]*$/, '')
    .replace(/[^A-Za-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return /^[A-Za-z]/.test(cleaned) ? cleaned : `m_${cleaned || 'merged'}`;
}

/**
 * Decodes encoded images (PNG, JPEG, WebP) to straight-alpha RGBA pixels.
 * Browser only.
 *
 * @param files - Encoded images.
 * @returns The pixels.
 */
export async function decodeImages(files: readonly Uint8Array[]): Promise<RgbaImage[]> {
  return Promise.all(
    files.map(async (bytes) => {
      const bitmap = await createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>]), {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      const { width, height } = bitmap;
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not decode a texture (no 2D canvas).');
      context.drawImage(bitmap, 0, 0);
      bitmap.close();
      return { width, height, data: context.getImageData(0, 0, width, height).data };
    }),
  );
}

/** What to merge and how, as chosen in the merge dialog. */
export interface MergeRequest {
  /** The model to add. */
  added: LoadedModel;
  /** Merge options. */
  options: MergeOptions;
}

/** The open document, as needed for a merge. */
export interface OpenDocument {
  /** The current model. */
  model: Model;
  /** Its encoded textures. */
  textures: Uint8Array[];
  /** Document name. */
  name: string;
  /** Descriptive information. */
  meta: AnimaMeta;
}

/**
 * Merges a chosen model into the open document, decoding both sets of
 * textures first. Browser only.
 *
 * @param open - The open document.
 * @param request - The model to add and the options.
 * @returns The new document to open.
 */
export async function mergeIntoDocument(
  open: OpenDocument,
  request: MergeRequest,
): Promise<LoadedModel> {
  const [basePixels, addedPixels] = await Promise.all([
    decodeImages(open.textures),
    decodeImages(request.added.textures),
  ]);
  const merged = mergeDocuments(
    { model: open.model, pixels: basePixels },
    { model: request.added.model, pixels: addedPixels },
    request.options,
  );
  return {
    model: merged.model,
    textures: merged.textures,
    warnings: [...request.added.warnings, ...merged.warnings],
    name: open.name,
    meta: open.meta,
  };
}

/** Work the authoring worker can do. */
export type AuthoringRequest =
  | {
      /** Import a PSD. */
      kind: 'psd';
      /** The PSD file. */
      bytes: Uint8Array;
      /** Document name. */
      name: string;
    }
  | {
      /** Merge a model into the open document. */
      kind: 'merge';
      /** The open document. */
      open: OpenDocument;
      /** The model to add and the options. */
      request: MergeRequest;
    };

/** The worker's answer. */
export type AuthoringResponse =
  | {
      /** It worked. */
      ok: true;
      /** The new document. */
      doc: LoadedModel;
    }
  | {
      /** It failed. */
      ok: false;
      /** Why. */
      message: string;
    };

/**
 * Does one piece of authoring work. Runs in the worker, or on the main
 * thread where workers are unavailable.
 *
 * @param request - What to do.
 * @returns The new document.
 */
export function handleAuthoringRequest(request: AuthoringRequest): Promise<LoadedModel> {
  return request.kind === 'psd'
    ? importPsdDocument(request.bytes, request.name)
    : mergeIntoDocument(request.open, request.request);
}

/**
 * Lists the texture buffers of a document, to hand them to another thread
 * without copying.
 *
 * @param doc - The document; its textures become unusable on this thread.
 * @returns Distinct buffers.
 */
export function textureBuffers(doc: Pick<LoadedModel, 'textures'>): ArrayBuffer[] {
  const buffers = new Set<ArrayBuffer>();
  for (const t of doc.textures) if (t.buffer instanceof ArrayBuffer) buffers.add(t.buffer);
  return [...buffers];
}

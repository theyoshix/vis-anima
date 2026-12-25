/**
 * Opening and saving documents: reading `.anima` files (from a file the user
 * picks or from a URL), and writing `.anima` back out.
 *
 * @module
 */
import { readAnima, writeAnima, type AnimaMeta, type Model } from '@vis-anima/core';

/** A model with everything needed to show and save it. */
export interface LoadedModel {
  /** The model. */
  model: Model;
  /** Encoded texture images (PNG, JPEG or WebP), indexed like `model.textures`. */
  textures: Uint8Array[];
  /** Import warnings to show the user. */
  warnings: string[];
  /** Display name, from the file name. */
  name: string;
  /** Descriptive information stored in `.anima` files. */
  meta: AnimaMeta;
  /** The `.anima` file it was opened from (desktop app only). */
  path?: string;
}

/**
 * Returns the last path segment.
 *
 * @param path - A path or URL with `/` or `\` separators.
 * @returns The file name.
 */
export function baseName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

/**
 * Reads a file's bytes.
 *
 * @param file - The file.
 * @returns Its contents.
 */
async function bytesOf(file: Blob): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

/**
 * Opens a `.anima` file.
 *
 * @param bytes - The file's contents.
 * @param name - Display name.
 * @returns The document.
 */
export function openAnima(bytes: Uint8Array, name: string): LoadedModel {
  const { model, textures, meta } = readAnima(bytes);
  return { model, textures, warnings: [], name: meta.name ?? name, meta };
}

/**
 * Writes a document as `.anima` bytes.
 *
 * @param doc - The model, its textures and descriptive information.
 * @returns The archive.
 */
export function saveAnima(
  doc: Pick<LoadedModel, 'model' | 'textures' | 'meta' | 'name'>,
): Uint8Array {
  return writeAnima(doc.model, doc.textures, { ...doc.meta, name: doc.meta.name ?? doc.name });
}

/**
 * Loads a document from files chosen in a file picker: the first `.anima`
 * file among them.
 *
 * @param files - The chosen files.
 * @returns The document.
 * @throws Error when there is no `.anima` file among them.
 */
export async function loadFromFiles(files: readonly File[]): Promise<LoadedModel> {
  const anima = files.find((f) => f.name.toLowerCase().endsWith('.anima'));
  if (!anima) throw new Error('Choose a .anima file.');
  return openAnima(await bytesOf(anima), anima.name.replace(/\.anima$/i, ''));
}

/**
 * Loads a `.anima` file from a URL.
 *
 * @param url - The file's URL.
 * @returns The document.
 */
export async function loadFromUrl(url: string): Promise<LoadedModel> {
  const { href, pathname } = new URL(url, location.href);
  const res = await fetch(href);
  if (!res.ok) throw new Error(`Could not load ${pathname} (${res.status}).`);
  return openAnima(await bytesOf(await res.blob()), baseName(pathname).replace(/\.anima$/i, ''));
}

/**
 * Offers bytes to the user as a file download.
 *
 * @param bytes - File contents.
 * @param fileName - Suggested file name.
 */
export function downloadBytes(bytes: Uint8Array, fileName: string): void {
  const url = URL.createObjectURL(
    new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/octet-stream' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

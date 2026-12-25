/**
 * Runs authoring work (PSD import, merging) on a background thread.
 *
 * @module
 */
import {
  handleAuthoringRequest,
  type AuthoringRequest,
  type AuthoringResponse,
} from './authoring-io.js';
import type { LoadedModel } from './load-model.js';

/**
 * Runs a request in a fresh worker, falling back to this thread where
 * workers are unavailable.
 *
 * @param request - What to do.
 * @param transfer - Buffers in the request that may be moved to the worker.
 * @returns The new document.
 */
export function runAuthoring(
  request: AuthoringRequest,
  transfer: Transferable[] = [],
): Promise<LoadedModel> {
  if (typeof Worker === 'undefined') return handleAuthoringRequest(request);
  const worker = new Worker(new URL('./authoring.worker.ts', import.meta.url), { type: 'module' });
  return new Promise<LoadedModel>((resolve, reject) => {
    worker.addEventListener('message', (event: MessageEvent<AuthoringResponse>) => {
      worker.terminate();
      if (event.data.ok) resolve(event.data.doc);
      else reject(new Error(event.data.message));
    });
    worker.addEventListener('error', (event) => {
      worker.terminate();
      reject(new Error(event.message || 'The background worker failed.'));
    });
    worker.postMessage(request, transfer);
  });
}

/**
 * Imports a PSD in the background.
 *
 * @param bytes - The PSD file; it is moved to the worker and unusable afterwards.
 * @param name - Document name.
 * @returns The document.
 */
export function importPsdInBackground(bytes: Uint8Array, name: string): Promise<LoadedModel> {
  const transfer = bytes.buffer instanceof ArrayBuffer ? [bytes.buffer] : [];
  return runAuthoring({ kind: 'psd', bytes, name }, transfer);
}

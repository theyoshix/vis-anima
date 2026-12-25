/**
 * Saving the Studio's open document.
 *
 * @module
 */
import { saveAnima } from './load-model.js';
import { currentModel, studioStore } from './store.js';

/**
 * Encodes the open document as `.anima` bytes.
 *
 * @returns The bytes, or null when nothing is open.
 */
export function encodeCurrentDocument(): Uint8Array | null {
  const state = studioStore.getState();
  const model = currentModel(state);
  if (!model || !state.doc) return null;
  return saveAnima({
    model,
    textures: state.doc.textures,
    meta: state.doc.meta,
    name: state.doc.name,
  });
}

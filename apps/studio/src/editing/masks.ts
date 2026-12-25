/**
 * Clipping masks: which meshes clip an art mesh. A masked mesh is drawn only
 * where its masks are drawn (an iris inside the white of the eye, a blush on
 * the skin) or, inverted, only outside them.
 *
 * @module
 */
import type { Id, Model } from '@vis-anima/core';
import { updateMesh } from './objects.js';

/**
 * Sets the meshes that clip a mesh.
 *
 * @param model - The model.
 * @param id - The masked mesh.
 * @param masks - Mesh ids of its masks; duplicates are dropped.
 * @returns The new model.
 * @throws Error when a mask is not a mesh of the model or is the mesh itself.
 */
export function setMasks(model: Model, id: Id, masks: readonly Id[]): Model {
  const names = new Map(model.meshes.map((m) => [m.id, m.name]));
  if (!names.has(id)) throw new Error(`No mesh ${id}.`);
  for (const mask of masks) {
    if (mask === id) throw new Error(`${names.get(id)} cannot clip itself.`);
    if (!names.has(mask)) throw new Error(`Only art meshes can be masks; ${mask} is not one.`);
  }
  return updateMesh(model, id, (m) => ({ ...m, masks: [...new Set(masks)] }));
}

/**
 * Adds masks to a mesh, keeping the ones it has.
 *
 * @param model - The model.
 * @param id - The masked mesh.
 * @param masks - Mesh ids to add.
 * @returns The new model.
 * @throws Error when a mask is not a mesh of the model or is the mesh itself.
 */
export function addMasks(model: Model, id: Id, masks: readonly Id[]): Model {
  const current = model.meshes.find((m) => m.id === id)?.masks ?? [];
  return setMasks(model, id, [...current, ...masks]);
}

/**
 * Removes one mask from a mesh.
 *
 * @param model - The model.
 * @param id - The masked mesh.
 * @param mask - The mask to remove.
 * @returns The new model.
 */
export function removeMask(model: Model, id: Id, mask: Id): Model {
  return updateMesh(model, id, (m) => ({
    ...m,
    masks: m.masks.filter((x) => x !== mask),
    // With no masks left, inverting means nothing; start plain next time.
    ...(m.masks.length === 1 && m.masks[0] === mask ? { invertMask: false } : {}),
  }));
}

/**
 * Chooses whether a mesh is drawn inside its masks or outside them.
 *
 * @param model - The model.
 * @param id - The masked mesh.
 * @param invert - True to draw only outside the masks.
 * @returns The new model.
 */
export function setInvertMask(model: Model, id: Id, invert: boolean): Model {
  return updateMesh(model, id, (m) => ({ ...m, invertMask: invert }));
}

/**
 * Lists the meshes a mesh clips.
 *
 * @param model - The model.
 * @param mask - The mask's mesh id.
 * @returns Ids of the meshes that use it as a mask.
 */
export function meshesClippedBy(model: Model, mask: Id): Id[] {
  return model.meshes.filter((m) => m.masks.includes(mask)).map((m) => m.id);
}

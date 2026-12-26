/**
 * Small pictures of the character's parts, for the parts list.
 *
 * @module
 */
import {
  createDefaultParameterValues,
  createPoseEvaluator,
  type Model,
  type PosedMesh,
} from '@vis-anima/core';
import { createRenderer, viewForRegion, type ViewRegion } from '@vis-anima/renderer';
import type { CharacterPart } from './editing/parts.js';

/** Width and height of a picture, in pixels. */
export const PICTURE_SIZE = 96;

/**
 * The square around some meshes, with a little room.
 *
 * @param meshes - Posed meshes.
 * @returns The square in model units, or null when there is nothing to show.
 */
export function squareAround(meshes: readonly Pick<PosedMesh, 'positions'>[]): ViewRegion | null {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const { positions } of meshes) {
    for (let i = 0; i + 1 < positions.length; i += 2) {
      x0 = Math.min(x0, positions[i] as number);
      x1 = Math.max(x1, positions[i] as number);
      y0 = Math.min(y0, positions[i + 1] as number);
      y1 = Math.max(y1, positions[i + 1] as number);
    }
  }
  const side = Math.max(x1 - x0, y1 - y0) * 1.06;
  if (!(side > 0) || !Number.isFinite(side)) return null;
  return { x: (x0 + x1 - side) / 2, y: (y0 + y1 - side) / 2, width: side, height: side };
}

/**
 * Draws each part on its own, in the model's rest pose.
 *
 * @param model - The model.
 * @param textures - Its decoded textures.
 * @param parts - The parts to draw.
 * @returns Image URLs by part id; parts with nothing to show are left out.
 */
export function drawPartPictures(
  model: Model,
  textures: readonly TexImageSource[],
  parts: readonly CharacterPart[],
): Map<string, string> {
  const pictures = new Map<string, string>();
  const canvas = document.createElement('canvas');
  const renderer = createRenderer(canvas);
  try {
    renderer.resize(PICTURE_SIZE, PICTURE_SIZE);
    renderer.setModel(model, textures);
    const defaults = createDefaultParameterValues(model);
    const pose = createPoseEvaluator(model).evaluate((id) => defaults.get(id) ?? 0);
    for (const part of parts) {
      const meshes = pose.meshes.filter((m) => part.ids.includes(m.mesh.id));
      const region = squareAround(meshes);
      if (!region) continue;
      // Masks are looked up by id, so they work without being drawn themselves.
      renderer.draw(
        { ...pose, meshes },
        viewForRegion(model.canvas, region, PICTURE_SIZE, PICTURE_SIZE),
      );
      // Read straight after drawing: the canvas is cleared once the frame is shown.
      pictures.set(part.id, canvas.toDataURL());
    }
  } finally {
    renderer.dispose();
  }
  return pictures;
}

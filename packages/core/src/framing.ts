/**
 * Framing: working out which part of a model to show, such as just the face
 * for a chat portrait. Regions are in model units, like posed positions.
 *
 * The head is found by behaviour rather than by name: the meshes that move
 * when the head-turn parameter changes are the head (face, hair,
 * accessories). That works for any rig that has the standard head
 * parameters, whatever its parts are called.
 *
 * @module
 */
import type { Id, Model } from './model.js';
import type { Pose, PoseEvaluator } from './pose.js';

/** A rectangle in model units; y grows downwards, like posed positions. */
export interface Region {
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
 * Named framings:
 * - `full`: the whole model;
 * - `portrait`: head and shoulders;
 * - `face`: the face, tightly.
 */
export type Framing = 'full' | 'portrait' | 'face';

/** Parameters tried, in order, to find the head. */
export const HEAD_PARAMETERS = ['ParamAngleX', 'ParamAngleZ', 'ParamAngleY'] as const;

/**
 * Finds the bounding box of the visible meshes in a pose.
 *
 * @param pose - The pose.
 * @param include - Only meshes this accepts; all when omitted.
 * @returns The box, or null when nothing visible is included.
 */
export function poseBounds(pose: Pose, include?: (id: Id) => boolean): Region | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const posed of pose.meshes) {
    if (posed.opacity <= 0.01 || (include && !include(posed.mesh.id))) continue;
    const p = posed.positions;
    for (let i = 0; i + 1 < p.length; i += 2) {
      const x = p[i] as number;
      const y = p[i + 1] as number;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (!Number.isFinite(minX)) return null;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/**
 * Finds the meshes that make up the head: those that move when a head
 * parameter goes from its default to its maximum.
 *
 * @param model - The model.
 * @param evaluator - A pose evaluator for it.
 * @returns Head mesh ids; empty when the model has no head parameter that moves anything.
 */
export function findHeadMeshes(model: Model, evaluator: PoseEvaluator): Set<Id> {
  const defaults = new Map(model.parameters.map((p) => [p.id, p.default]));
  /**
   * Reads parameter defaults.
   *
   * @param id - Parameter id.
   * @returns Its default.
   */
  const rest = (id: Id) => defaults.get(id) ?? 0;
  const base = evaluator.evaluate(rest);
  const restPositions = new Map(
    [...base.byId].map(([id, posed]) => [id, Float32Array.from(posed.positions)]),
  );
  const bounds = poseBounds(base);
  const epsilon = bounds ? Math.max(bounds.width, bounds.height) * 0.002 : 1e-6;

  for (const paramId of HEAD_PARAMETERS) {
    const def = model.parameters.find((p) => p.id === paramId);
    if (!def || def.max === def.default) continue;
    const turned = evaluator.evaluate((id) => (id === paramId ? def.max : rest(id)));
    const head = new Set<Id>();
    for (const [id, posed] of turned.byId) {
      const before = restPositions.get(id);
      if (!before) continue;
      for (let i = 0; i < before.length; i++) {
        if (Math.abs((posed.positions[i] as number) - (before[i] as number)) > epsilon) {
          head.add(id);
          break;
        }
      }
    }
    if (head.size > 0) return head;
  }
  return new Set();
}

/**
 * Works out the region for a framing.
 *
 * @param framing - Which framing.
 * @param pose - The pose being framed.
 * @param head - Head mesh ids from {@link findHeadMeshes}.
 * @returns The region; for a model without a recognisable head, `portrait`
 *   and `face` use the top of the model.
 */
export function framingRegion(framing: Framing, pose: Pose, head: ReadonlySet<Id>): Region {
  const all = poseBounds(pose) ?? { x: 0, y: 0, width: 1, height: 1 };
  if (framing === 'full') return pad(all, 0.04);
  const headBox = head.size > 0 ? poseBounds(pose, (id) => head.has(id)) : null;
  // Without a head, guess: the top fifth of the model, as wide as it is tall.
  const h =
    headBox ??
    centredBox(all.x + all.width / 2, all.y + all.height * 0.1, all.height * 0.2, all.height * 0.2);
  if (framing === 'face')
    return centredBox(h.x + h.width / 2, h.y + h.height * 0.5, h.width * 0.85, h.height * 0.85);
  // Portrait: from just above the head down to the shoulders.
  const height = h.height * 1.6;
  return centredBox(
    h.x + h.width / 2,
    h.y - h.height * 0.05 + height / 2,
    Math.max(h.width * 1.25, height * 0.8),
    height,
  );
}

/**
 * Makes a box around a centre.
 *
 * @param cx - Centre x.
 * @param cy - Centre y.
 * @param width - Width.
 * @param height - Height.
 * @returns The box.
 */
export function centredBox(cx: number, cy: number, width: number, height: number): Region {
  return { x: cx - width / 2, y: cy - height / 2, width, height };
}

/**
 * Grows a box on every side.
 *
 * @param region - The box.
 * @param fraction - Margin as a fraction of the larger side.
 * @returns The bigger box.
 */
export function pad(region: Region, fraction: number): Region {
  const m = Math.max(region.width, region.height) * fraction;
  return {
    x: region.x - m,
    y: region.y - m,
    width: region.width + 2 * m,
    height: region.height + 2 * m,
  };
}

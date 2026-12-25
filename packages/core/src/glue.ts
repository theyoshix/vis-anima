/**
 * Glue at runtime: pulls glued vertex pairs of two posed meshes together.
 * Runs after every mesh is posed on the canvas, so it closes seams that
 * deformers opened, whatever moved the two meshes.
 *
 * @module
 */
import type { Glue, Id } from './model.js';

/**
 * Pulls one glue's vertex pairs together, in place.
 *
 * Each pair meets at the point its weight picks between the two vertices;
 * both move toward it by the glue's intensity. Pairs that name a vertex a
 * mesh does not have are skipped.
 *
 * @param glue - The glue.
 * @param positions - Posed canvas positions by mesh id; changed in place.
 */
export function applyGlue(glue: Glue, positions: ReadonlyMap<Id, Float32Array>): void {
  const a = positions.get(glue.meshes[0]);
  const b = positions.get(glue.meshes[1]);
  const strength = Math.min(1, Math.max(0, glue.intensity));
  if (!a || !b || strength === 0) return;
  for (let k = 0; k * 2 + 1 < glue.pairs.length; k++) {
    const i = glue.pairs[k * 2]! * 2;
    const j = glue.pairs[k * 2 + 1]! * 2;
    if (i + 1 >= a.length || j + 1 >= b.length) continue;
    const w = glue.weights[k] ?? 0.5;
    const [ax, ay, bx, by] = [a[i]!, a[i + 1]!, b[j]!, b[j + 1]!];
    const mx = ax + (bx - ax) * w;
    const my = ay + (by - ay) * w;
    a[i] = ax + (mx - ax) * strength;
    a[i + 1] = ay + (my - ay) * strength;
    b[j] = bx + (mx - bx) * strength;
    b[j + 1] = by + (my - by) * strength;
  }
}

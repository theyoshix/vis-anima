/**
 * Keyform interpolation: turning the current parameter values into a blend of
 * the authored keyforms.
 *
 * @module
 */
import type { Id, KeyformGrid } from './model.js';

/** One keyform and how much it contributes to the blended result. */
export interface KeyformWeight {
  /** Index into {@link KeyformGrid.forms}. */
  index: number;
  /** Contribution from 0 to 1. All weights for one lookup sum to 1. */
  weight: number;
}

/**
 * Finds which keyforms to blend, and by how much, for the given parameter values.
 *
 * Uses multilinear interpolation: along each bound parameter the value is
 * placed between its two nearest keys, and the corners of the resulting cell
 * are weighted. Values beyond the first or last key are held at that key.
 *
 * @param grid - The keyform grid to sample.
 * @param valueOf - Returns the current value of a parameter by id.
 * @returns The keyforms with a non-zero weight. Weights sum to 1.
 */
export function computeKeyformWeights(
  grid: Pick<KeyformGrid<unknown>, 'parameters' | 'keys'>,
  valueOf: (id: Id) => number,
): KeyformWeight[] {
  let result: KeyformWeight[] = [{ index: 0, weight: 1 }];
  let stride = 1;

  grid.parameters.forEach((id, dim) => {
    const keys = grid.keys[dim] ?? [];
    const { lower, t } = locateBetweenKeys(keys, valueOf(id));
    const next: KeyformWeight[] = [];
    for (const entry of result) {
      if (1 - t > 0)
        next.push({ index: entry.index + lower * stride, weight: entry.weight * (1 - t) });
      if (t > 0) next.push({ index: entry.index + (lower + 1) * stride, weight: entry.weight * t });
    }
    result = next;
    stride *= Math.max(1, keys.length);
  });

  return result;
}

/** Where a value falls along a list of keys. */
export interface KeyPosition {
  /** Index of the key at or below the value. */
  lower: number;
  /** Fraction of the way from `lower` to the next key, 0 to 1 (0 when there is no next key). */
  t: number;
}

/**
 * Places a value between two neighbouring keys.
 *
 * @param keys - Sorted key values.
 * @param value - The value to place.
 * @returns The key index at or below the value and the fraction towards the next key.
 */
export function locateBetweenKeys(keys: readonly number[], value: number): KeyPosition {
  const last = keys.length - 1;
  if (last <= 0) return { lower: 0, t: 0 };
  const first = keys[0] as number;
  const final = keys[last] as number;
  if (value <= first) return { lower: 0, t: 0 };
  if (value >= final) return { lower: last, t: 0 };

  for (let i = 0; i < last; i++) {
    const a = keys[i] as number;
    const b = keys[i + 1] as number;
    if (value <= b) return { lower: i, t: b === a ? 0 : (value - a) / (b - a) };
  }
  return { lower: last, t: 0 };
}

/**
 * Blends same-length number arrays (such as vertex positions) by weight.
 *
 * @param forms - The arrays to blend, indexed like {@link KeyformGrid.forms}.
 * @param weights - Output of {@link computeKeyformWeights}.
 * @param out - Optional array to write into; allocated when omitted.
 * @returns The blended array.
 */
export function blendFloatArrays(
  forms: readonly Float32Array[],
  weights: readonly KeyformWeight[],
  out?: Float32Array,
): Float32Array {
  const length = forms[0]?.length ?? 0;
  const result = out ?? new Float32Array(length);
  result.fill(0);
  for (const { index, weight } of weights) {
    const form = forms[index];
    if (!form) continue;
    for (let i = 0; i < length; i++)
      result[i] = (result[i] as number) + (form[i] as number) * weight;
  }
  return result;
}

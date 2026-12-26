/**
 * Editing keyform grids: finding the keyform that sits at the current
 * parameter values, adding and removing keys, and replacing forms.
 *
 * Grids are never mutated; every function returns a new grid that shares
 * unchanged forms with the old one.
 *
 * @module
 */
import {
  computeKeyformWeights,
  roundDrawOrder,
  type Id,
  type KeyformColor,
  type KeyformGrid,
  type KeyformWeight,
  type Rgb,
  type Tintable,
} from '@vis-anima/core';
import { replaceAt } from './list.js';

/** How close a parameter value must be to a key to count as sitting on it. */
export const KEY_EPSILON = 1e-4;

/**
 * Finds a key in a sorted key list.
 *
 * @param keys - Key values.
 * @param value - The value to look for.
 * @param epsilon - Allowed difference.
 * @returns The key's index, or -1.
 */
export function keyIndexOf(keys: readonly number[], value: number, epsilon = KEY_EPSILON): number {
  return keys.findIndex((k) => Math.abs(k - value) <= epsilon);
}

/**
 * Number of forms a grid with these keys holds.
 *
 * @param keys - Key lists, one per bound parameter.
 * @returns The product of the key counts (1 for no parameters).
 */
export function formCount(keys: readonly (readonly number[])[]): number {
  return keys.reduce((n, list) => n * Math.max(1, list.length), 1);
}

/**
 * Converts per-parameter key indices into a form index.
 *
 * @param keys - Key lists, one per bound parameter.
 * @param keyIndices - One key index per bound parameter.
 * @returns The form index (first parameter varying fastest).
 */
export function formIndexFor(
  keys: readonly (readonly number[])[],
  keyIndices: readonly number[],
): number {
  let index = 0;
  let stride = 1;
  keys.forEach((list, dim) => {
    index += (keyIndices[dim] ?? 0) * stride;
    stride *= Math.max(1, list.length);
  });
  return index;
}

/**
 * Converts a form index into per-parameter key indices.
 *
 * @param keys - Key lists, one per bound parameter.
 * @param formIndex - The form index.
 * @returns One key index per bound parameter.
 */
export function keyIndicesOf(keys: readonly (readonly number[])[], formIndex: number): number[] {
  let rest = formIndex;
  return keys.map((list) => {
    const n = Math.max(1, list.length);
    const k = rest % n;
    rest = Math.floor(rest / n);
    return k;
  });
}

/**
 * The parameter values at which a form sits.
 *
 * @param grid - The grid.
 * @param formIndex - The form.
 * @returns Value by parameter id, for the grid's bound parameters.
 */
export function formParameterValues(
  grid: Pick<KeyformGrid<unknown>, 'parameters' | 'keys'>,
  formIndex: number,
): Map<Id, number> {
  const indices = keyIndicesOf(grid.keys, formIndex);
  return new Map(grid.parameters.map((id, dim) => [id, grid.keys[dim]?.[indices[dim] ?? 0] ?? 0]));
}

/**
 * Finds the form that the current parameter values sit exactly on: the one
 * that edits should change.
 *
 * @param grid - The grid.
 * @param valueOf - Current value of a parameter.
 * @param epsilon - How close a value must be to a key.
 * @returns The form index, or null when some bound parameter is between keys.
 */
export function activeFormIndex(
  grid: Pick<KeyformGrid<unknown>, 'parameters' | 'keys'>,
  valueOf: (id: Id) => number,
  epsilon = KEY_EPSILON,
): number | null {
  const indices: number[] = [];
  for (let dim = 0; dim < grid.parameters.length; dim++) {
    const k = keyIndexOf(grid.keys[dim] ?? [], valueOf(grid.parameters[dim] as Id), epsilon);
    if (k < 0) return null;
    indices.push(k);
  }
  return formIndexFor(grid.keys, indices);
}

/**
 * The nearest key of each parameter a grid is bound to, for going from
 * between keys to one that can be edited.
 *
 * @param grid - The grid.
 * @param valueOf - Current value of a parameter.
 * @returns Parameter values.
 */
export function nearestKeys(
  grid: Pick<KeyformGrid<unknown>, 'parameters' | 'keys'>,
  valueOf: (id: Id) => number,
): Record<Id, number> {
  return Object.fromEntries(
    grid.parameters.map((id, dim) => {
      const value = valueOf(id);
      const keys = grid.keys[dim] ?? [];
      return [
        id,
        keys.reduce(
          (best, k) => (Math.abs(k - value) < Math.abs(best - value) ? k : best),
          keys[0] ?? value,
        ),
      ];
    }),
  );
}

/**
 * Blends the colour tints of several forms. Forms without a tint count as no tint.
 *
 * @param colors - Each form's tint, or undefined.
 * @param weights - Keyform weights.
 * @returns The blended tint.
 */
function blendTints(
  colors: readonly (KeyformColor | undefined)[],
  weights: readonly KeyformWeight[],
): KeyformColor {
  const multiply: Rgb = [0, 0, 0];
  const screen: Rgb = [0, 0, 0];
  for (const { index, weight } of weights) {
    const c = colors[index] ?? { multiply: [1, 1, 1], screen: [0, 0, 0] };
    for (let i = 0; i < 3; i++) {
      multiply[i] = (multiply[i] as number) + (c.multiply[i] as number) * weight;
      screen[i] = (screen[i] as number) + (c.screen[i] as number) * weight;
    }
  }
  return { multiply, screen };
}

/**
 * Blends any kind of keyform field by field: typed arrays and numbers are
 * weighted, colour tints are blended, and everything else (flags) comes from
 * the heaviest form. Draw orders are rounded like the pose evaluator does.
 *
 * @param forms - The forms, indexed like the grid.
 * @param weights - Keyform weights; must not be empty.
 * @returns A new form.
 */
export function blendForms<T extends object>(
  forms: readonly T[],
  weights: readonly KeyformWeight[],
): T {
  const heaviest = weights.reduce((best, w) => (w.weight > best.weight ? w : best));
  const base = forms[heaviest.index] as T;
  const out: Record<string, unknown> = {};
  const keys = new Set(forms.flatMap((f) => Object.keys(f)));
  for (const key of keys) {
    const sample = (base as Record<string, unknown>)[key];
    if (sample instanceof Float32Array) {
      const arr = new Float32Array(sample.length);
      for (const { index, weight } of weights) {
        const src = (forms[index] as Record<string, unknown>)[key] as Float32Array | undefined;
        if (!src) continue;
        for (let i = 0; i < arr.length; i++) arr[i] = (arr[i] as number) + (src[i] ?? 0) * weight;
      }
      out[key] = arr;
    } else if (typeof sample === 'number') {
      let sum = 0;
      for (const { index, weight } of weights)
        sum += (((forms[index] as Record<string, unknown>)[key] as number) ?? 0) * weight;
      out[key] = key === 'drawOrder' ? roundDrawOrder(sum) : sum;
    } else if (key === 'color') {
      out[key] = blendTints(
        forms.map((f) => (f as Tintable).color),
        weights,
      );
    } else if (sample !== undefined) {
      out[key] = sample;
    }
  }
  return out as T;
}

/**
 * Blends the grid's forms at the given parameter values.
 *
 * @param grid - The grid.
 * @param valueOf - Parameter values.
 * @returns A new form.
 */
export function sampleForm<T extends object>(grid: KeyformGrid<T>, valueOf: (id: Id) => number): T {
  return blendForms(grid.forms, computeKeyformWeights(grid, valueOf));
}

/**
 * Adds a key. Binds the parameter first when the grid is not bound to it
 * (which changes no shapes). New forms are interpolated from their neighbours,
 * so adding a key never changes how the object looks.
 *
 * @param grid - The grid.
 * @param parameter - Parameter id.
 * @param value - Key value.
 * @returns The new grid, or the same grid when the key already exists.
 */
export function addKey<T extends object>(
  grid: KeyformGrid<T>,
  parameter: Id,
  value: number,
): KeyformGrid<T> {
  const dim = grid.parameters.indexOf(parameter);
  if (dim < 0) {
    return {
      parameters: [...grid.parameters, parameter],
      keys: [...grid.keys, [value]],
      forms: grid.forms.slice(),
    };
  }
  const oldKeys = grid.keys[dim] ?? [];
  if (keyIndexOf(oldKeys, value) >= 0) return grid;
  const newList = [...oldKeys, value].sort((a, b) => a - b);
  const newKeys = replaceAt(grid.keys, dim, newList);
  const forms: T[] = [];
  const total = formCount(newKeys);
  for (let i = 0; i < total; i++) {
    const indices = keyIndicesOf(newKeys, i);
    const keyValue = newList[indices[dim] as number] as number;
    const oldK = keyIndexOf(oldKeys, keyValue);
    if (oldK >= 0) {
      forms.push(grid.forms[formIndexFor(grid.keys, replaceAt(indices, dim, oldK))] as T);
    } else {
      const values = new Map(
        grid.parameters.map((id, d) => [id, newKeys[d]?.[indices[d] as number] ?? 0]),
      );
      forms.push(sampleForm(grid, (id) => values.get(id) ?? 0));
    }
  }
  return { parameters: grid.parameters.slice(), keys: newKeys, forms };
}

/**
 * Removes a key. Removing a parameter's last key unbinds the parameter and
 * keeps the forms at that key.
 *
 * @param grid - The grid.
 * @param parameter - Parameter id.
 * @param value - Key value.
 * @returns The new grid, or the same grid when there is no such key.
 */
export function removeKey<T>(grid: KeyformGrid<T>, parameter: Id, value: number): KeyformGrid<T> {
  const dim = grid.parameters.indexOf(parameter);
  if (dim < 0) return grid;
  const list = grid.keys[dim] ?? [];
  const k = keyIndexOf(list, value);
  if (k < 0) return grid;
  if (list.length <= 1) {
    return {
      parameters: grid.parameters.filter((_, d) => d !== dim),
      keys: grid.keys.filter((_, d) => d !== dim),
      forms: grid.forms.slice(),
    };
  }
  const forms = grid.forms.filter((_, i) => keyIndicesOf(grid.keys, i)[dim] !== k);
  return {
    parameters: grid.parameters.slice(),
    keys: replaceAt(
      grid.keys,
      dim,
      list.filter((_, i) => i !== k),
    ),
    forms,
  };
}

/**
 * Replaces one form.
 *
 * @param grid - The grid.
 * @param index - Form index.
 * @param form - The new form.
 * @returns The new grid.
 */
export function setForm<T>(grid: KeyformGrid<T>, index: number, form: T): KeyformGrid<T> {
  return { ...grid, forms: replaceAt(grid.forms, index, form) };
}

/**
 * Replaces the parameter id a grid is bound to, for when a parameter is renamed.
 *
 * @param grid - The grid.
 * @param from - Old id.
 * @param to - New id.
 * @returns The new grid, or the same grid when it is not bound to `from`.
 */
export function renameGridParameter<T>(grid: KeyformGrid<T>, from: Id, to: Id): KeyformGrid<T> {
  if (!grid.parameters.includes(from)) return grid;
  return { ...grid, parameters: grid.parameters.map((p) => (p === from ? to : p)) };
}

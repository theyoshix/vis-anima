/**
 * Editing parameter definitions: ranges, names, ids, adding and deleting.
 *
 * @module
 */
import type { Id, Model, ParameterDef } from '@vis-anima/core';
import { keyIndexOf, removeKey } from './grid.js';
import { allObjects, gridOf, renameParameterInGrids, updateGrid } from './objects.js';

/** Raised when a parameter edit is not allowed. */
export class ParameterEditError extends Error {
  /**
   * Creates the error.
   *
   * @param message - What went wrong.
   */
  constructor(message: string) {
    super(message);
    this.name = 'ParameterEditError';
  }
}

/** Fields of a parameter that can be changed with {@link updateParameter}. */
export type ParameterPatch = Partial<Omit<ParameterDef, 'id'>>;

/**
 * Changes a parameter's name, range, default or other fields. The default is
 * pulled into the new range. Keys outside the range stay; they are still
 * reached by nothing, so {@link keysOutsideRange} reports them.
 *
 * @param model - The model.
 * @param id - Parameter id.
 * @param patch - Fields to change.
 * @returns The new model.
 * @throws ParameterEditError when the parameter is missing or `min` is not below `max`.
 */
export function updateParameter(model: Model, id: Id, patch: ParameterPatch): Model {
  const index = model.parameters.findIndex((p) => p.id === id);
  const old = model.parameters[index];
  if (!old) throw new ParameterEditError(`No parameter "${id}".`);
  const next: ParameterDef = { ...old, ...patch };
  if (!(next.min < next.max)) throw new ParameterEditError('Minimum must be below maximum.');
  next.default = Math.min(next.max, Math.max(next.min, next.default));
  return { ...model, parameters: model.parameters.map((p) => (p.id === id ? next : p)) };
}

/**
 * Lists every key value used for a parameter, across all objects.
 *
 * @param model - The model.
 * @param id - Parameter id.
 * @returns Sorted, de-duplicated key values.
 */
export function parameterKeys(model: Model, id: Id): number[] {
  const values: number[] = [];
  for (const o of allObjects(model)) {
    const grid = gridOf(o);
    const dim = grid.parameters.indexOf(id);
    if (dim < 0) continue;
    for (const k of grid.keys[dim] ?? []) if (keyIndexOf(values, k) < 0) values.push(k);
  }
  return values.sort((a, b) => a - b);
}

/**
 * Lists keys that sit outside a parameter's range and so can never be reached.
 *
 * @param model - The model.
 * @param id - Parameter id.
 * @returns The unreachable key values.
 */
export function keysOutsideRange(model: Model, id: Id): number[] {
  const def = model.parameters.find((p) => p.id === id);
  if (!def) return [];
  return parameterKeys(model, id).filter((k) => k < def.min - 1e-9 || k > def.max + 1e-9);
}

/**
 * Adds a parameter.
 *
 * @param model - The model.
 * @param def - The new parameter.
 * @returns The new model.
 * @throws ParameterEditError when the id is taken or the range is empty.
 */
export function addParameter(model: Model, def: ParameterDef): Model {
  if (!def.id.trim()) throw new ParameterEditError('A parameter needs an id.');
  if (model.parameters.some((p) => p.id === def.id))
    throw new ParameterEditError(`A parameter "${def.id}" already exists.`);
  if (!(def.min < def.max)) throw new ParameterEditError('Minimum must be below maximum.');
  return { ...model, parameters: [...model.parameters, def] };
}

/**
 * Changes a parameter's id everywhere it is used: keyforms, expressions,
 * motions, physics and parameter sets.
 *
 * @param model - The model.
 * @param from - Current id.
 * @param to - New id.
 * @returns The new model.
 * @throws ParameterEditError when `from` is missing or `to` is taken or empty.
 */
export function renameParameter(model: Model, from: Id, to: Id): Model {
  if (from === to) return model;
  if (!to.trim()) throw new ParameterEditError('A parameter needs an id.');
  if (!model.parameters.some((p) => p.id === from))
    throw new ParameterEditError(`No parameter "${from}".`);
  if (model.parameters.some((p) => p.id === to))
    throw new ParameterEditError(`A parameter "${to}" already exists.`);
  /**
   * Swaps the id.
   *
   * @param id - An id.
   * @returns `to` for `from`, otherwise unchanged.
   */
  const swap = (id: Id): Id => (id === from ? to : id);
  const next = renameParameterInGrids(model, from, to);
  return {
    ...next,
    parameters: next.parameters.map((p) => (p.id === from ? { ...p, id: to } : p)),
    ...(next.expressions && {
      expressions: next.expressions.map((e) => ({
        ...e,
        parameters: e.parameters.map((p) => ({ ...p, id: swap(p.id) })),
      })),
    }),
    ...(next.motions && {
      motions: next.motions.map((m) => ({
        ...m,
        curves: m.curves.map((c) => (c.target === 'parameter' ? { ...c, id: swap(c.id) } : c)),
      })),
    }),
    ...(next.physics && {
      physics: {
        ...next.physics,
        settings: next.physics.settings.map((s) => ({
          ...s,
          inputs: s.inputs.map((i) => ({ ...i, parameter: swap(i.parameter) })),
          outputs: s.outputs.map((o) => ({ ...o, parameter: swap(o.parameter) })),
        })),
      },
    }),
    ...(next.parameterSets && {
      parameterSets: next.parameterSets.map((s) => ({ ...s, ids: s.ids.map(swap) })),
    }),
  };
}

/**
 * Deletes a parameter. Objects bound to it keep the shape they have at the
 * key nearest the parameter's default. Expressions, motion curves, physics
 * inputs and outputs and parameter sets that use it lose those entries.
 *
 * @param model - The model.
 * @param id - Parameter id.
 * @returns The new model.
 * @throws ParameterEditError when there is no such parameter.
 */
export function deleteParameter(model: Model, id: Id): Model {
  const def = model.parameters.find((p) => p.id === id);
  if (!def) throw new ParameterEditError(`No parameter "${id}".`);
  let next = model;
  for (const o of allObjects(model)) {
    const grid = gridOf(o);
    const dim = grid.parameters.indexOf(id);
    if (dim < 0) continue;
    const keys = grid.keys[dim] ?? [];
    const keep = keys.reduce(
      (best, k) => (Math.abs(k - def.default) < Math.abs(best - def.default) ? k : best),
      keys[0] ?? 0,
    );
    next = updateGrid(next, o.object.id, (g) => {
      let out = g;
      for (const k of keys) if (k !== keep) out = removeKey(out, id, k);
      return removeKey(out, id, keep);
    });
  }
  return {
    ...next,
    parameters: next.parameters.filter((p) => p.id !== id),
    ...(next.expressions && {
      expressions: next.expressions.map((e) => ({
        ...e,
        parameters: e.parameters.filter((p) => p.id !== id),
      })),
    }),
    ...(next.motions && {
      motions: next.motions.map((m) => ({
        ...m,
        curves: m.curves.filter((c) => !(c.target === 'parameter' && c.id === id)),
      })),
    }),
    ...(next.physics && {
      physics: {
        ...next.physics,
        settings: next.physics.settings.map((s) => ({
          ...s,
          inputs: s.inputs.filter((i) => i.parameter !== id),
          outputs: s.outputs.filter((o) => o.parameter !== id),
        })),
      },
    }),
    ...(next.parameterSets && {
      parameterSets: next.parameterSets.map((s) => ({ ...s, ids: s.ids.filter((x) => x !== id) })),
    }),
  };
}

/**
 * Splits parameters into their editor groups, in the order each group first
 * appears; ungrouped parameters come first.
 *
 * @param parameters - The model's parameters.
 * @returns Pairs of group id (null for none) and its parameters.
 */
export function groupParameters(
  parameters: readonly ParameterDef[],
): [string | null, ParameterDef[]][] {
  const groups = new Map<string | null, ParameterDef[]>([[null, []]]);
  for (const p of parameters) {
    const key = p.group ?? null;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return [...groups].filter(([, list]) => list.length > 0);
}

/**
 * A readable name for a group id: `ParamGroupEyes` and `Eyes` both read "Eyes".
 *
 * @param group - The group id.
 * @returns Its label.
 */
export function groupLabel(group: string): string {
  const bare = group.replace(/^ParamGroup/, '') || group;
  return bare.replace(/([a-z])([A-Z])/g, '$1 $2');
}

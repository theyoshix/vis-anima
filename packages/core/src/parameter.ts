/**
 * Helpers for reading and writing parameter values.
 *
 * @module
 */
import type { Id, Model, ParameterDef } from './model.js';

/**
 * Brings a value into a parameter's allowed range.
 *
 * Values outside the range are clamped, or wrapped around when the parameter
 * has `repeat` set.
 *
 * @param def - The parameter whose range applies.
 * @param value - The value to constrain.
 * @returns The value, guaranteed to be within `[def.min, def.max]`.
 */
export function constrainParameterValue(def: ParameterDef, value: number): number {
  if (Number.isNaN(value)) return def.default;
  if (def.repeat) {
    const span = def.max - def.min;
    if (span <= 0) return def.min;
    return def.min + ((((value - def.min) % span) + span) % span);
  }
  return Math.min(def.max, Math.max(def.min, value));
}

/**
 * Maps a parameter value to the range 0 to 1.
 *
 * @param def - The parameter whose range applies.
 * @param value - A value within the parameter's range.
 * @returns 0 at `def.min`, 1 at `def.max`, or 0 when the range is empty.
 */
export function normalizeParameterValue(def: ParameterDef, value: number): number {
  const span = def.max - def.min;
  return span === 0 ? 0 : (value - def.min) / span;
}

/**
 * Creates a map of every parameter in a model set to its default value.
 *
 * @param model - The model to read parameters from.
 * @returns A new map from parameter id to value.
 */
export function createDefaultParameterValues(model: Pick<Model, 'parameters'>): Map<Id, number> {
  return new Map(model.parameters.map((p) => [p.id, p.default]));
}

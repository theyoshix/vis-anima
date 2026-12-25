/**
 * Expression blending: layering named expressions over parameter values,
 * with cross-fades when the expression changes. Times are in seconds.
 *
 * @module
 */
import type { Expression, ExpressionBlend } from './behaviour.js';
import type { Id } from './model.js';
import { fadeEase } from './motion.js';

/**
 * Combines an expression value with a parameter value at a given strength.
 *
 * @param current - The parameter's value before the expression.
 * @param value - The expression's value.
 * @param blend - How they combine.
 * @param weight - Strength from 0 (no effect) to 1 (full effect).
 * @returns The new value.
 */
export function blendExpressionValue(
  current: number,
  value: number,
  blend: ExpressionBlend,
  weight: number,
): number {
  switch (blend) {
    case 'add':
      return current + value * weight;
    case 'multiply':
      return current * (1 + (value - 1) * weight);
    case 'overwrite':
      return current + (value - current) * weight;
  }
}

/** An expression fading in or out. */
export interface ActiveExpression {
  /** The expression. */
  expression: Expression;
  /** When it started, in seconds. */
  start: number;
  /** Fade-in seconds. */
  fadeIn: number;
  /** When it began fading out, in seconds. */
  stop?: number;
  /** Fade-out seconds. */
  fadeOut: number;
  /** Strength from 0 to 1, multiplying the fade weight. */
  intensity: number;
}

/** Plays one expression at a time, cross-fading between them. */
export class ExpressionPlayer {
  #active: ActiveExpression[] = [];

  /**
   * The expression currently fading in or shown.
   *
   * @returns The expression, or null for none.
   */
  get current(): Expression | null {
    const last = this.#active[this.#active.length - 1];
    return last && last.stop === undefined ? last.expression : null;
  }

  /**
   * Switches expression. The previous one fades out while the new one fades in.
   *
   * @param expression - The new expression, or null to return to neutral.
   * @param time - The current time in seconds.
   * @param fadeSeconds - Overrides both fade times when given.
   * @param intensity - Strength from 0 (none) to 1 (as authored). Defaults to 1.
   */
  set(expression: Expression | null, time: number, fadeSeconds?: number, intensity = 1): void {
    for (const active of this.#active) {
      if (active.stop === undefined) {
        active.stop = time;
        if (fadeSeconds !== undefined) active.fadeOut = fadeSeconds;
      }
    }
    if (expression) {
      this.#active.push({
        expression,
        start: time,
        fadeIn: fadeSeconds ?? expression.fadeIn,
        fadeOut: expression.fadeOut,
        intensity: Math.min(1, Math.max(0, intensity)),
      });
    }
  }

  /**
   * Layers the active expressions over parameter values.
   *
   * @param time - The current time in seconds.
   * @param get - Reads a parameter's current value.
   * @param set - Writes a parameter's new value.
   */
  apply(time: number, get: (id: Id) => number, set: (id: Id, value: number) => void): void {
    this.#active = this.#active.filter((a) => a.stop === undefined || time < a.stop + a.fadeOut);
    for (const active of this.#active) {
      const weight = expressionWeight(active, time);
      if (weight <= 0) continue;
      for (const p of active.expression.parameters)
        set(p.id, blendExpressionValue(get(p.id), p.value, p.blend, weight));
    }
  }
}

/**
 * Computes an active expression's strength.
 *
 * @param active - The expression and its timing.
 * @param time - The current time in seconds.
 * @returns The weight from 0 to 1.
 */
export function expressionWeight(active: ActiveExpression, time: number): number {
  let weight = active.intensity;
  if (active.fadeIn > 0) weight *= fadeEase((time - active.start) / active.fadeIn);
  if (active.stop !== undefined)
    weight *= active.fadeOut > 0 ? fadeEase(1 - (time - active.stop) / active.fadeOut) : 0;
  return weight;
}

/**
 * Finds an expression by name, ignoring case.
 *
 * @param expressions - The model's expressions.
 * @param name - Name to look up.
 * @returns The expression, or undefined.
 */
export function findExpression(
  expressions: readonly Expression[],
  name: string,
): Expression | undefined {
  const wanted = name.toLowerCase();
  return expressions.find((e) => e.name.toLowerCase() === wanted);
}

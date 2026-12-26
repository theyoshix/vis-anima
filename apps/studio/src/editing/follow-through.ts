/**
 * Follow-through in plain terms: what trails behind when the character moves
 * (hair, tail, arms), and how far and how softly it swings. Each is one or
 * more physics chains changed together.
 *
 * @module
 */
import type { Id, Model, PhysicsSetting } from '@vis-anima/core';

/** Something that trails behind. */
export interface Trail {
  /** What it is called. */
  label: string;
  /** The physics chains that move it. */
  chains: Id[];
}

/** How a trail swings. */
export interface TrailFeel {
  /** How far it swings, from 0 (not at all) to 1 (wildly). */
  swing: number;
  /** From 0 (springy) to 1 (drifting). */
  softness: number;
}

/** Plain names for the auto-rig's chains, in the order they are listed. */
const NAMES: readonly (readonly [RegExp, string])[] = [
  [/^Hair Front/, 'Front hair'],
  [/^Hair Side/, 'Side hair'],
  [/^Hair Back/, 'Back hair'],
  [/^Ears and Ahoge$/, 'Ears and stray hair'],
  [/^Head Accessories$/, 'Hats and hair ornaments'],
  [/^Tail$/, 'Tail'],
  [/^Body Accessories$/, 'Things worn on the body'],
  [/^(Arm|Forearm|Hand) [LR]$/, 'Arms'],
];

/** Particle `delay` of the springiest and the softest trail. */
const DELAYS = [1, 0.4] as const;

/**
 * Lists what trails behind on a model.
 *
 * @param model - The model.
 * @returns The trails; strands of the same hair are one.
 */
export function trailsOf(model: Model): Trail[] {
  const known = NAMES.map(([, label]): Trail => ({ label, chains: [] }));
  const others = new Map<string, Trail>();
  for (const s of model.physics?.settings ?? []) {
    if (!s.outputs.length || s.particles.length < 2) continue;
    const at = NAMES.findIndex(([pattern]) => pattern.test(s.name));
    let trail = known[at];
    if (!trail) {
      const label = s.name || s.id;
      trail = others.get(label) ?? { label, chains: [] };
      others.set(label, trail);
    }
    trail.chains.push(s.id);
  }
  return [...known, ...others.values()].filter((t) => t.chains.length);
}

/**
 * The chains of a trail.
 *
 * @param model - The model.
 * @param trail - The trail.
 * @returns The chains, in the model's order.
 */
function chainsOf(model: Model, trail: Trail): PhysicsSetting[] {
  return (model.physics?.settings ?? []).filter((s) => trail.chains.includes(s.id));
}

/** How far a chain at its wildest swings its parameter, in half-ranges per degree. */
const WILDEST = 3;
/** How much finer the slider is near still than near wild. */
const CURVE = 6;

/**
 * Turns a swing into a chain's output scale. A pendulum moves by many
 * degrees and a parameter often only from -1 to 1, so equal steps in scale
 * would nearly all look the same: at the limit. The steps grow instead.
 *
 * @param swing - From 0 to 1.
 * @returns The scale, in half-ranges of the parameter per degree.
 */
export function scaleOfSwing(swing: number): number {
  return (WILDEST * Math.expm1(CURVE * swing)) / Math.expm1(CURVE);
}

/**
 * The strongest output of a chain, against its parameter's range.
 *
 * @param model - The model.
 * @param chain - The chain.
 * @returns The scale without its sign, in half-ranges per degree.
 */
function strengthOf(model: Model, chain: PhysicsSetting): number {
  return Math.max(
    0,
    ...chain.outputs.map((o) => {
      const def = model.parameters.find((p) => p.id === o.parameter);
      const half = def ? (def.max - def.min) / 2 : 1;
      return half > 0 ? Math.abs(o.scale) / half : 0;
    }),
  );
}

/**
 * Reads how a trail swings, from its first chain.
 *
 * @param model - The model.
 * @param trail - The trail.
 * @returns How it swings.
 */
export function feelOf(model: Model, trail: Trail): TrailFeel {
  const chain = chainsOf(model, trail)[0];
  const delay = chain?.particles[1]?.delay ?? 1;
  const strength = chain ? strengthOf(model, chain) : 0;
  const softness = (DELAYS[0] - delay) / (DELAYS[0] - DELAYS[1]);
  return {
    swing: Math.min(1, Math.log1p((strength * Math.expm1(CURVE)) / WILDEST) / CURVE),
    softness: Math.min(1, Math.max(0, softness)),
  };
}

/** The swing that is kept at "still", so its proportions come back with it. */
const STILL = 1e-3;

/**
 * Changes how a trail swings. Its chains and their outputs keep their
 * proportions to each other.
 *
 * @param model - The model.
 * @param trail - The trail.
 * @param feel - What to change.
 * @returns The new model.
 */
export function setFeel(model: Model, trail: Trail, feel: Partial<TrailFeel>): Model {
  const { physics } = model;
  const first = chainsOf(model, trail)[0];
  if (!physics || !first) return model;
  const delay = first.particles[1]?.delay ?? 1;
  const strength = strengthOf(model, first);
  const wantedStrength =
    feel.swing === undefined ? undefined : scaleOfSwing(Math.min(1, Math.max(feel.swing, STILL)));
  const wanted =
    feel.softness === undefined
      ? undefined
      : DELAYS[0] + (DELAYS[1] - DELAYS[0]) * Math.min(1, Math.max(0, feel.softness));
  return {
    ...model,
    physics: {
      ...physics,
      settings: physics.settings.map((s) => {
        if (!trail.chains.includes(s.id)) return s;
        return {
          ...s,
          ...(wantedStrength !== undefined && {
            outputs: s.outputs.map((o) => ({
              ...o,
              scale: strength > 0 ? (o.scale * wantedStrength) / strength : wantedStrength,
            })),
          }),
          ...(wanted !== undefined && {
            particles: s.particles.map((p, i) =>
              // The first particle is where it hangs from, and doesn't swing.
              i === 0
                ? p
                : { ...p, delay: Math.min(1, delay > 0 ? (p.delay * wanted) / delay : wanted) },
            ),
          }),
        };
      }),
    },
  };
}

/**
 * The parameters to move to see a trail swing.
 *
 * @param model - The model.
 * @param trail - The trail.
 * @returns The ones that push it sideways, or any that push it at all.
 */
export function pushersOf(model: Model, trail: Trail): Id[] {
  const inputs = chainsOf(model, trail).flatMap((s) => s.inputs.filter((i) => i.weight > 0));
  const sideways = inputs.filter((i) => i.type === 'x');
  return [...new Set((sideways.length ? sideways : inputs).map((i) => i.parameter))];
}

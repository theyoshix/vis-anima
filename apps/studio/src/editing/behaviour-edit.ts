/**
 * Editing expressions and physics, and the model-level lists of
 * expressions and motions.
 *
 * @module
 */
import type {
  Expression,
  ExpressionBlend,
  Id,
  Model,
  Motion,
  PhysicsInput,
  PhysicsOutput,
  PhysicsParticle,
  PhysicsRig,
  PhysicsSetting,
} from '@vis-anima/core';
import { removeAt, replaceAt } from './list.js';

/**
 * Makes a name that is not in a list yet.
 *
 * @param taken - Names already used.
 * @param base - Preferred name.
 * @returns `base`, or `base 2`, `base 3` and so on.
 */
export function uniqueName(taken: readonly string[], base: string): string {
  if (!taken.includes(base)) return base;
  for (let n = 2; ; n++) if (!taken.includes(`${base} ${n}`)) return `${base} ${n}`;
}

/**
 * Creates an empty expression.
 *
 * @param name - Expression name.
 * @returns The expression.
 */
export function createExpression(name: string): Expression {
  return { name, fadeIn: 0.3, fadeOut: 0.3, parameters: [] };
}

/**
 * The value that makes an expression entry change nothing.
 *
 * @param blend - How the entry is combined.
 * @param parameterDefault - The parameter's default, used for `overwrite`.
 * @returns 0 for add, 1 for multiply, the default for overwrite.
 */
export function neutralExpressionValue(blend: ExpressionBlend, parameterDefault: number): number {
  return blend === 'add' ? 0 : blend === 'multiply' ? 1 : parameterDefault;
}

/**
 * Adds or changes one parameter entry of an expression.
 *
 * @param expression - The expression.
 * @param id - Parameter id.
 * @param value - Value to combine.
 * @param blend - How it is combined.
 * @returns The new expression.
 */
export function setExpressionParameter(
  expression: Expression,
  id: Id,
  value: number,
  blend: ExpressionBlend,
): Expression {
  const index = expression.parameters.findIndex((p) => p.id === id);
  const entry = { id, value, blend };
  return {
    ...expression,
    parameters:
      index < 0
        ? [...expression.parameters, entry]
        : replaceAt(expression.parameters, index, entry),
  };
}

/**
 * Removes one parameter entry of an expression.
 *
 * @param expression - The expression.
 * @param id - Parameter id.
 * @returns The new expression.
 */
export function removeExpressionParameter(expression: Expression, id: Id): Expression {
  return { ...expression, parameters: expression.parameters.filter((p) => p.id !== id) };
}

/**
 * Replaces the model's expression list.
 *
 * @param model - The model.
 * @param expressions - The new list.
 * @returns The new model.
 */
export function setExpressions(model: Model, expressions: Expression[]): Model {
  return { ...model, expressions };
}

/**
 * Replaces one expression, or removes it when `expression` is null.
 *
 * @param model - The model.
 * @param index - Index in `model.expressions`.
 * @param expression - The new expression, or null to delete.
 * @returns The new model.
 */
export function updateExpression(
  model: Model,
  index: number,
  expression: Expression | null,
): Model {
  const list = model.expressions ?? [];
  return setExpressions(
    model,
    expression ? replaceAt(list, index, expression) : removeAt(list, index),
  );
}

/**
 * Replaces one motion, or removes it when `motion` is null.
 *
 * @param model - The model.
 * @param index - Index in `model.motions`.
 * @param motion - The new motion, or null to delete.
 * @returns The new model.
 */
export function updateMotion(model: Model, index: number, motion: Motion | null): Model {
  const list = model.motions ?? [];
  return { ...model, motions: motion ? replaceAt(list, index, motion) : removeAt(list, index) };
}

/**
 * Physics with nothing in it, pulling straight down.
 *
 * @returns An empty rig.
 */
export function emptyPhysics(): PhysicsRig {
  return { gravity: [0, 1], wind: [0, 0], settings: [] };
}

/**
 * A new particle hanging below another.
 *
 * @param below - The particle to hang from, or undefined for a chain's root.
 * @param length - Distance from that particle.
 * @returns The particle.
 */
export function createParticle(below?: PhysicsParticle, length = 10): PhysicsParticle {
  if (!below) return { position: [0, 0], mobility: 1, delay: 1, acceleration: 1, radius: 0 };
  return {
    position: [below.position[0], below.position[1] + length],
    mobility: 0.95,
    delay: 0.9,
    acceleration: 1.5,
    radius: length,
  };
}

/**
 * Creates a pendulum chain with a root and one hanging particle, pushed
 * sideways by a parameter.
 *
 * @param id - Setting id.
 * @param name - Display name.
 * @param input - Parameter that pushes the chain, if any.
 * @returns The setting.
 */
export function createPhysicsSetting(id: Id, name: string, input?: Id): PhysicsSetting {
  const root = createParticle();
  return {
    id,
    name,
    inputs: input ? [createPhysicsInput(input)] : [],
    outputs: [],
    particles: [root, createParticle(root)],
    positionRange: { minimum: -10, default: 0, maximum: 10 },
    angleRange: { minimum: -10, default: 0, maximum: 10 },
  };
}

/**
 * A default physics input.
 *
 * @param parameter - Source parameter.
 * @returns The input: sideways, weight 60.
 */
export function createPhysicsInput(parameter: Id): PhysicsInput {
  return { parameter, type: 'x', weight: 60, reflect: false };
}

/**
 * A default physics output.
 *
 * @param parameter - Destination parameter.
 * @param particle - Particle that drives it.
 * @returns The output: swing angle, scale 1, weight 100.
 */
export function createPhysicsOutput(parameter: Id, particle: number): PhysicsOutput {
  return { parameter, particle, type: 'angle', scale: 1, weight: 100, reflect: false };
}

/**
 * Adds a particle to the end of a chain.
 *
 * @param setting - The chain.
 * @returns The new chain.
 */
export function appendParticle(setting: PhysicsSetting): PhysicsSetting {
  const last = setting.particles[setting.particles.length - 1];
  return { ...setting, particles: [...setting.particles, createParticle(last)] };
}

/**
 * Removes a particle from a chain. Outputs read from later particles are
 * renumbered, and outputs read from the removed one now read the particle
 * before it. A chain keeps at least two particles.
 *
 * @param setting - The chain.
 * @param index - Particle index.
 * @returns The new chain.
 */
export function removeParticle(setting: PhysicsSetting, index: number): PhysicsSetting {
  if (setting.particles.length <= 2 || index < 0 || index >= setting.particles.length)
    return setting;
  return {
    ...setting,
    particles: removeAt(setting.particles, index),
    outputs: setting.outputs.map((o) =>
      o.particle >= index ? { ...o, particle: Math.max(0, o.particle - 1) } : o,
    ),
  };
}

/**
 * Replaces one physics setting, or removes it when `setting` is null.
 * Creates the physics rig when the model has none.
 *
 * @param model - The model.
 * @param index - Index in `model.physics.settings`.
 * @param setting - The new setting, or null to delete.
 * @returns The new model.
 */
export function updatePhysicsSetting(
  model: Model,
  index: number,
  setting: PhysicsSetting | null,
): Model {
  const rig = model.physics ?? emptyPhysics();
  return {
    ...model,
    physics: {
      ...rig,
      settings: setting ? replaceAt(rig.settings, index, setting) : removeAt(rig.settings, index),
    },
  };
}

/**
 * Adds a physics setting, creating the rig when the model has none.
 *
 * @param model - The model.
 * @param setting - The new setting.
 * @returns The new model.
 */
export function addPhysicsSetting(model: Model, setting: PhysicsSetting): Model {
  const rig = model.physics ?? emptyPhysics();
  return { ...model, physics: { ...rig, settings: [...rig.settings, setting] } };
}

/**
 * Changes the rig-wide physics fields.
 *
 * @param model - The model.
 * @param patch - Gravity, wind or simulation rate.
 * @returns The new model.
 */
export function updatePhysicsRig(
  model: Model,
  patch: Partial<Omit<PhysicsRig, 'settings'>>,
): Model {
  return { ...model, physics: { ...(model.physics ?? emptyPhysics()), ...patch } };
}

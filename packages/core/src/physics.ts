/**
 * Pendulum physics: chains of particles (hair strands, ribbons, earrings)
 * pushed by parameters such as head angle, and driving other parameters in
 * turn. The simulation runs at a fixed time step so it behaves the same at
 * any frame rate. Times are in seconds.
 *
 * Model: each chain's root particle sits at the input translation. Every other
 * particle is pulled along gravity (rotated by the input angle, so a head tilt
 * makes hair swing), keeps `mobility` of its speed per step, moves at a
 * `delay` time scale, and is held at `radius` from the particle before it.
 * Outputs read a particle's swing angle (degrees, against its rest direction)
 * or its sideways offset from rest.
 *
 * @module
 */
import type { PhysicsInput, PhysicsRange, PhysicsRig, PhysicsSetting, Vec2 } from './behaviour.js';
import type { Id, ParameterDef } from './model.js';
import { constrainParameterValue } from './parameter.js';

/** Default simulation rate when the rig does not set one. */
export const PHYSICS_DEFAULT_FPS = 60;
/** Acceleration, in model units per second squared, for a gravity vector of length 1. */
export const PHYSICS_GRAVITY_SCALE = 100;
/** Longest gap simulated in one update; longer pauses (a background tab) are skipped. */
export const PHYSICS_MAX_GAP = 0.25;

/** Moving state of one particle. */
export interface ParticleState {
  /** Current position. */
  position: Vec2;
  /** Current velocity per second. */
  velocity: Vec2;
}

/** Moving state of one chain. */
export interface ChainState {
  /** The chain's settings. */
  setting: PhysicsSetting;
  /** Particle states, root first. */
  particles: ParticleState[];
}

/** Runs a model's physics rig. */
export class PhysicsSimulation {
  readonly #rig: PhysicsRig;
  readonly #defs: Map<Id, ParameterDef>;
  readonly #step: number;
  #chains: ChainState[] = [];
  #pending = 0;

  /**
   * Creates the simulation with every chain at rest.
   *
   * @param rig - The physics rig.
   * @param parameters - The model's parameters, for ranges.
   */
  constructor(rig: PhysicsRig, parameters: readonly ParameterDef[]) {
    this.#rig = rig;
    this.#defs = new Map(parameters.map((p) => [p.id, p]));
    this.#step = 1 / (rig.fps && rig.fps > 0 ? rig.fps : PHYSICS_DEFAULT_FPS);
    this.reset();
  }

  /** Puts every chain back at rest. */
  reset(): void {
    this.#pending = 0;
    this.#chains = this.#rig.settings.map((setting) => ({
      setting,
      particles: setting.particles.map((p) => ({
        position: [p.position[0], p.position[1]] as Vec2,
        velocity: [0, 0] as Vec2,
      })),
    }));
  }

  /**
   * Particle states of a chain, for drawing debug overlays.
   *
   * @param index - Chain index in `rig.settings`.
   * @returns The particles, root first, or an empty list.
   */
  particles(index: number): readonly ParticleState[] {
    return this.#chains[index]?.particles ?? [];
  }

  /**
   * Advances the simulation and writes its outputs.
   *
   * @param elapsed - Seconds since the last update.
   * @param get - Reads a parameter's current value.
   * @param set - Writes a parameter's new value.
   */
  update(elapsed: number, get: (id: Id) => number, set: (id: Id, value: number) => void): void {
    this.#pending += Math.min(Math.max(elapsed, 0), PHYSICS_MAX_GAP);
    while (this.#pending >= this.#step) {
      this.#pending -= this.#step;
      for (const chain of this.#chains) this.#advance(chain, get);
    }
    for (const chain of this.#chains) this.#writeOutputs(chain, get, set);
  }

  /**
   * Moves one chain forward by one time step.
   *
   * @param chain - The chain.
   * @param get - Reads parameter values.
   */
  #advance(chain: ChainState, get: (id: Id) => number): void {
    const { setting, particles } = chain;
    const input = readInputs(setting, (id) => this.#normalized(id, get));
    const root = particles[0];
    if (!root) return;
    const rest = setting.particles[0]?.position ?? [0, 0];
    root.position = [rest[0] + input.x, rest[1] + input.y];

    // Rotating gravity by minus the input angle is the same as rotating the
    // chain's root by the angle: tilting the head makes the chain swing.
    const angle = (-input.angle * Math.PI) / 180;
    const [gx, gy] = this.#rig.gravity;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const pullX = (gx * cos - gy * sin) * PHYSICS_GRAVITY_SCALE;
    const pullY = (gx * sin + gy * cos) * PHYSICS_GRAVITY_SCALE;
    const [wx, wy] = this.#rig.wind;

    for (let i = 1; i < particles.length; i++) {
      const p = particles[i] as ParticleState;
      const prev = particles[i - 1] as ParticleState;
      const def = setting.particles[i];
      if (!def) continue;
      const dt = this.#step * clamp01(def.delay);
      const accel = def.acceleration;
      p.velocity[0] += (pullX * accel + wx * PHYSICS_GRAVITY_SCALE) * dt;
      p.velocity[1] += (pullY * accel + wy * PHYSICS_GRAVITY_SCALE) * dt;
      let nx = p.position[0] + p.velocity[0] * dt;
      let ny = p.position[1] + p.velocity[1] * dt;

      // Keep the particle at its radius from the one before it.
      const dx = nx - prev.position[0];
      const dy = ny - prev.position[1];
      const length = Math.hypot(dx, dy);
      if (length > 0) {
        nx = prev.position[0] + (dx / length) * def.radius;
        ny = prev.position[1] + (dy / length) * def.radius;
      }
      const mobility = clamp01(def.mobility);
      if (dt > 0) {
        p.velocity = [
          ((nx - p.position[0]) / dt) * mobility,
          ((ny - p.position[1]) / dt) * mobility,
        ];
      }
      p.position = [nx, ny];
    }
  }

  /**
   * Writes a chain's outputs to their parameters.
   *
   * @param chain - The chain.
   * @param get - Reads parameter values.
   * @param set - Writes parameter values.
   */
  #writeOutputs(
    chain: ChainState,
    get: (id: Id) => number,
    set: (id: Id, value: number) => void,
  ): void {
    const { setting, particles } = chain;
    for (const output of setting.outputs) {
      const def = this.#defs.get(output.parameter);
      const p = particles[output.particle];
      const prev = particles[output.particle - 1];
      const restP = setting.particles[output.particle]?.position;
      const restPrev = setting.particles[output.particle - 1]?.position;
      if (!def || !p || !prev || !restP || !restPrev) continue;

      let raw: number;
      if (output.type === 'angle') {
        raw = signedAngle(
          [restP[0] - restPrev[0], restP[1] - restPrev[1]],
          [p.position[0] - prev.position[0], p.position[1] - prev.position[1]],
        );
      } else {
        const axis = output.type === 'x' ? 0 : 1;
        const root = particles[0]?.position ?? [0, 0];
        const restRoot = setting.particles[0]?.position ?? [0, 0];
        raw = p.position[axis] - root[axis] - (restP[axis] - restRoot[axis]);
      }
      const current = get(output.parameter);
      const base = output.additive ? current : def.default;
      const target = base + raw * output.scale * (output.reflect ? -1 : 1);
      const weight = clamp01(output.weight / 100);
      set(output.parameter, constrainParameterValue(def, current + (target - current) * weight));
    }
  }

  /**
   * Reads a parameter as -1..1 around its default.
   *
   * @param id - Parameter id.
   * @param get - Reads parameter values.
   * @returns The normalised value, or 0 for an unknown parameter.
   */
  #normalized(id: Id, get: (id: Id) => number): number {
    const def = this.#defs.get(id);
    if (!def) return 0;
    const v = get(id) - def.default;
    const span = v >= 0 ? def.max - def.default : def.default - def.min;
    return span > 0 ? Math.max(-1, Math.min(1, v / span)) : 0;
  }
}

/** Combined effect of a chain's inputs. */
export interface ChainInput {
  /** Root offset along x. */
  x: number;
  /** Root offset along y. */
  y: number;
  /** Rotation in degrees. */
  angle: number;
}

/**
 * Sums a chain's inputs, mapping each from -1..1 onto the chain's ranges.
 *
 * @param setting - The chain.
 * @param normalized - Reads a parameter as -1..1 around its default.
 * @returns Root offset and rotation.
 */
export function readInputs(setting: PhysicsSetting, normalized: (id: Id) => number): ChainInput {
  const result: ChainInput = { x: 0, y: 0, angle: 0 };
  for (const input of setting.inputs) {
    const n = inputAmount(input, normalized(input.parameter));
    if (input.type === 'angle') result.angle += scaleToRange(n, setting.angleRange);
    else result[input.type] += scaleToRange(n, setting.positionRange);
  }
  return result;
}

/**
 * Applies an input's weight and reflection.
 *
 * @param input - The input.
 * @param n - The parameter, normalised to -1..1.
 * @returns The weighted amount.
 */
export function inputAmount(input: PhysicsInput, n: number): number {
  return n * (input.weight / 100) * (input.reflect ? -1 : 1);
}

/**
 * Maps -1..1 onto a range around its default.
 *
 * @param n - Normalised amount.
 * @param range - The range.
 * @returns The value, relative to the range's default.
 */
export function scaleToRange(n: number, range: PhysicsRange): number {
  return n >= 0 ? n * (range.maximum - range.default) : n * (range.default - range.minimum);
}

/**
 * Measures the angle from one direction to another.
 *
 * @param from - Starting direction.
 * @param to - Ending direction.
 * @returns Degrees from -180 to 180; positive is clockwise on screen (y down).
 */
export function signedAngle(from: Vec2, to: Vec2): number {
  const cross = from[0] * to[1] - from[1] * to[0];
  const dot = from[0] * to[0] + from[1] * to[1];
  return (Math.atan2(cross, dot) * 180) / Math.PI;
}

/**
 * Clamps to 0..1.
 *
 * @param v - Any number.
 * @returns The clamped number.
 */
export function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

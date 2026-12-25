/**
 * The animator owns a model's parameter values. Each frame it builds them in
 * layers, later layers on top of earlier ones:
 *
 * 1. base: values set by commands, with eased transitions;
 * 2. motions: authored animations such as a wave, fading in and out;
 * 3. expression: the current facial expression, cross-faded on change;
 * 4. gestures and liveliness: built-in nods and tilts, ambient drift and eye
 *    movement, and posture for the conversational state, all added on top;
 * 5. lip-sync: mouth opening from audio or text, or chatter while talking
 *    with neither;
 * 6. physics: hair and accessories swinging in response to the above;
 * 7. idle: breathing and blinking.
 *
 * It also gives part opacities for motions and part switching. It has no
 * browser dependencies.
 *
 * @module
 */
import {
  findGesture,
  GESTURES,
  type GestureInfo,
  isNeutralName,
  resolveExpressionName,
  type AvatarState,
  type BridgeCommand,
} from '@vis-anima/bridge';
import type { Id, Model, ParameterDef } from '@vis-anima/core';
import { GesturePlayer, type MotionChannel } from './gestures.js';
import { Chatter } from './chatter.js';
import { Liveliness } from './liveliness.js';
import {
  constrainParameterValue,
  ExpressionPlayer,
  findExpression,
  findMotion,
  MotionPlayback,
  PartSwitcher,
  PhysicsSimulation,
} from '@vis-anima/core';

/** Conventional parameter ids that commands and idle behaviour drive. */
export const STANDARD_PARAMETERS = {
  /** Head turn left/right. */
  angleX: 'ParamAngleX',
  /** Head tilt up/down. */
  angleY: 'ParamAngleY',
  /** Head roll. */
  angleZ: 'ParamAngleZ',
  /** Body turn left/right. */
  bodyAngleX: 'ParamBodyAngleX',
  /** Body lean forwards/back (or up/down). */
  bodyAngleY: 'ParamBodyAngleY',
  /** Body roll. */
  bodyAngleZ: 'ParamBodyAngleZ',
  /** Eyes left/right. */
  eyeBallX: 'ParamEyeBallX',
  /** Eyes up/down. */
  eyeBallY: 'ParamEyeBallY',
  /** Left eye openness. */
  eyeLOpen: 'ParamEyeLOpen',
  /** Right eye openness. */
  eyeROpen: 'ParamEyeROpen',
  /** Mouth openness. */
  mouthOpen: 'ParamMouthOpenY',
  /** Mouth shape. */
  mouthForm: 'ParamMouthForm',
  /** Left brow height. */
  browLY: 'ParamBrowLY',
  /** Right brow height. */
  browRY: 'ParamBrowRY',
  /** Shoulders up (a shrug) or down. */
  shoulderY: 'ParamShoulderY',
  /** Left animal ear twitch. */
  earL: 'ParamEarL',
  /** Right animal ear twitch. */
  earR: 'ParamEarR',
  /** Animal ears drooping (below 0) or pricked up (above 0). */
  earForm: 'ParamEarForm',
  /** Tail wag, an input to the tail's physics. */
  tailWag: 'ParamTailWag',
  /** The arm on the left of the screen, swinging out (above 0) or in. */
  armL: 'ParamArmLA',
  /** The arm on the right of the screen, swinging out (above 0) or in. */
  armR: 'ParamArmRA',
  /** The left forearm, bending out and up at the elbow (above 0) or in. */
  forearmL: 'ParamForearmL',
  /** The right forearm, bending out and up at the elbow (above 0) or in. */
  forearmR: 'ParamForearmR',
  /** The left hand, turning out at the wrist (above 0) or in. */
  handL: 'ParamHandL',
  /** The right hand, turning out at the wrist (above 0) or in. */
  handR: 'ParamHandR',
  /** Breathing cycle. */
  breath: 'ParamBreath',
} as const satisfies Record<MotionChannel | 'mouthOpen' | 'mouthForm' | 'breath', string>;

/** How long `look_at` takes to turn, in milliseconds. */
export const LOOK_DURATION_MS = 250;
/** Length of one breath, in milliseconds. */
export const BREATH_PERIOD_MS = 3500;
/** Length of one breath in each state: slower and calmer while listening or thinking. */
export const STATE_BREATH_MS: Readonly<Record<AvatarState, number>> = {
  idle: BREATH_PERIOD_MS,
  listening: 4000,
  thinking: 4500,
  talking: 3000,
};
/**
 * How the wait between blinks stretches in each state: people blink less
 * while concentrating and more while talking.
 */
export const STATE_BLINK_SCALE: Readonly<Record<AvatarState, number>> = {
  idle: 1,
  listening: 1.2,
  thinking: 1.5,
  talking: 0.8,
};
/** How quickly the breathing pace follows a change of state, in 1/seconds. */
const BREATH_PACE_RATE = 0.8;
/** Length of one blink, in milliseconds. */
export const BLINK_DURATION_MS = 220;

/** An eased change from one value to another. */
interface Tween {
  /** Starting value. */
  from: number;
  /** Final value. */
  to: number;
  /** Start time in milliseconds. */
  start: number;
  /** Duration in milliseconds. */
  duration: number;
}

/** The parts of a model the animator uses. Only `parameters` is required. */
export type AnimatorModel = Pick<Model, 'parameters'> &
  Partial<Pick<Model, 'expressions' | 'motions' | 'physics' | 'partSwitching' | 'parameterSets'>>;

/** Name of the parameter set listing the eyelid parameters that blinking closes. */
export const EYE_BLINK_SET = 'EyeBlink';
/** Name of the parameter set listing the mouth parameters lip-sync opens. */
export const LIP_SYNC_SET = 'LipSync';
/** Longest frame gap passed to physics, in milliseconds. */
const MAX_FRAME_GAP_MS = 250;

/** Chance that changing expression brings a blink, as faces often change around one. */
export const EXPRESSION_BLINK_CHANCE = 0.5;
/** Chance that a blink is followed by a second one. */
export const DOUBLE_BLINK_CHANCE = 0.15;
/** A glance never brings a blink within this many milliseconds of another. */
export const GAZE_BLINK_GAP_MS = 600;

/** Ear twitch parameters (animal ears), left and right, from 0 (rest) to 1. */
export const EAR_PARAMETERS: readonly Id[] = ['ParamEarL', 'ParamEarR'];
/** How long an ear twitch takes, in milliseconds. */
export const EAR_TWITCH_MS = 280;
/** Average seconds between idle ear twitches, by state: perkier when listening. */
export const EAR_TWITCH_PERIOD: Readonly<Record<AvatarState, number>> = {
  idle: 7,
  listening: 3,
  thinking: 4,
  talking: 5,
};
/** Chance that both ears twitch together. */
export const BOTH_EARS_CHANCE = 0.3;

/** Expressions during which a tail wags gently on its own (lower case). */
export const WAGGING_EXPRESSIONS: readonly string[] = [
  'happy',
  'excited',
  'laughing',
  'joyful',
  'playful',
  'delighted',
];
/** How far a contented tail wags, in half-ranges of `ParamTailWag`. */
export const IDLE_WAG = 0.35;
/** Wags per second of a contented tail. */
export const IDLE_WAG_HZ = 1.3;
/** How quickly the contented wag starts and stops, in 1/seconds. */
const IDLE_WAG_RATE = 1.5;

/** Options for {@link Animator}. */
export interface AnimatorOptions {
  /** Whether idle movement (breathing, blinking, drift, eye movement) starts enabled. Defaults to true. */
  idle?: boolean;
  /** Random number source from 0 to 1, replaceable for tests. Defaults to `Math.random`. */
  random?: () => number;
  /** Whether the mouth babbles while `talking` with no lip-sync. Defaults to true. */
  chatter?: boolean;
}

/** Holds and animates a model's parameter values. */
export class Animator {
  /**
   * When true, breathing, blinking, drift, eye movement and the state's
   * posture are layered over the set values. Gestures play either way.
   */
  idle: boolean;
  /**
   * When true, the mouth babbles while the state is `talking` and nothing
   * else (audio, text speech) is driving it, so an app that only sets the
   * state still gets a talking avatar.
   */
  chatter: boolean;

  readonly #model: AnimatorModel;
  readonly #defs: Map<Id, ParameterDef>;
  readonly #base = new Map<Id, number>();
  readonly #values = new Map<Id, number>();
  readonly #tweens = new Map<Id, Tween>();
  readonly #partOpacity = new Map<Id, number>();
  readonly #random: () => number;
  readonly #expressions = new ExpressionPlayer();
  readonly #gestures = new GesturePlayer();
  readonly #life: Liveliness;
  readonly #chatter: Chatter;
  readonly #physics: PhysicsSimulation | null;
  readonly #parts: PartSwitcher | null;
  readonly #eyeIds: readonly Id[];
  readonly #mouthIds: readonly Id[];
  #motions: MotionPlayback[] = [];
  #lipSync: number | null = null;
  #now = 0;
  #lastUpdate: number | null = null;
  #nextBlink: number;
  #lastBlinkEnd = -Infinity;
  #doubled = false;
  /** The model's ear twitch parameters. */
  readonly #earIds: readonly Id[];
  #nextTwitch: number | null = null;
  #twitching: readonly Id[] = [];
  /** How much the contented wag is showing, from 0 to 1. */
  #wag = 0;
  /** Whether a change of face asked for a blink. */
  #faceBlink = false;
  /** Breaths taken so far (the fraction is how far into this one). */
  #breaths: number | null = null;
  #breathPeriod = BREATH_PERIOD_MS;
  #lastIdle: number | null = null;

  /**
   * Creates an animator with every parameter at its default.
   *
   * @param model - The model, or just its parameter list.
   * @param options - Idle and randomness options.
   */
  constructor(model: AnimatorModel | readonly ParameterDef[], options: AnimatorOptions = {}) {
    this.#model = isParameterList(model) ? { parameters: [...model] } : model;
    const { parameters } = this.#model;
    this.#defs = new Map(parameters.map((p) => [p.id, p]));
    for (const p of parameters) {
      this.#base.set(p.id, p.default);
      this.#values.set(p.id, p.default);
    }
    this.idle = options.idle ?? true;
    this.#random = options.random ?? Math.random;
    this.#life = new Liveliness(this.#random);
    this.#nextBlink = this.#blinkDelay();
    this.chatter = options.chatter ?? true;
    this.#chatter = new Chatter(this.#random);
    this.#physics = this.#model.physics
      ? new PhysicsSimulation(this.#model.physics, parameters)
      : null;
    this.#parts = this.#model.partSwitching ? new PartSwitcher(this.#model.partSwitching) : null;
    /**
     * Looks up a parameter set by name.
     *
     * @param name - Set name.
     * @returns Its ids, or undefined.
     */
    const set = (name: string) =>
      this.#model.parameterSets?.find((s) => s.name.toLowerCase() === name.toLowerCase())?.ids;
    const P = STANDARD_PARAMETERS;
    this.#eyeIds = set(EYE_BLINK_SET) ?? [P.eyeLOpen, P.eyeROpen];
    this.#mouthIds = set(LIP_SYNC_SET) ?? [P.mouthOpen];
    this.#earIds = EAR_PARAMETERS.filter((id) => this.#defs.has(id));
  }

  /**
   * Names of the model's expressions.
   *
   * @returns Expression names.
   */
  get expressionNames(): string[] {
    return (this.#model.expressions ?? []).map((e) => e.name);
  }

  /**
   * Ids of the model's parameters.
   *
   * @returns Parameter ids.
   */
  get parameterIds(): string[] {
    return [...this.#defs.keys()];
  }

  /**
   * Names of the model's motions.
   *
   * @returns Motion names.
   */
  get motionNames(): string[] {
    return (this.#model.motions ?? []).map((m) => m.name);
  }

  /**
   * The conversational state.
   *
   * @returns The state most recently set; `idle` at first.
   */
  get state(): AvatarState {
    return this.#life.state;
  }

  /**
   * Changes the conversational state, which sets the posture, gaze and how
   * lively the idle movement is. Cross-fades over about half a second.
   *
   * @param state - The new state.
   */
  setState(state: AvatarState): void {
    this.#life.setState(state);
  }

  /**
   * Switches to a named expression.
   *
   * @param name - Expression name; `neutral` (or an empty string, or a word
   *   such as `calm` the model has no expression for) clears the expression. A name the model lacks falls back to a synonym it has
   *   (`concerned` to `worried` or `sad`), see `EXPRESSION_SYNONYMS`.
   * @param durationMs - Cross-fade time; omitted uses the expression's own fades.
   * @param intensity - Strength from 0 to 1; defaults to 1.
   * @returns False when the model has no expression of that name or a synonym.
   */
  setExpression(name: string, durationMs?: number, intensity = 1): boolean {
    const fade = durationMs === undefined ? undefined : durationMs / 1000;
    const expressions = this.#model.expressions ?? [];
    const resolved = resolveExpressionName(name, this.expressionNames);
    if (resolved === undefined && isNeutralName(name)) {
      this.#changingFace(null);
      this.#expressions.set(null, this.#now / 1000, fade);
      return true;
    }
    const expression = findExpression(expressions, resolved ?? name);
    if (!expression) return false;
    this.#changingFace(expression.name);
    this.#expressions.set(expression, this.#now / 1000, fade, intensity);
    return true;
  }

  /**
   * Notes a change of face, which often comes with a blink.
   *
   * @param next - The new expression's name, or null for neutral.
   */
  #changingFace(next: string | null): void {
    const current = this.#expressions.current?.name ?? null;
    if (current !== next && this.#random() < EXPRESSION_BLINK_CHANCE) this.#faceBlink = true;
  }

  /**
   * Plays a named motion, fading out any motion already playing. When the
   * model has no motion of that name, plays the built-in gesture of that name
   * (such as `nod`) instead, on top of whatever is playing.
   *
   * @param name - Motion name, `group:name`, a group name (plays its first motion), or a gesture.
   * @param loop - Overrides the motion's own looping. Gestures never loop.
   * @returns False when there is no such motion or gesture.
   */
  playMotion(name: string, loop?: boolean): boolean {
    const motion = findMotion(this.#model.motions ?? [], name);
    if (!motion) {
      const gesture = findGesture(name);
      if (!gesture) return false;
      // A gesture that needs arms (or ears, or a tail) the model lacks is not done.
      const needs = (GESTURES as readonly GestureInfo[]).find((g) => g.name === gesture)?.needs;
      if (needs && !needs.some((id) => this.#defs.has(id))) return false;
      this.#gestures.play(gesture, this.#now / 1000);
      return true;
    }
    const now = this.#now / 1000;
    this.stopMotions();
    this.#motions.push(new MotionPlayback(motion, now, loop === undefined ? {} : { loop }));
    return true;
  }

  /** Fades out every playing motion. */
  stopMotions(): void {
    for (const m of this.#motions) m.stop(this.#now / 1000);
  }

  /**
   * Shows a part from a part switching group, hiding the others in its group.
   *
   * @param part - Part id.
   * @returns False when the part is in no group.
   */
  showPart(part: Id): boolean {
    return this.#parts?.show(part, this.#now / 1000) ?? false;
  }

  /**
   * Drives the mouth from lip-sync, overriding motions and expressions.
   *
   * @param open - How open the mouth is, from 0 to 1, or null to hand the mouth back.
   */
  setLipSync(open: number | null): void {
    this.#lipSync = open === null ? null : Math.min(1, Math.max(0, open));
  }

  /**
   * Gets a part's opacity multiplier from motions and part switching, as of the last update.
   *
   * @param part - Part id.
   * @returns From 0 to 1.
   */
  partOpacity(part: Id): number {
    return this.#partOpacity.get(part) ?? 1;
  }

  /**
   * Sets a parameter, optionally easing to it.
   *
   * @param id - Parameter id. Unknown ids are ignored.
   * @param value - Target value; constrained to the parameter's range.
   * @param durationMs - Ease time; 0 for instant.
   */
  setParameter(id: Id, value: number, durationMs = 0): void {
    const def = this.#defs.get(id);
    if (!def) return;
    const to = constrainParameterValue(def, value);
    if (durationMs > 0) {
      this.#tweens.set(id, {
        from: this.#base.get(id) ?? def.default,
        to,
        start: this.#now,
        duration: durationMs,
      });
    } else {
      this.#tweens.delete(id);
      this.#base.set(id, to);
    }
  }

  /**
   * Applies a bridge command.
   *
   * @param command - The validated command.
   * @returns False when the model has nothing to act on, such as an
   *   expression or motion it does not have.
   */
  apply(command: BridgeCommand): boolean {
    const P = STANDARD_PARAMETERS;
    switch (command.type) {
      case 'set_parameters':
        for (const [id, v] of Object.entries(command.values))
          this.setParameter(id, v, command.durationMs ?? 0);
        return true;
      case 'look_at':
        this.#setScaled(P.angleX, command.x, LOOK_DURATION_MS);
        this.#setScaled(P.angleY, command.y, LOOK_DURATION_MS);
        this.#setScaled(P.bodyAngleX, command.x * 0.5, LOOK_DURATION_MS);
        this.#setScaled(P.eyeBallX, command.x, LOOK_DURATION_MS / 2);
        this.#setScaled(P.eyeBallY, command.y, LOOK_DURATION_MS / 2);
        return true;
      case 'set_mouth':
        this.setParameter(P.mouthOpen, command.open);
        if (command.form !== undefined) this.setParameter(P.mouthForm, command.form);
        return true;
      case 'set_expression':
        return this.setExpression(command.name, command.durationMs, command.intensity);
      case 'play_motion':
        return this.playMotion(command.name, command.loop);
      case 'set_state':
        this.setState(command.state);
        return true;
    }
  }

  /**
   * Advances to a point in time and computes the current values.
   *
   * @param timeMs - Current time in milliseconds (any steadily increasing clock).
   */
  update(timeMs: number): void {
    const gap =
      this.#lastUpdate === null ? 0 : Math.min(MAX_FRAME_GAP_MS, timeMs - this.#lastUpdate);
    this.#lastUpdate = timeMs;
    this.#now = timeMs;
    const seconds = timeMs / 1000;
    /**
     * Reads a layered value.
     *
     * @param id - Parameter id.
     * @returns The value so far this frame.
     */
    const get = (id: Id) => this.#values.get(id) ?? 0;
    /**
     * Writes a parameter of this model; unknown ids are ignored.
     *
     * @param id - Parameter id.
     * @param value - New value.
     */
    const set = (id: Id, value: number) => {
      if (this.#values.has(id)) this.#values.set(id, value);
    };

    // 1. Base values.
    for (const [id, t] of this.#tweens) {
      const k = Math.min(1, (timeMs - t.start) / t.duration);
      this.#base.set(id, t.from + (t.to - t.from) * easeInOut(k));
      if (k >= 1) this.#tweens.delete(id);
    }
    for (const [id, v] of this.#base) this.#values.set(id, v);

    // 2. Motions, and part opacity from them and from part switching.
    this.#partOpacity.clear();
    if (this.#parts) {
      for (const part of this.#model.partSwitching?.groups.flatMap((g) => g.entries) ?? []) {
        for (const id of [part.part, ...part.linked])
          this.#partOpacity.set(id, this.#parts.opacityOf(id, seconds));
      }
    }
    this.#motions = this.#motions.filter((m) => !m.isFinished(seconds));
    for (const playback of this.#motions) {
      playback.sample(seconds, (target, id, value, weight) => {
        if (target === 'parameter') {
          const current = get(id);
          set(id, current + (value - current) * weight);
        } else {
          const current = this.#partOpacity.get(id) ?? 1;
          this.#partOpacity.set(id, current + (value - current) * weight);
        }
      });
    }

    // 3. Expression.
    this.#expressions.apply(seconds, get, set);

    // 4. Gestures and liveliness, as offsets in half-ranges of each parameter.
    /**
     * Adds an offset to a standard parameter.
     *
     * @param channel - Which parameter.
     * @param amount - Offset in half-ranges.
     */
    const offset = (channel: MotionChannel, amount: number) => {
      const id = STANDARD_PARAMETERS[channel];
      const def = this.#defs.get(id);
      if (def) set(id, get(id) + (amount * (def.max - def.min)) / 2);
    };
    this.#gestures.apply(seconds, offset);
    if (this.#defs.has(STANDARD_PARAMETERS.tailWag)) this.#contentedWag(seconds, gap, offset);
    // Lip-sync, or chatter when talking with nothing to follow.
    const chatter = this.#chatter.update(
      seconds,
      this.chatter && this.#lipSync === null && this.state === 'talking',
    );
    const mouth = this.#lipSync ?? (chatter > 0 ? chatter : null);
    if (this.idle) this.#life.update(seconds, mouth ?? 0, offset);

    // 5. Lip-sync.
    if (mouth !== null) {
      for (const id of this.#mouthIds) {
        const def = this.#defs.get(id);
        if (def) set(id, def.min + (def.max - def.min) * mouth);
      }
    }

    for (const [id, def] of this.#defs) set(id, constrainParameterValue(def, get(id)));

    // 6. Physics.
    this.#physics?.update(gap / 1000, get, set);

    // 7. Idle.
    if (this.idle) this.#applyIdle(timeMs);
  }

  /**
   * Gets a parameter's current value, as of the last {@link Animator.update}.
   *
   * @param id - Parameter id.
   * @returns The value, or 0 for an unknown parameter.
   */
  valueOf(id: Id): number {
    return this.#values.get(id) ?? 0;
  }

  /**
   * Sets a parameter from a -1..1 amount scaled to its range around the default.
   *
   * @param id - Parameter id.
   * @param amount - From -1 (minimum) to 1 (maximum).
   * @param durationMs - Ease time.
   */
  #setScaled(id: Id, amount: number, durationMs: number): void {
    const def = this.#defs.get(id);
    if (!def) return;
    const span = amount >= 0 ? def.max - def.default : def.default - def.min;
    this.setParameter(id, def.default + amount * span, durationMs);
  }

  /**
   * Layers breathing and blinking over the current values.
   *
   * @param timeMs - Current time.
   */
  #applyIdle(timeMs: number): void {
    const P = STANDARD_PARAMETERS;
    const last = this.#lastIdle;
    this.#lastIdle = timeMs;
    const breath = this.#defs.get(P.breath);
    if (breath) {
      // The pace eases towards the state's, and the cycle carries on from
      // where it was, so a change of pace never makes the chest jump.
      const step = last === null ? 0 : Math.max(0, timeMs - last);
      const target = STATE_BREATH_MS[this.state];
      this.#breathPeriod +=
        (target - this.#breathPeriod) * (1 - Math.exp((-BREATH_PACE_RATE * step) / 1000));
      this.#breaths =
        this.#breaths === null
          ? timeMs / this.#breathPeriod
          : this.#breaths + step / this.#breathPeriod;
      const phase = (1 - Math.cos(2 * Math.PI * this.#breaths)) / 2;
      this.#values.set(P.breath, breath.min + (breath.max - breath.min) * phase);
    }

    // A long glance away brings the next blink forward, unless one has
    // just happened or is about to.
    const gazeCue = this.#life.takeBlinkCue();
    const faceCue = this.#faceBlink;
    this.#faceBlink = false;
    if (
      (gazeCue || faceCue) &&
      timeMs - this.#lastBlinkEnd > GAZE_BLINK_GAP_MS &&
      this.#nextBlink - timeMs > GAZE_BLINK_GAP_MS
    )
      this.#nextBlink = timeMs;
    if (timeMs >= this.#nextBlink + BLINK_DURATION_MS) {
      this.#lastBlinkEnd = timeMs;
      // Now and then blink twice in a row, as people do.
      const again = !this.#doubled && this.#random() < DOUBLE_BLINK_CHANCE;
      this.#doubled = again;
      this.#nextBlink = timeMs + (again ? BLINK_DURATION_MS * 0.6 : this.#blinkDelay());
    }
    const k = (timeMs - this.#nextBlink) / BLINK_DURATION_MS;
    if (k >= 0 && k < 1) {
      const openness = Math.abs(1 - 2 * k); // 1 → 0 → 1
      for (const id of this.#eyeIds) {
        if (this.#values.has(id)) this.#values.set(id, (this.#values.get(id) ?? 1) * openness);
      }
    }
    if (this.#earIds.length > 0) this.#twitchEars(timeMs);
  }

  /**
   * Wags the tail gently while a happy expression shows (and idle movement is on).
   *
   * @param seconds - Current time in seconds.
   * @param gapMs - Milliseconds since the last update.
   * @param offset - Adds an offset to a channel.
   */
  #contentedWag(
    seconds: number,
    gapMs: number,
    offset: (channel: MotionChannel, amount: number) => void,
  ): void {
    const name = this.#expressions.current?.name.toLowerCase();
    const target = this.idle && name !== undefined && WAGGING_EXPRESSIONS.includes(name) ? 1 : 0;
    this.#wag += (target - this.#wag) * (1 - Math.exp((-IDLE_WAG_RATE * gapMs) / 1000));
    if (this.#wag > 0.001)
      offset('tailWag', this.#wag * IDLE_WAG * Math.sin(2 * Math.PI * IDLE_WAG_HZ * seconds));
  }

  /**
   * Now and then flicks an animal ear (or both), as animals do.
   *
   * @param timeMs - Current time in milliseconds.
   */
  #twitchEars(timeMs: number): void {
    const period = EAR_TWITCH_PERIOD[this.state] * 1000;
    // Choose the ears and the time of the next twitch once the last is over.
    if (this.#nextTwitch === null || timeMs >= this.#nextTwitch + EAR_TWITCH_MS) {
      const both = this.#random() < BOTH_EARS_CHANCE;
      const one = this.#earIds[Math.floor(this.#random() * this.#earIds.length)] as Id;
      this.#twitching = both ? this.#earIds : [one];
      this.#nextTwitch = timeMs + period * (0.5 + this.#random());
    }
    const k = (timeMs - this.#nextTwitch) / EAR_TWITCH_MS;
    if (k < 0 || k >= 1) return;
    // A quick flick out, then a slower return.
    const amount = k < 0.25 ? k / 0.25 : 1 - easeInOut((k - 0.25) / 0.75);
    for (const id of this.#twitching) {
      const def = this.#defs.get(id);
      if (!def) continue;
      const value = Math.max(this.#values.get(id) ?? 0, def.min + (def.max - def.min) * amount);
      this.#values.set(id, Math.min(def.max, value));
    }
  }

  /**
   * Picks the wait until the next blink.
   *
   * @returns A delay from now, in milliseconds: between 2.5 and 6 seconds
   *   when idle, scaled by {@link STATE_BLINK_SCALE}.
   */
  #blinkDelay(): number {
    return (2500 + this.#random() * 3500) * STATE_BLINK_SCALE[this.state];
  }
}

/**
 * Tells a bare parameter list from a model.
 *
 * @param value - What the animator was given.
 * @returns True for a parameter list.
 */
export function isParameterList(
  value: AnimatorModel | readonly ParameterDef[],
): value is readonly ParameterDef[] {
  return Array.isArray(value);
}

/**
 * Smoothstep easing.
 *
 * @param t - Progress from 0 to 1.
 * @returns Eased progress from 0 to 1.
 */
export function easeInOut(t: number): number {
  return t * t * (3 - 2 * t);
}

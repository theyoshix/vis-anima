/**
 * Liveliness: the small, never-repeating movement that keeps an avatar from
 * looking like a statue between commands. The head and body drift, the eyes
 * dart about, and the posture follows the conversation:
 *
 * - `idle`: relaxed drift and wandering eyes;
 * - `listening`: steadier, head slightly tilted, eyes on the viewer, ears up;
 * - `thinking`: looks up and away, brows raised, little movement;
 * - `talking`: livelier head movement, plus a bob that follows the voice.
 *
 * States cross-fade, so switching is never abrupt. Offsets are in half-ranges
 * of each parameter, like gestures. No browser dependencies; randomness comes
 * from an injectable source so tests are repeatable.
 *
 * @module
 */
import type { AvatarState } from '@vis-anima/bridge';
import type { ChannelSink, MotionChannel } from './gestures.js';

/** How one state moves. */
export interface StateProfile {
  /** Size of the head and body drift, as a multiplier. */
  drift: number;
  /** Average seconds between drift targets. */
  driftPeriod: number;
  /** Held posture offsets. */
  pose: Partial<Record<MotionChannel, number>>;
  /** Where the eyes rest, from -1 to 1 on each axis. */
  gaze: readonly [x: number, y: number];
  /** How far the eyes dart from the resting point. */
  saccade: number;
  /** Average seconds between eye movements. */
  saccadePeriod: number;
}

/** The movement of each state. */
export const STATE_PROFILES: Readonly<Record<AvatarState, StateProfile>> = {
  idle: { drift: 1, driftPeriod: 3.2, pose: {}, gaze: [0, 0], saccade: 0.35, saccadePeriod: 1.6 },
  listening: {
    drift: 0.5,
    driftPeriod: 4,
    // Ears (on models with animal ears) prick up towards the speaker.
    pose: { angleZ: 0.12, angleY: -0.05, bodyAngleY: 0.1, earForm: 0.35 },
    gaze: [0, 0],
    saccade: 0.12,
    saccadePeriod: 2.2,
  },
  thinking: {
    drift: 0.35,
    driftPeriod: 4.5,
    // Less than it looks: the head also follows the eyes (HEAD_FOLLOWS_EYES).
    pose: { angleX: 0.08, angleY: 0.15, angleZ: -0.1, browLY: 0.35, browRY: 0.2 },
    gaze: [0.55, 0.65],
    saccade: 0.15,
    saccadePeriod: 1.2,
  },
  talking: {
    drift: 1.6,
    driftPeriod: 1.6,
    pose: {},
    gaze: [0, 0],
    saccade: 0.18,
    saccadePeriod: 1.4,
  },
};

/** How far each drifting channel moves at a drift of 1, in half-ranges. */
export const DRIFT_SCALE: Readonly<Partial<Record<MotionChannel, number>>> = {
  angleX: 0.22,
  angleY: 0.14,
  angleZ: 0.14,
  bodyAngleX: 0.12,
  // A slow shift of weight from one hip to the other.
  bodyAngleZ: 0.1,
  // The arms never hang quite still, and talking livens them up (the
  // talking state drifts faster and further): small, unhurried gestures.
  armL: 0.05,
  armR: 0.05,
  forearmL: 0.12,
  forearmR: 0.12,
  handL: 0.15,
  handR: 0.15,
};
/** How far the head nods with the voice at full loudness, in half-ranges. */
export const SPEECH_BOB = 0.12;
/** How quickly states cross-fade, in 1/seconds. */
export const STATE_RATE = 2.5;
/** How far the brows lift on a stressed syllable, in half-ranges. */
export const SPEECH_BROW = 0.25;
/** A gaze jump at least this long (in -1..1 units) may bring a blink with it. */
export const GAZE_BLINK_DISTANCE = 0.5;
/** Chance that a long gaze jump brings a blink, as people blink when they look away. */
export const GAZE_BLINK_CHANCE = 0.6;
/** Chance that an idle eye movement is a longer glance away, as at something in the room. */
export const GLANCE_CHANCE = 0.12;
/** How far a glance away goes, least and most (in -1..1 units). */
export const GLANCE_DISTANCE: readonly [min: number, max: number] = [0.55, 0.85];
/** How long a glance away lasts, least and most, in seconds. */
export const GLANCE_SECONDS: readonly [min: number, max: number] = [1, 2.2];
/** How far the head turns after the eyes, as a fraction of the eyes' offset (in half-ranges). */
export const HEAD_FOLLOWS_EYES = 0.25;
/** How quickly the head catches up with the eyes, in 1/seconds: much slower than they move. */
export const HEAD_FOLLOW_RATE = 3;
/** How quickly the eyes reach a new target, in 1/seconds. */
export const SACCADE_RATE = 30;

/**
 * A state's movement mirrored to one side.
 *
 * @param profile - The movement, as for looking right.
 * @param side - 1 for as it is, -1 for mirrored.
 * @returns The movement for that side.
 */
export function sided(profile: StateProfile, side: number): StateProfile {
  if (side === 1) return profile;
  const pose: Partial<Record<MotionChannel, number>> = { ...profile.pose };
  for (const channel of ['angleX', 'angleZ', 'bodyAngleX', 'bodyAngleZ'] as const)
    if (pose[channel] !== undefined) pose[channel] = -(pose[channel] as number);
  // Raise the brow on the side looked towards.
  const { browLY, browRY } = profile.pose;
  delete pose.browLY;
  delete pose.browRY;
  if (browRY !== undefined) pose.browLY = browRY;
  if (browLY !== undefined) pose.browRY = browLY;
  return { ...profile, pose, gaze: [-profile.gaze[0], profile.gaze[1]] };
}

/**
 * A value in a range.
 *
 * @param range - Least and most.
 * @param t - From 0 to 1.
 * @returns The value that far along.
 */
export function pick(range: readonly [number, number], t: number): number {
  return range[0] + (range[1] - range[0]) * t;
}

/** One drifting value: eases from its last target to a new random one. */
export interface DriftChannel {
  /** Value it is leaving. */
  from: number;
  /** Value it is heading to, from -1 to 1. */
  to: number;
  /** When it left, in seconds. */
  start: number;
  /** How long the move takes, in seconds. */
  duration: number;
}

/** Produces the ambient movement for the current state. */
export class Liveliness {
  readonly #random: () => number;
  #state: AvatarState = 'idle';
  readonly #weights = new Map<AvatarState, number>([['idle', 1]]);
  readonly #drift = new Map<MotionChannel, DriftChannel>();
  #eyes: [number, number] = [0, 0];
  #eyeTarget: [number, number] = [0, 0];
  #nextSaccade = 0;
  #voice = 0;
  #voiceLevel = 0;
  #blinkCue = false;
  /** Whether the eyes are off on a glance away. */
  #glancing = false;
  /** 1 to look to the right while thinking, -1 to the left. */
  #thinkSide = 1;
  /** Where the head has turned towards, following the eyes. */
  #head: [number, number] = [0, 0];
  #last: number | null = null;

  /**
   * Creates the layer in the `idle` state.
   *
   * @param random - Random number source from 0 to 1.
   */
  constructor(random: () => number = Math.random) {
    this.#random = random;
  }

  /**
   * The current state.
   *
   * @returns The state most recently set.
   */
  get state(): AvatarState {
    return this.#state;
  }

  /**
   * Changes state; the old state's posture fades out over about half a second.
   * A state that looks somewhere quite different may bring a blink.
   *
   * @param state - The new state.
   */
  setState(state: AvatarState): void {
    // Looking somewhere quite different (up and away to think, say) often
    // comes with a blink.
    const [gx, gy] = STATE_PROFILES[state].gaze;
    const away = Math.hypot(gx - this.#eyes[0], gy - this.#eyes[1]);
    if (state !== this.#state && away >= GAZE_BLINK_DISTANCE && this.#random() < GAZE_BLINK_CHANCE)
      this.#blinkCue = true;
    // Which way to look while thinking: either side, chosen afresh each time.
    if (state === 'thinking' && this.#state !== 'thinking')
      this.#thinkSide = this.#random() < 0.5 ? -1 : 1;
    this.#state = state;
    this.#glancing = false;
    this.#nextSaccade = 0; // look somewhere fitting straight away
  }

  /**
   * Gives this frame's offsets.
   *
   * @param time - The current time in seconds.
   * @param voice - Mouth opening from speech, 0 to 1 (0 when silent).
   * @param sink - Receives each offset.
   */
  update(time: number, voice: number, sink: ChannelSink): void {
    const dt = this.#last === null ? 0 : Math.min(0.25, Math.max(0, time - this.#last));
    this.#last = time;
    const profile = this.#blendProfiles(dt);

    // Head and body drift.
    for (const [channel, scale] of Object.entries(DRIFT_SCALE) as [MotionChannel, number][]) {
      sink(channel, this.#driftValue(channel, time, profile.driftPeriod) * scale * profile.drift);
    }
    // Held posture.
    for (const [channel, amount] of Object.entries(profile.pose) as [MotionChannel, number][])
      sink(channel, amount);

    // Eyes: jump to a new point now and then, quickly.
    if (time >= this.#nextSaccade) {
      const before = this.#eyeTarget;
      // Now and then, when idle, a longer look off to one side, and back.
      const glance = this.#state === 'idle' && !this.#glancing && this.#random() < GLANCE_CHANCE;
      this.#glancing = glance;
      if (glance) {
        const side = this.#random() < 0.5 ? -1 : 1;
        const far = pick(GLANCE_DISTANCE, this.#random());
        this.#eyeTarget = [side * far, (this.#random() * 2 - 1) * 0.3];
      } else {
        this.#eyeTarget = [
          profile.gaze[0] + (this.#random() * 2 - 1) * profile.saccade,
          profile.gaze[1] + (this.#random() * 2 - 1) * profile.saccade * 0.6,
        ];
      }
      const jump = Math.hypot(this.#eyeTarget[0] - before[0], this.#eyeTarget[1] - before[1]);
      if (jump >= GAZE_BLINK_DISTANCE && this.#random() < GAZE_BLINK_CHANCE) this.#blinkCue = true;
      this.#nextSaccade =
        time +
        (glance
          ? pick(GLANCE_SECONDS, this.#random())
          : profile.saccadePeriod * (0.4 + this.#random() * 1.2));
    }
    const k = 1 - Math.exp(-SACCADE_RATE * dt);
    this.#eyes = [
      this.#eyes[0] + (this.#eyeTarget[0] - this.#eyes[0]) * (dt === 0 ? 1 : k),
      this.#eyes[1] + (this.#eyeTarget[1] - this.#eyes[1]) * (dt === 0 ? 1 : k),
    ];
    sink('eyeBallX', this.#eyes[0]);
    sink('eyeBallY', this.#eyes[1]);
    // The head turns a little after the eyes, as it does in people.
    const h = dt === 0 ? 1 : 1 - Math.exp(-HEAD_FOLLOW_RATE * dt);
    this.#head = [
      this.#head[0] + (this.#eyes[0] - this.#head[0]) * h,
      this.#head[1] + (this.#eyes[1] - this.#head[1]) * h,
    ];
    sink('angleX', this.#head[0] * HEAD_FOLLOWS_EYES);
    sink('angleY', this.#head[1] * HEAD_FOLLOWS_EYES * 0.6);

    // A nod that follows the voice, smoothed so syllables don't jitter.
    this.#voice += (voice - this.#voice) * (1 - Math.exp(-8 * dt));
    if (this.#voice > 0.001) sink('angleY', -this.#voice * SPEECH_BOB);
    // The brows lift on stressed syllables: when the voice rises above its
    // running level.
    this.#voiceLevel += (this.#voice - this.#voiceLevel) * (1 - Math.exp(-1.5 * dt));
    const stress = Math.min(1, Math.max(0, (this.#voice - this.#voiceLevel) * 2.5));
    if (stress > 0.001) {
      sink('browLY', stress * SPEECH_BROW);
      sink('browRY', stress * SPEECH_BROW);
    }
  }

  /**
   * Whether a long gaze jump asked for a blink since the last call; asking
   * clears it.
   *
   * @returns True once per such jump.
   */
  takeBlinkCue(): boolean {
    const cue = this.#blinkCue;
    this.#blinkCue = false;
    return cue;
  }

  /**
   * Moves the state weights towards the current state and mixes their profiles.
   *
   * @param dt - Seconds since the last frame.
   * @returns The mixed profile.
   */
  #blendProfiles(dt: number): StateProfile {
    const k = 1 - Math.exp(-STATE_RATE * dt);
    for (const state of Object.keys(STATE_PROFILES) as AvatarState[]) {
      const w = this.#weights.get(state) ?? 0;
      const target = state === this.#state ? 1 : 0;
      this.#weights.set(state, dt === 0 && w === 0 ? 0 : w + (target - w) * k);
    }
    let total = 0;
    for (const w of this.#weights.values()) total += w;
    if (total <= 0) {
      this.#weights.set(this.#state, 1);
      total = 1;
    }
    const mixed: StateProfile = {
      drift: 0,
      driftPeriod: 0,
      pose: {},
      gaze: [0, 0],
      saccade: 0,
      saccadePeriod: 0,
    };
    const gaze: [number, number] = [0, 0];
    for (const [state, raw] of this.#weights) {
      const w = raw / total;
      if (w <= 0) continue;
      const p =
        state === 'thinking'
          ? sided(STATE_PROFILES[state], this.#thinkSide)
          : STATE_PROFILES[state];
      mixed.drift += p.drift * w;
      mixed.driftPeriod += p.driftPeriod * w;
      mixed.saccade += p.saccade * w;
      mixed.saccadePeriod += p.saccadePeriod * w;
      gaze[0] += p.gaze[0] * w;
      gaze[1] += p.gaze[1] * w;
      for (const [channel, amount] of Object.entries(p.pose) as [MotionChannel, number][])
        mixed.pose[channel] = (mixed.pose[channel] ?? 0) + amount * w;
    }
    mixed.gaze = gaze;
    return mixed;
  }

  /**
   * Reads a drifting channel, picking a new target when it arrives.
   *
   * @param channel - Which channel.
   * @param time - The current time in seconds.
   * @param period - Average seconds per move.
   * @returns The value, from -1 to 1.
   */
  #driftValue(channel: MotionChannel, time: number, period: number): number {
    let d = this.#drift.get(channel);
    if (!d || time >= d.start + d.duration) {
      const from = d ? d.to : 0;
      d = {
        from,
        to: this.#random() * 2 - 1,
        start: time,
        duration: period * (0.6 + this.#random() * 0.8),
      };
      this.#drift.set(channel, d);
    }
    const t = Math.min(1, (time - d.start) / d.duration);
    return d.from + (d.to - d.from) * (t * t * (3 - 2 * t));
  }
}

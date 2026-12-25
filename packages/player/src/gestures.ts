/**
 * Built-in gestures: short movements (nod, head shake, tilt, wave…) that
 * every model can do without authored motions, because they only move the
 * standard head, body, shoulder, arm, eye and brow parameters. A model's own motion of the
 * same name takes precedence.
 *
 * Gestures add offsets on top of whatever else is going on, so a nod while
 * looking left still looks left. Offsets are in units of half the
 * parameter's range: 1 moves a -30..30 head angle by 30.
 *
 * No browser dependencies.
 *
 * @module
 */
import type { GestureName } from '@vis-anima/bridge';
import { fadeEase } from '@vis-anima/core';

/** Parameters a gesture or the liveliness layer can move, by role. */
export type MotionChannel =
  | 'angleX'
  | 'angleY'
  | 'angleZ'
  | 'bodyAngleX'
  | 'bodyAngleY'
  | 'bodyAngleZ'
  | 'eyeBallX'
  | 'eyeBallY'
  | 'eyeLOpen'
  | 'eyeROpen'
  | 'browLY'
  | 'browRY'
  | 'shoulderY'
  | 'earL'
  | 'earR'
  | 'earForm'
  | 'tailWag'
  | 'armL'
  | 'armR'
  | 'forearmL'
  | 'forearmR'
  | 'handL'
  | 'handR';

/** A key in a gesture track: seconds from the start, and offset in half-ranges. */
export type GestureKey = readonly [time: number, amount: number];

/** A built-in gesture's movement. */
export interface GestureShape {
  /** Length in seconds. */
  duration: number;
  /** Offset keys per channel; each track starts and ends at 0. */
  tracks: Partial<Record<MotionChannel, readonly GestureKey[]>>;
}

/**
 * The same track for both eyes, for gestures that widen or narrow them.
 *
 * @param keys - The track.
 * @returns Tracks for the left and right eye.
 */
export const EYES = (keys: readonly GestureKey[]) => ({ eyeLOpen: keys, eyeROpen: keys });
/**
 * The same track for both brows, for gestures that raise or lower them.
 *
 * @param keys - The track.
 * @returns Tracks for the left and right brow.
 */
export const BROWS = (keys: readonly GestureKey[]) => ({ browLY: keys, browRY: keys });

/**
 * The same track for both arms (or forearms, or hands), which move
 * mirror-wise: positive is outwards on each side.
 *
 * @param part - Which part of the arm.
 * @param keys - The track.
 * @returns Tracks for the left and right one.
 */
export const BOTH = (
  part: 'arm' | 'forearm' | 'hand',
  keys: readonly GestureKey[],
): Partial<Record<MotionChannel, readonly GestureKey[]>> => ({
  [`${part}L`]: keys,
  [`${part}R`]: keys,
});

/** The movement of each built-in gesture. */
export const GESTURE_SHAPES: Readonly<Record<GestureName, GestureShape>> = {
  nod: {
    duration: 0.9,
    tracks: {
      angleY: [
        [0, 0],
        [0.15, -0.45],
        [0.35, 0.1],
        [0.52, -0.3],
        [0.7, 0.05],
        [0.9, 0],
      ],
    },
  },
  shake: {
    duration: 1.1,
    tracks: {
      angleX: [
        [0, 0],
        [0.16, -0.4],
        [0.4, 0.4],
        [0.64, -0.35],
        [0.86, 0.2],
        [1.1, 0],
      ],
      bodyAngleX: [
        [0, 0],
        [0.3, -0.08],
        [0.6, 0.08],
        [1.1, 0],
      ],
    },
  },
  tilt: {
    duration: 1.8,
    tracks: {
      angleZ: [
        [0, 0],
        [0.35, 0.55],
        [1.3, 0.5],
        [1.8, 0],
      ],
      angleX: [
        [0, 0],
        [0.35, 0.15],
        [1.3, 0.15],
        [1.8, 0],
      ],
      ...BROWS([
        [0, 0],
        [0.3, 0.5],
        [1.3, 0.5],
        [1.8, 0],
      ]),
    },
  },
  bounce: {
    duration: 0.75,
    tracks: {
      bodyAngleY: [
        [0, 0],
        [0.14, 0.55],
        [0.3, -0.2],
        [0.46, 0.4],
        [0.75, 0],
      ],
      angleY: [
        [0, 0],
        [0.16, 0.3],
        [0.34, -0.1],
        [0.5, 0.2],
        [0.75, 0],
      ],
      ...BOTH('arm', [
        [0, 0],
        [0.16, 0.25],
        [0.34, -0.05],
        [0.5, 0.15],
        [0.75, 0],
      ]),
    },
  },
  sigh: {
    duration: 2.2,
    tracks: {
      angleY: [
        [0, 0],
        [0.6, 0.2],
        [1.3, -0.45],
        [2.2, 0],
      ],
      bodyAngleY: [
        [0, 0],
        [0.6, 0.25],
        [1.3, -0.35],
        [2.2, 0],
      ],
      // The shoulders rise with the breath in and drop with the breath out.
      shoulderY: [
        [0, 0],
        [0.6, 0.35],
        [1.3, -0.3],
        [2.2, 0],
      ],
      ...EYES([
        [0, 0],
        [0.7, 0],
        [1.1, -0.8],
        [1.8, -0.8],
        [2.2, 0],
      ]),
      ...BROWS([
        [0, 0],
        [1.1, -0.4],
        [1.8, -0.4],
        [2.2, 0],
      ]),
    },
  },
  lean_in: {
    duration: 2,
    tracks: {
      bodyAngleY: [
        [0, 0],
        [0.4, 0.45],
        [1.5, 0.45],
        [2, 0],
      ],
      angleY: [
        [0, 0],
        [0.4, -0.15],
        [1.5, -0.15],
        [2, 0],
      ],
      angleZ: [
        [0, 0],
        [0.4, 0.15],
        [1.5, 0.15],
        [2, 0],
      ],
      ...EYES([
        [0, 0],
        [0.4, 0.3],
        [1.5, 0.3],
        [2, 0],
      ]),
    },
  },
  double_take: {
    duration: 1.5,
    tracks: {
      angleX: [
        [0, 0],
        [0.15, 0.35],
        [0.32, 0],
        [0.5, 0],
        [0.62, 0.45],
        [1.1, 0.4],
        [1.5, 0],
      ],
      bodyAngleY: [
        [0, 0],
        [0.5, 0],
        [0.62, -0.35],
        [1.1, -0.3],
        [1.5, 0],
      ],
      ...EYES([
        [0, 0],
        [0.5, 0],
        [0.6, 0.6],
        [1.1, 0.6],
        [1.5, 0],
      ]),
      ...BROWS([
        [0, 0],
        [0.5, 0],
        [0.6, 0.8],
        [1.1, 0.8],
        [1.5, 0],
      ]),
    },
  },
  shrug: {
    duration: 1.4,
    tracks: {
      shoulderY: [
        [0, 0],
        [0.25, 0.7],
        [0.9, 0.7],
        [1.4, 0],
      ],
      angleZ: [
        [0, 0],
        [0.3, 0.2],
        [0.9, 0.2],
        [1.4, 0],
      ],
      ...BROWS([
        [0, 0],
        [0.25, 0.5],
        [0.9, 0.5],
        [1.4, 0],
      ]),
      // The forearms come up and out, palms up: who knows?
      ...BOTH('arm', [
        [0, 0],
        [0.3, 0.2],
        [0.9, 0.2],
        [1.4, 0],
      ]),
      ...BOTH('forearm', [
        [0, 0],
        [0.3, 0.55],
        [0.9, 0.55],
        [1.4, 0],
      ]),
      ...BOTH('hand', [
        [0, 0],
        [0.3, 0.7],
        [0.9, 0.7],
        [1.4, 0],
      ]),
    },
  },
  wag: {
    duration: 1.8,
    tracks: {
      // Side to side, pushing the tail's physics, fading out at the end.
      tailWag: [
        [0, 0],
        [0.15, 0.8],
        [0.4, -0.8],
        [0.65, 0.8],
        [0.9, -0.7],
        [1.15, 0.6],
        [1.4, -0.4],
        [1.8, 0],
      ],
      angleZ: [
        [0, 0],
        [0.3, 0.06],
        [1.4, 0.06],
        [1.8, 0],
      ],
    },
  },
  perk: {
    duration: 0.7,
    tracks: {
      // Ears flick twice (a full flick is 2 half-ranges of a 0 to 1 parameter).
      earL: [
        [0, 0],
        [0.07, 2],
        [0.22, 0],
        [0.32, 2],
        [0.55, 0],
      ],
      earR: [
        [0, 0],
        [0.09, 2],
        [0.24, 0],
        [0.34, 2],
        [0.57, 0],
      ],
      angleY: [
        [0, 0],
        [0.15, 0.15],
        [0.45, 0.15],
        [0.7, 0],
      ],
      earForm: [
        [0, 0],
        [0.1, 0.6],
        [0.5, 0.6],
        [0.7, 0],
      ],
      ...BROWS([
        [0, 0],
        [0.12, 0.35],
        [0.45, 0.35],
        [0.7, 0],
      ]),
    },
  },
  bow: {
    duration: 2,
    tracks: {
      bodyAngleY: [
        [0, 0],
        [0.5, 0.6],
        [1.2, 0.6],
        [2, 0],
      ],
      angleY: [
        [0, 0],
        [0.5, -0.6],
        [1.2, -0.6],
        [2, 0],
      ],
      ...EYES([
        [0, 0],
        [0.5, -0.6],
        [1.2, -0.6],
        [2, 0],
      ]),
      // The hands come together in front.
      ...BOTH('arm', [
        [0, 0],
        [0.5, -0.35],
        [1.2, -0.35],
        [2, 0],
      ]),
      ...BOTH('forearm', [
        [0, 0],
        [0.5, -0.4],
        [1.2, -0.4],
        [2, 0],
      ]),
    },
  },
  wave: {
    duration: 2.4,
    tracks: {
      // One arm (the one on the left of the screen) comes up, bent at the
      // elbow, and the hand waves from the wrist.
      armL: [
        [0, 0],
        [0.4, 1],
        [1.9, 1],
        [2.4, 0],
      ],
      forearmL: [
        [0, 0],
        [0.4, 1],
        [0.7, 0.8],
        [0.95, 1],
        [1.2, 0.8],
        [1.45, 1],
        [1.9, 1],
        [2.4, 0],
      ],
      handL: [
        [0, 0],
        [0.4, 0.3],
        [0.6, 1],
        [0.85, -0.5],
        [1.1, 1],
        [1.35, -0.5],
        [1.6, 1],
        [1.9, 0.3],
        [2.4, 0],
      ],
      angleZ: [
        [0, 0],
        [0.4, -0.12],
        [1.9, -0.12],
        [2.4, 0],
      ],
      bodyAngleZ: [
        [0, 0],
        [0.4, -0.15],
        [1.9, -0.15],
        [2.4, 0],
      ],
    },
  },
  cheer: {
    duration: 1.8,
    tracks: {
      ...BOTH('arm', [
        [0, 0],
        [0.25, 1],
        [1.3, 1],
        [1.8, 0],
      ]),
      ...BOTH('forearm', [
        [0, 0],
        [0.25, 1],
        [0.5, 0.7],
        [0.75, 1],
        [1.0, 0.7],
        [1.3, 1],
        [1.8, 0],
      ]),
      ...BOTH('hand', [
        [0, 0],
        [0.25, 0.6],
        [1.3, 0.6],
        [1.8, 0],
      ]),
      bodyAngleY: [
        [0, 0],
        [0.15, 0.4],
        [0.35, -0.15],
        [0.55, 0.3],
        [0.8, 0],
      ],
      shoulderY: [
        [0, 0],
        [0.25, 0.5],
        [1.3, 0.5],
        [1.8, 0],
      ],
      angleY: [
        [0, 0],
        [0.25, 0.25],
        [1.3, 0.25],
        [1.8, 0],
      ],
    },
  },
  open_arms: {
    duration: 2.2,
    tracks: {
      ...BOTH('arm', [
        [0, 0],
        [0.45, 0.55],
        [1.6, 0.55],
        [2.2, 0],
      ]),
      ...BOTH('forearm', [
        [0, 0],
        [0.45, 0.5],
        [1.6, 0.5],
        [2.2, 0],
      ]),
      ...BOTH('hand', [
        [0, 0],
        [0.45, 0.7],
        [1.6, 0.7],
        [2.2, 0],
      ]),
      bodyAngleY: [
        [0, 0],
        [0.45, -0.15],
        [1.6, -0.15],
        [2.2, 0],
      ],
      ...BROWS([
        [0, 0],
        [0.45, 0.35],
        [1.6, 0.35],
        [2.2, 0],
      ]),
    },
  },
};

/**
 * Reads a gesture track at a time, easing between keys.
 *
 * @param keys - The track's keys, in time order.
 * @param time - Seconds from the gesture's start.
 * @returns The offset; 0 outside the track.
 */
export function gestureOffset(keys: readonly GestureKey[], time: number): number {
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i] as GestureKey;
    if (time <= t1) {
      const [t0, v0] = keys[i - 1] as GestureKey;
      if (time < t0) return 0;
      const span = t1 - t0;
      return span > 0 ? v0 + (v1 - v0) * fadeEase((time - t0) / span) : v1;
    }
  }
  return 0;
}

/** A gesture being played. */
export interface ActiveGesture {
  /** Which gesture. */
  name: GestureName;
  /** When it started, in seconds. */
  start: number;
  /** Strength multiplier. */
  intensity: number;
}

/** Receives an offset for a channel, in half-ranges of its parameter. */
export type ChannelSink = (channel: MotionChannel, amount: number) => void;

/** Plays built-in gestures, several at once if asked. */
export class GesturePlayer {
  #active: ActiveGesture[] = [];

  /**
   * Starts a gesture. Starting one that is already playing restarts it.
   *
   * @param name - The gesture.
   * @param time - The current time in seconds.
   * @param intensity - Strength multiplier; 1 is the normal size.
   */
  play(name: GestureName, time: number, intensity = 1): void {
    this.#active = this.#active.filter((g) => g.name !== name);
    this.#active.push({ name, start: time, intensity });
  }

  /**
   * Whether any gesture is playing.
   *
   * @returns True while one is.
   */
  get playing(): boolean {
    return this.#active.length > 0;
  }

  /**
   * Gives every playing gesture's offsets at a time.
   *
   * @param time - The current time in seconds.
   * @param sink - Receives each offset.
   */
  apply(time: number, sink: ChannelSink): void {
    this.#active = this.#active.filter((g) => time < g.start + GESTURE_SHAPES[g.name].duration);
    for (const g of this.#active) {
      const local = time - g.start;
      for (const [channel, keys] of Object.entries(GESTURE_SHAPES[g.name].tracks)) {
        const amount = gestureOffset(keys, local) * g.intensity;
        if (amount !== 0) sink(channel as MotionChannel, amount);
      }
    }
  }
}

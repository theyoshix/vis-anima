/**
 * Motion playback: evaluating motion curves at a time, and fading a playing
 * motion in and out. Times are in seconds.
 *
 * @module
 */
import type { CurvePoint, CurveSegment, Motion, MotionCurve, MotionTarget } from './behaviour.js';
import type { Id } from './model.js';

/**
 * Evaluates a motion curve.
 *
 * @param curve - The curve.
 * @param time - Seconds from the start of the motion. Times before the first
 *   point give its value; times after the last point give the last value.
 * @returns The curve's value.
 */
export function evaluateCurve(curve: MotionCurve, time: number): number {
  let previous = curve.start;
  if (time <= previous.time) return previous.value;
  for (const segment of curve.segments) {
    if (time < segment.end.time) return evaluateSegment(previous, segment, time);
    previous = segment.end;
  }
  return previous.value;
}

/**
 * Evaluates one segment at a time inside it.
 *
 * @param start - The point the segment starts from.
 * @param segment - The segment.
 * @param time - A time from `start.time` to `segment.end.time`.
 * @returns The value.
 */
export function evaluateSegment(start: CurvePoint, segment: CurveSegment, time: number): number {
  const { end } = segment;
  switch (segment.type) {
    case 'linear': {
      const span = end.time - start.time;
      const k = span > 0 ? (time - start.time) / span : 1;
      return start.value + (end.value - start.value) * k;
    }
    case 'bezier':
      return bezierValueAt(start, segment.control1, segment.control2, end, time);
    case 'stepped':
      return time >= end.time ? end.value : start.value;
    case 'inverseStepped':
      return time > start.time ? end.value : start.value;
  }
}

/**
 * Evaluates a cubic bezier curve whose x axis is time: finds where the curve
 * reaches `time` and returns the value there. Control point times are kept
 * within the segment so the curve never runs backwards in time.
 *
 * @param p0 - Start point.
 * @param p1 - First control point.
 * @param p2 - Second control point.
 * @param p3 - End point.
 * @param time - A time from `p0.time` to `p3.time`.
 * @returns The value.
 */
export function bezierValueAt(
  p0: CurvePoint,
  p1: CurvePoint,
  p2: CurvePoint,
  p3: CurvePoint,
  time: number,
): number {
  const x0 = p0.time;
  const x3 = p3.time;
  if (x3 <= x0) return p3.value;
  const x1 = Math.min(Math.max(p1.time, x0), x3);
  const x2 = Math.min(Math.max(p2.time, x0), x3);
  // Bisection on x(t); 30 halvings resolve far below a millisecond.
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (cubic(x0, x1, x2, x3, mid) < time) lo = mid;
    else hi = mid;
  }
  return cubic(p0.value, p1.value, p2.value, p3.value, (lo + hi) / 2);
}

/**
 * One coordinate of a cubic bezier.
 *
 * @param a - Start.
 * @param b - First control.
 * @param c - Second control.
 * @param d - End.
 * @param t - Curve parameter from 0 to 1.
 * @returns The coordinate at `t`.
 */
export function cubic(a: number, b: number, c: number, d: number, t: number): number {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
}

/**
 * Sine ease used for all fades.
 *
 * @param k - Progress; clamped to 0..1.
 * @returns Eased progress from 0 to 1.
 */
export function fadeEase(k: number): number {
  const t = Math.min(1, Math.max(0, k));
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

/** Receives the values a motion produces each frame. */
export type MotionSink = (target: MotionTarget, id: Id, value: number, weight: number) => void;

/** Options for {@link MotionPlayback}. */
export interface MotionPlaybackOptions {
  /** Overrides the motion's own `loop` flag. */
  loop?: boolean;
}

/** A motion being played, with its own start time and fades. */
export class MotionPlayback {
  /** The motion. */
  readonly motion: Motion;
  /** When playback started, in seconds on the caller's clock. */
  readonly startTime: number;
  /** Whether the motion repeats. */
  readonly loop: boolean;
  #stopTime: number | undefined;

  /**
   * Starts playing a motion.
   *
   * @param motion - The motion.
   * @param startTime - The current time in seconds.
   * @param options - Looping override.
   */
  constructor(motion: Motion, startTime: number, options: MotionPlaybackOptions = {}) {
    this.motion = motion;
    this.startTime = startTime;
    this.loop = options.loop ?? motion.loop;
  }

  /**
   * Begins fading the motion out, for example because another motion replaces it.
   *
   * @param time - The current time in seconds.
   */
  stop(time: number): void {
    if (this.#stopTime === undefined || time < this.#stopTime) this.#stopTime = time;
  }

  /**
   * Checks whether the motion has finished, including its fade out.
   *
   * @param time - The current time in seconds.
   * @returns True once nothing more will be produced.
   */
  isFinished(time: number): boolean {
    const end = this.#endTime();
    return end !== undefined && time >= end;
  }

  /**
   * Gives the motion's value for every curve at a time.
   *
   * @param time - The current time in seconds.
   * @param sink - Called once per curve with its value and fade weight (0 to 1).
   */
  sample(time: number, sink: MotionSink): void {
    if (this.isFinished(time)) return;
    const { motion } = this;
    const elapsed = Math.max(0, time - this.startTime);
    const local =
      this.loop && motion.duration > 0
        ? elapsed % motion.duration
        : Math.min(elapsed, motion.duration);
    for (const curve of motion.curves) {
      const weight = this.#weight(
        elapsed,
        time,
        curve.fadeIn ?? motion.fadeIn,
        curve.fadeOut ?? motion.fadeOut,
      );
      if (weight > 0) sink(curve.target, curve.id, evaluateCurve(curve, local), weight);
    }
  }

  /**
   * Computes the fade weight.
   *
   * @param elapsed - Seconds since the motion started.
   * @param time - The current time in seconds.
   * @param fadeIn - Fade-in seconds.
   * @param fadeOut - Fade-out seconds.
   * @returns The weight from 0 to 1.
   */
  #weight(elapsed: number, time: number, fadeIn: number, fadeOut: number): number {
    let weight = fadeIn > 0 ? fadeEase(elapsed / fadeIn) : 1;
    const outStart = this.#fadeOutStart(fadeOut);
    if (outStart !== undefined && time > outStart) {
      weight *= fadeOut > 0 ? fadeEase(1 - (time - outStart) / fadeOut) : 0;
    }
    return weight;
  }

  /**
   * Finds when the fade out begins.
   *
   * @param fadeOut - Fade-out seconds.
   * @returns The time in seconds, or undefined while the motion plays on.
   */
  #fadeOutStart(fadeOut: number): number | undefined {
    const natural = this.loop ? undefined : this.startTime + this.motion.duration - fadeOut;
    if (this.#stopTime === undefined) return natural;
    return natural === undefined ? this.#stopTime : Math.min(natural, this.#stopTime);
  }

  /**
   * Finds when the motion stops producing values.
   *
   * @returns The time in seconds, or undefined while it plays on.
   */
  #endTime(): number | undefined {
    const natural = this.loop ? undefined : this.startTime + this.motion.duration;
    const stopped =
      this.#stopTime === undefined ? undefined : this.#stopTime + longestFadeOut(this.motion);
    if (natural === undefined) return stopped;
    return stopped === undefined ? natural : Math.min(natural, stopped);
  }
}

/**
 * Finds the longest fade out of a motion and its curves.
 *
 * @param motion - The motion.
 * @returns Seconds.
 */
export function longestFadeOut(motion: Motion): number {
  let longest = motion.fadeOut;
  for (const curve of motion.curves) longest = Math.max(longest, curve.fadeOut ?? 0);
  return longest;
}

/**
 * Finds a motion by name, ignoring case. A `group:name` or bare group name
 * also matches, the latter picking the group's first motion.
 *
 * @param motions - The model's motions.
 * @param name - Name to look up.
 * @returns The motion, or undefined.
 */
export function findMotion(motions: readonly Motion[], name: string): Motion | undefined {
  const wanted = name.toLowerCase();
  return (
    motions.find((m) => m.name.toLowerCase() === wanted) ??
    motions.find((m) => `${m.group}:${m.name}`.toLowerCase() === wanted) ??
    motions.find((m) => m.group.toLowerCase() === wanted)
  );
}

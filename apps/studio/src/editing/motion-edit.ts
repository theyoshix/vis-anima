/**
 * Editing motions and their curves: adding, moving and deleting curve
 * points, changing segment types and bezier handles.
 *
 * A curve's points are its `start` followed by each segment's `end`; point
 * index 0 is `start` and point `i` is the end of segment `i - 1`.
 *
 * @module
 */
import {
  cubic,
  evaluateCurve,
  type CurvePoint,
  type CurveSegment,
  type Id,
  type Model,
  type Motion,
  type MotionCurve,
  type MotionTarget,
} from '@vis-anima/core';
import { replaceAt } from './list.js';

/** The kinds of curve segment. */
export type SegmentType = CurveSegment['type'];

/** Smallest time gap kept between neighbouring points. */
export const MIN_POINT_GAP = 1e-3;

/**
 * Creates an empty motion.
 *
 * @param name - Motion name.
 * @param group - Motion group.
 * @param duration - Length in seconds.
 * @returns The motion.
 */
export function createMotion(name: string, group = 'Idle', duration = 2): Motion {
  return { name, group, duration, loop: false, fadeIn: 0.5, fadeOut: 0.5, curves: [], events: [] };
}

/**
 * Creates a flat curve over a motion's length.
 *
 * @param target - What the curve animates.
 * @param id - Parameter or part id.
 * @param value - Its value throughout.
 * @param duration - Motion length in seconds.
 * @returns The curve.
 */
export function createCurve(
  target: MotionTarget,
  id: Id,
  value: number,
  duration: number,
): MotionCurve {
  return {
    target,
    id,
    start: { time: 0, value },
    segments: [{ type: 'linear', end: { time: Math.max(duration, MIN_POINT_GAP), value } }],
  };
}

/**
 * Lists a curve's points.
 *
 * @param curve - The curve.
 * @returns `start`, then every segment's end.
 */
export function curvePoints(curve: MotionCurve): CurvePoint[] {
  return [curve.start, ...curve.segments.map((s) => s.end)];
}

/**
 * Finds the bezier parameter at which a segment reaches a time, by bisection.
 *
 * @param p0 - Start time.
 * @param p1 - First control time.
 * @param p2 - Second control time.
 * @param p3 - End time.
 * @param time - The time to reach.
 * @returns Parameter from 0 to 1.
 */
function bezierParameterAt(p0: number, p1: number, p2: number, p3: number, time: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (cubic(p0, p1, p2, p3, mid) < time) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Linear interpolation between two curve points.
 *
 * @param a - First point.
 * @param b - Second point.
 * @param t - Fraction from 0 to 1.
 * @returns The point between them.
 */
function lerpPoint(a: CurvePoint, b: CurvePoint, t: number): CurvePoint {
  return { time: a.time + (b.time - a.time) * t, value: a.value + (b.value - a.value) * t };
}

/**
 * Splits one segment at a time, keeping the curve's shape, and gives the new
 * middle point the requested value.
 *
 * @param start - The segment's start point.
 * @param segment - The segment.
 * @param time - Split time, strictly inside the segment.
 * @param value - Value of the new point.
 * @returns The two halves.
 */
function splitSegment(
  start: CurvePoint,
  segment: CurveSegment,
  time: number,
  value: number,
): [CurveSegment, CurveSegment] {
  const mid: CurvePoint = { time, value };
  if (segment.type !== 'bezier') {
    return [
      { type: segment.type, end: mid },
      { type: segment.type, end: segment.end },
    ];
  }
  const t = bezierParameterAt(
    start.time,
    segment.control1.time,
    segment.control2.time,
    segment.end.time,
    time,
  );
  // De Casteljau split, then shift the handles next to the new point with it.
  const a = lerpPoint(start, segment.control1, t);
  const b = lerpPoint(segment.control1, segment.control2, t);
  const c = lerpPoint(segment.control2, segment.end, t);
  const d = lerpPoint(a, b, t);
  const e = lerpPoint(b, c, t);
  const f = lerpPoint(d, e, t);
  const dv = value - f.value;
  return [
    { type: 'bezier', control1: a, control2: { time: d.time, value: d.value + dv }, end: mid },
    {
      type: 'bezier',
      control1: { time: e.time, value: e.value + dv },
      control2: c,
      end: segment.end,
    },
  ];
}

/** Result of {@link insertCurvePoint}. */
export interface CurveInsert {
  /** The new curve. */
  curve: MotionCurve;
  /** Index of the added (or changed) point. */
  index: number;
}

/**
 * Adds a point to a curve. A point at an existing time changes that point's
 * value instead. Points inside a segment split it without changing the rest
 * of the curve; points before or after the curve are joined with a line.
 *
 * @param curve - The curve.
 * @param time - Time in seconds.
 * @param value - Value.
 * @returns The new curve and the new point's index.
 */
export function insertCurvePoint(curve: MotionCurve, time: number, value: number): CurveInsert {
  const points = curvePoints(curve);
  const existing = points.findIndex((p) => Math.abs(p.time - time) < MIN_POINT_GAP);
  if (existing >= 0) {
    const p = points[existing] as CurvePoint;
    return { curve: moveCurvePoint(curve, existing, p.time, value), index: existing };
  }
  if (time < curve.start.time) {
    return {
      curve: {
        ...curve,
        start: { time, value },
        segments: [{ type: 'linear', end: curve.start }, ...curve.segments],
      },
      index: 0,
    };
  }
  let previous = curve.start;
  for (let i = 0; i < curve.segments.length; i++) {
    const segment = curve.segments[i] as CurveSegment;
    if (time < segment.end.time) {
      const halves = splitSegment(previous, segment, time, value);
      const segments = [...curve.segments.slice(0, i), ...halves, ...curve.segments.slice(i + 1)];
      return { curve: { ...curve, segments }, index: i + 1 };
    }
    previous = segment.end;
  }
  return {
    curve: { ...curve, segments: [...curve.segments, { type: 'linear', end: { time, value } }] },
    index: curve.segments.length + 1,
  };
}

/**
 * Moves a curve point. Its time is kept between its neighbours', and the
 * bezier handles next to it move along with it.
 *
 * @param curve - The curve.
 * @param index - Point index.
 * @param time - New time.
 * @param value - New value.
 * @returns The new curve.
 */
export function moveCurvePoint(
  curve: MotionCurve,
  index: number,
  time: number,
  value: number,
): MotionCurve {
  const points = curvePoints(curve);
  const old = points[index];
  if (!old) return curve;
  const before = points[index - 1];
  const after = points[index + 1];
  let t = time;
  if (before) t = Math.max(t, before.time + MIN_POINT_GAP);
  if (after) t = Math.min(t, after.time - MIN_POINT_GAP);
  if (!before) t = Math.max(0, t);
  const dt = t - old.time;
  const dv = value - old.value;
  /**
   * Shifts a handle by the point's movement.
   *
   * @param p - The handle.
   * @returns The moved handle.
   */
  const shift = (p: CurvePoint): CurvePoint => ({ time: p.time + dt, value: p.value + dv });
  const moved: CurvePoint = { time: t, value };

  const segments = curve.segments.map((s, i): CurveSegment => {
    if (i === index - 1) {
      // This segment ends at the point.
      return s.type === 'bezier'
        ? { ...s, control2: shift(s.control2), end: moved }
        : { ...s, end: moved };
    }
    if (i === index && s.type === 'bezier') return { ...s, control1: shift(s.control1) };
    return s;
  });
  return { ...curve, start: index === 0 ? moved : curve.start, segments };
}

/**
 * Deletes a curve point. A curve always keeps at least two points.
 *
 * @param curve - The curve.
 * @param index - Point index.
 * @returns The new curve, or the same curve when the point cannot be deleted.
 */
export function deleteCurvePoint(curve: MotionCurve, index: number): MotionCurve {
  if (curve.segments.length < 2 || index < 0 || index > curve.segments.length) return curve;
  if (index === 0) {
    const first = curve.segments[0] as CurveSegment;
    return { ...curve, start: first.end, segments: curve.segments.slice(1) };
  }
  // Drop the segment ending at the point; the next segment now starts from the point before.
  const segments = curve.segments.filter((_, i) => i !== index - 1);
  return { ...curve, segments };
}

/**
 * Changes a segment's type. Turning a segment into a bezier places its
 * handles a third of the way along, so the shape starts out straight.
 *
 * @param curve - The curve.
 * @param segmentIndex - Segment index.
 * @param type - New type.
 * @returns The new curve.
 */
export function setSegmentType(
  curve: MotionCurve,
  segmentIndex: number,
  type: SegmentType,
): MotionCurve {
  const segment = curve.segments[segmentIndex];
  if (!segment || segment.type === type) return curve;
  const start = curvePoints(curve)[segmentIndex] as CurvePoint;
  const next: CurveSegment =
    type === 'bezier'
      ? {
          type,
          control1: lerpPoint(start, segment.end, 1 / 3),
          control2: lerpPoint(start, segment.end, 2 / 3),
          end: segment.end,
        }
      : { type, end: segment.end };
  return { ...curve, segments: replaceAt(curve.segments, segmentIndex, next) };
}

/**
 * Moves one handle of a bezier segment. Its time is kept inside the segment.
 *
 * @param curve - The curve.
 * @param segmentIndex - Segment index.
 * @param handle - 1 for the first handle, 2 for the second.
 * @param time - New time.
 * @param value - New value.
 * @returns The new curve.
 */
export function moveBezierHandle(
  curve: MotionCurve,
  segmentIndex: number,
  handle: 1 | 2,
  time: number,
  value: number,
): MotionCurve {
  const segment = curve.segments[segmentIndex];
  if (!segment || segment.type !== 'bezier') return curve;
  const start = curvePoints(curve)[segmentIndex] as CurvePoint;
  const point: CurvePoint = {
    time: Math.min(segment.end.time, Math.max(start.time, time)),
    value,
  };
  const next = handle === 1 ? { ...segment, control1: point } : { ...segment, control2: point };
  return { ...curve, segments: replaceAt(curve.segments, segmentIndex, next) };
}

/**
 * Samples a curve for drawing.
 *
 * @param curve - The curve.
 * @param duration - Time span to cover, from 0.
 * @param count - Number of samples.
 * @returns Time and value pairs.
 */
export function sampleCurve(curve: MotionCurve, duration: number, count = 200): CurvePoint[] {
  const out: CurvePoint[] = [];
  for (let i = 0; i <= count; i++) {
    const time = (i / count) * duration;
    out.push({ time, value: evaluateCurve(curve, time) });
  }
  return out;
}

/**
 * Changes a motion's length. Points past the new end are kept, so making a
 * motion shorter and longer again loses nothing.
 *
 * @param motion - The motion.
 * @param duration - New length in seconds.
 * @returns The new motion.
 */
export function setMotionDuration(motion: Motion, duration: number): Motion {
  return { ...motion, duration: Math.max(MIN_POINT_GAP, duration) };
}

/**
 * Replaces one curve of one motion in a model, or removes it when `curve` is null.
 *
 * @param model - The model.
 * @param motionIndex - Index in `model.motions`.
 * @param curveIndex - Index in that motion's curves.
 * @param curve - The new curve, or null to delete.
 * @returns The new model; unchanged when the motion does not exist.
 */
export function replaceCurve(
  model: Model,
  motionIndex: number,
  curveIndex: number,
  curve: MotionCurve | null,
): Model {
  const motion = model.motions?.[motionIndex];
  if (!motion) return model;
  const curves = curve
    ? replaceAt(motion.curves, curveIndex, curve)
    : motion.curves.filter((_, i) => i !== curveIndex);
  return { ...model, motions: replaceAt(model.motions ?? [], motionIndex, { ...motion, curves }) };
}

/**
 * The values every parameter curve of a motion has at a time, for previewing
 * a pose.
 *
 * @param motion - The motion.
 * @param time - Seconds from the start.
 * @returns Value by parameter id.
 */
export function motionValuesAt(motion: Motion, time: number): Record<Id, number> {
  const out: Record<Id, number> = {};
  for (const c of motion.curves) if (c.target === 'parameter') out[c.id] = evaluateCurve(c, time);
  return out;
}

/** Where playback is. */
export interface Playhead {
  /** Time in the motion, in seconds. */
  time: number;
  /** True once a non-looping motion has reached its end. */
  done: boolean;
}

/**
 * Finds the playhead during real-time playback.
 *
 * @param from - Time in the motion where playback started.
 * @param elapsed - Seconds since playback started.
 * @param duration - Motion length in seconds.
 * @param loop - Whether the motion repeats.
 * @returns The playhead.
 */
export function playheadAt(
  from: number,
  elapsed: number,
  duration: number,
  loop: boolean,
): Playhead {
  const t = from + elapsed;
  if (duration <= 0) return { time: 0, done: true };
  if (loop) return { time: t % duration, done: false };
  return t >= duration ? { time: duration, done: true } : { time: t, done: false };
}

/** Distances between times on a ruler, in seconds, from fine to coarse. */
const TICK_STEPS = [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 30, 60];

/**
 * Round times to label along a timeline, as many as there is room for.
 *
 * @param duration - Length in seconds.
 * @param width - Width in pixels.
 * @param room - Least distance between labels, in pixels.
 * @returns The times, from 0.
 */
export function timeTicks(duration: number, width: number, room = 46): number[] {
  const step = TICK_STEPS.find((s) => (s / duration) * width >= room) ?? Math.max(60, duration);
  const count = Math.floor(duration / step + 1e-6);
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

/**
 * Data types for what a model does over time: expressions, motions, physics,
 * part switching and named parameter sets. These describe authored data
 * only; the code that plays them lives in the runtime modules.
 *
 * Times in this file are in seconds.
 *
 * @module
 */
import type { Id } from './model.js';

/** An x, y pair. */
export type Vec2 = [x: number, y: number];

/** How an expression combines its value with the parameter's current value. */
export type ExpressionBlend =
  /** Adds the value. */
  | 'add'
  /** Multiplies by the value. */
  | 'multiply'
  /** Replaces the current value. */
  | 'overwrite';

/** One parameter change within an expression. */
export interface ExpressionParameter {
  /** Parameter id. */
  id: Id;
  /** The value to combine. */
  value: number;
  /** How it is combined. */
  blend: ExpressionBlend;
}

/** A named facial expression, such as `happy`. */
export interface Expression {
  /** Name used by the `set_expression` command. */
  name: string;
  /** Seconds to fade in. */
  fadeIn: number;
  /** Seconds to fade out. */
  fadeOut: number;
  /** The parameter changes. */
  parameters: ExpressionParameter[];
}

/** What a motion curve animates. */
export type MotionTarget =
  /** A parameter value. */
  | 'parameter'
  /** The opacity of a part. */
  | 'partOpacity';

/** A point on a motion curve. */
export interface CurvePoint {
  /** Time in seconds from the start of the motion. */
  time: number;
  /** Value at that time. */
  value: number;
}

/** A straight line from the previous point to `end`. */
export interface LinearSegment {
  /** Discriminator. */
  type: 'linear';
  /** End point. */
  end: CurvePoint;
}

/** A cubic bezier from the previous point to `end`. */
export interface BezierSegment {
  /** Discriminator. */
  type: 'bezier';
  /** First control point. */
  control1: CurvePoint;
  /** Second control point. */
  control2: CurvePoint;
  /** End point. */
  end: CurvePoint;
}

/** Holds the previous value, then jumps to `end` at its time. */
export interface SteppedSegment {
  /** Discriminator. */
  type: 'stepped';
  /** End point. */
  end: CurvePoint;
}

/** Jumps to `end`'s value immediately, then holds it until its time. */
export interface InverseSteppedSegment {
  /** Discriminator. */
  type: 'inverseStepped';
  /** End point. */
  end: CurvePoint;
}

/** One piece of a motion curve. */
export type CurveSegment = LinearSegment | BezierSegment | SteppedSegment | InverseSteppedSegment;

/** An animated value over the length of a motion. */
export interface MotionCurve {
  /** What the curve animates. */
  target: MotionTarget;
  /** Parameter or part id. */
  id: Id;
  /** First point. */
  start: CurvePoint;
  /** Segments following `start`, in time order. */
  segments: CurveSegment[];
  /** Seconds to fade this curve in, overriding the motion's fade. */
  fadeIn?: number;
  /** Seconds to fade this curve out, overriding the motion's fade. */
  fadeOut?: number;
}

/** A named marker at a time in a motion, for syncing sounds or effects. */
export interface MotionEvent {
  /** Time in seconds. */
  time: number;
  /** Event text. */
  value: string;
}

/** A body motion such as a wave or nod. */
export interface Motion {
  /** Name used by the `play_motion` command. */
  name: string;
  /** Group the motion belongs to, such as `Idle` or `TapBody`. */
  group: string;
  /** Length in seconds. */
  duration: number;
  /** Whether the motion repeats. */
  loop: boolean;
  /** Seconds to fade in. */
  fadeIn: number;
  /** Seconds to fade out. */
  fadeOut: number;
  /** The animated values. */
  curves: MotionCurve[];
  /** Markers. */
  events: MotionEvent[];
  /** Path of a sound to play with the motion, relative to the model file. */
  sound?: string;
}

/** Which component of a physics input or output is used. */
export type PhysicsComponent = 'x' | 'y' | 'angle';

/** A parameter that pushes a physics chain. */
export interface PhysicsInput {
  /** Source parameter id. */
  parameter: Id;
  /** Which component it drives. */
  type: PhysicsComponent;
  /** Influence from 0 to 100. */
  weight: number;
  /** Inverts the direction. */
  reflect: boolean;
}

/** A parameter that a physics chain drives. */
export interface PhysicsOutput {
  /** Destination parameter id. */
  parameter: Id;
  /** Index of the chain particle that drives it. */
  particle: number;
  /** Which component of that particle's motion is read. */
  type: PhysicsComponent;
  /** Multiplier applied to the result. */
  scale: number;
  /** Influence from 0 to 100. */
  weight: number;
  /** Inverts the direction. */
  reflect: boolean;
  /**
   * Adds the swing to the parameter's animated value instead of swinging it
   * about its default, so a gesture that raises an arm keeps its pose while
   * the arm still sways. Omitted means false.
   */
  additive?: boolean;
}

/** One particle of a pendulum chain. */
export interface PhysicsParticle {
  /** Rest position relative to the chain's root, in model space (y down). */
  position: Vec2;
  /** Share of its speed kept from one step to the next, from 0 (stops at once) to 1 (never slows). */
  mobility: number;
  /** Time scale of its motion, from 0 to 1; lower values follow more slowly. */
  delay: number;
  /** Acceleration multiplier. */
  acceleration: number;
  /** Distance from the previous particle. */
  radius: number;
}

/** A value range used to normalise physics inputs and outputs. */
export interface PhysicsRange {
  /** Lowest value. */
  minimum: number;
  /** Rest value. */
  default: number;
  /** Highest value. */
  maximum: number;
}

/** One pendulum chain, such as a strand of hair. */
export interface PhysicsSetting {
  /** Identifier. */
  id: Id;
  /** Display name. */
  name: string;
  /** Parameters that push the chain. */
  inputs: PhysicsInput[];
  /** Parameters the chain drives. */
  outputs: PhysicsOutput[];
  /** The chain, root first. */
  particles: PhysicsParticle[];
  /** Range of the chain's sideways movement. */
  positionRange: PhysicsRange;
  /** Range of the chain's swing angle, in degrees. */
  angleRange: PhysicsRange;
}

/** All physics for a model. */
export interface PhysicsRig {
  /** The direction particles hang in, in model space with y pointing down; `[0, 1]` is straight down. Its length scales the pull. */
  gravity: Vec2;
  /** Constant wind, in the same space as `gravity`. */
  wind: Vec2;
  /** Simulation steps per second; omitted means follow the frame rate. */
  fps?: number;
  /** The chains. */
  settings: PhysicsSetting[];
}

/** One option in a part group, and parts that show and hide with it. */
export interface PartGroupEntry {
  /** The part. */
  part: Id;
  /** Parts that follow this part's visibility. */
  linked: Id[];
}

/** Parts of which only one should be visible at a time, such as alternative arm poses. */
export interface PartGroup {
  /** The options. */
  entries: PartGroupEntry[];
}

/** Part switching setup. */
export interface PartSwitching {
  /** Seconds to cross-fade between options. */
  fadeTime: number;
  /** The groups. */
  groups: PartGroup[];
}

/** A named list of parameters with a role, such as `EyeBlink` or `LipSync`. */
export interface ParameterSet {
  /** Role name. */
  name: string;
  /** Parameter ids. */
  ids: Id[];
}

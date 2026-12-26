/**
 * The moves a character can do: its own motions and the gestures built into
 * the player, with plain names, their length, and the moment that shows each
 * one best in a picture.
 *
 * @module
 */
import { GESTURES, gesturesFor, type GestureInfo, type GestureName } from '@vis-anima/bridge';
import type { Id, Model } from '@vis-anima/core';
import { Animator, GESTURE_SHAPES } from '@vis-anima/player';

/** A move, as listed in the Studio. */
export interface Move {
  /** The name it is played by. */
  name: string;
  /** What it is called on screen. */
  label: string;
  /** What it looks like, or an empty string. */
  hint: string;
  /** Length in seconds. */
  seconds: number;
  /** Whether it is the model's own motion rather than a built-in gesture. */
  own: boolean;
}

/** Names of the built-in gestures that differ from the name they are played by. */
const LABELS: Partial<Record<GestureName, string>> = {
  shake: 'Shake head',
  tilt: 'Tilt head',
  lean_in: 'Lean in',
  double_take: 'Double take',
  perk: 'Perk up',
  wag: 'Wag tail',
  open_arms: 'Welcome',
};

/** The gestures to list first: the ones that are easiest to tell apart in a picture. */
const FIRST: readonly GestureName[] = ['wave', 'cheer', 'open_arms', 'shrug', 'bow', 'tilt'];

/**
 * Starts a name with a capital and puts spaces for underscores.
 *
 * @param name - Such as `look_up`.
 * @returns Such as `Look up`.
 */
export function titleOf(name: string): string {
  const text = name.replace(/_+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Lists what a character can do: its own motions first, then the built-in
 * gestures it has the parts for. A motion replaces the gesture of its name.
 *
 * @param model - The model.
 * @returns The moves.
 */
export function movesOf(model: Model): Move[] {
  const seen = new Set<string>();
  const own: Move[] = [];
  for (const m of model.motions ?? []) {
    // Motions are played by name, so only the first of a name can be reached.
    if (seen.has(m.name)) continue;
    seen.add(m.name);
    own.push({ name: m.name, label: titleOf(m.name), hint: '', seconds: m.duration, own: true });
  }
  const can = gesturesFor({ parameters: model.parameters.map((p) => p.id) });
  /**
   * Where a gesture goes in the list.
   *
   * @param g - The gesture.
   * @returns Lower for earlier.
   */
  const place = (g: GestureInfo) => {
    const i = FIRST.indexOf(g.name as GestureName);
    return i < 0 ? FIRST.length : i;
  };
  const builtIn = GESTURES.filter((g) => can.includes(g.name) && !seen.has(g.name))
    .sort((a, b) => place(a) - place(b))
    .map((g) => ({
      name: g.name,
      label: LABELS[g.name] ?? titleOf(g.name),
      hint: titleOf(g.description),
      seconds: GESTURE_SHAPES[g.name].duration,
      own: false,
    }));
  return [...own, ...builtIn];
}

/** How much of the character a move's picture shows. */
export type MoveFraming = 'portrait' | 'upper' | 'full';

/** The moment of a move that its picture shows. */
export interface MovePose {
  /** The parameters it has moved, and where to. */
  parameters: Record<Id, number>;
  /** How much of the character to show. */
  framing: MoveFraming;
}

/** Time between the moments that are looked at, in milliseconds. */
const STEP_MS = 1000 / 30;
/** The longest stretch of a move that is looked at, in seconds. */
const LONGEST_S = 12;
/** A parameter has moved when it is this far from rest, as a share of its range. */
const MOVED = 0.05;

/**
 * Finds the moment of a move that is furthest from rest.
 *
 * @param model - The model.
 * @param move - The move.
 * @returns The pose at that moment, without what physics moves.
 */
export function poseOfMove(model: Model, move: Pick<Move, 'name' | 'seconds'>): MovePose {
  const trailing = new Set(
    model.physics?.settings.flatMap((s) =>
      s.outputs.filter((o) => !o.additive).map((o) => o.parameter),
    ),
  );
  const moving = model.parameters.filter((p) => p.max > p.min && !trailing.has(p.id));
  // Physics would only add its sway to the pose.
  const still = { ...model };
  delete still.physics;
  const animator = new Animator(still, { idle: false, chatter: false });
  animator.update(0);
  animator.playMotion(move.name, false);
  let furthest = 0;
  let parameters: Record<Id, number> = {};
  const end = Math.min(move.seconds, LONGEST_S) * 1000;
  for (let t = STEP_MS; t < end; t += STEP_MS) {
    animator.update(t);
    let distance = 0;
    const pose: Record<Id, number> = {};
    for (const p of moving) {
      const value = animator.valueOf(p.id);
      const share = Math.abs(value - p.default) / (p.max - p.min);
      distance += share;
      if (share >= MOVED) pose[p.id] = value;
    }
    if (distance > furthest) {
      furthest = distance;
      parameters = pose;
    }
  }
  const ids = Object.keys(parameters);
  const framing = ids.some((id) => /^Param(Arm|Forearm|Hand|Shoulder|Body)/.test(id))
    ? 'upper'
    : ids.some((id) => /Tail/.test(id))
      ? 'full'
      : 'portrait';
  return { parameters, framing };
}

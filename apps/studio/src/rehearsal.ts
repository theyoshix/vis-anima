/**
 * Rehearsal: plays moves and tries on expressions in Animate, with physics,
 * by driving the open model's parameter values. How the character was posed
 * is remembered and comes back afterwards, and nothing in the document
 * changes.
 *
 * @module
 */
import {
  blendExpressionValue,
  constrainParameterValue,
  createDefaultParameterValues,
  type Id,
  type Model,
} from '@vis-anima/core';
import { Animator } from '@vis-anima/player';
import { create } from 'zustand';
import type { Move } from './editing/moves.js';
import { currentModel, modeOf, studioStore } from './store.js';

/** What is being rehearsed, for the panels. */
export interface RehearsalState {
  /** The move being played, or null. */
  move: string | null;
  /** How far through the move it is, from 0 to 1. */
  progress: number;
  /** The expression being tried on, or null. */
  expression: string | null;
}

/** Nothing going on. */
const RESTING: RehearsalState = { move: null, progress: 0, expression: null };

/** What is being rehearsed. */
export const useRehearsal = create<RehearsalState>()(() => RESTING);

/** Parameters pushed from side to side, to see what trails behind them. */
interface Sway {
  /** The parameters. */
  ids: readonly Id[];
  /** When it started, on the run's clock, in milliseconds. */
  start: number;
}

/** Playback in progress. */
interface Run {
  /** Works out the values. */
  animator: Animator;
  /** Frame time at which the run's clock was 0, in milliseconds. */
  zero: number;
  /** When the current move or change began, on the run's clock. */
  from: number;
  /** When to stop, on the run's clock. */
  until: number;
  /** Length of the move in milliseconds, or 0 when it isn't one. */
  length: number;
  /** A push from side to side, if that is what is playing. */
  sway: Sway | null;
  /** The next frame's request. */
  frame: number;
}

/** A rehearsal, from the first move until the character is back as it was posed. */
interface Session {
  /** The model. */
  model: Model;
  /** The opened document, to notice another being opened. */
  revision: number;
  /** How the character is posed underneath. */
  base: Record<Id, number>;
  /** The values last shown. */
  shown: Record<Id, number>;
  /** Playback, or null while only an expression is on. */
  run: Run | null;
}

/** How long to let hair and the like come to rest before a move, in milliseconds. */
const WARM_MS = 700;
/** Time between frames while coming to rest. */
const WARM_STEP_MS = 1000 / 60;
/** How long to go on after a move, for what trails behind, in milliseconds. */
const AFTER_MS = 1300;
/** How long a change of expression is given, in milliseconds. */
const EXPRESSION_MS = 900;
/** How long the push from side to side takes, in milliseconds. */
const SWAY_MS = 1500;
/** How often it goes there and back in that time. */
const SWAY_TURNS = 1.5;
/** How far it pushes, as a share of the way to the parameter's limit. */
const SWAY_REACH = 0.6;

let session: Session | null = null;
/** Whether the values are being set from here. */
let writing = false;

/**
 * Shows values without taking them for a change of pose by the user.
 *
 * @param s - The rehearsal.
 * @param values - The values.
 */
function show(s: Session, values: Record<Id, number>): void {
  writing = true;
  studioStore.getState().setValues(values);
  writing = false;
  s.shown = studioStore.getState().values;
}

/**
 * The values once everything has come to rest: the pose, with the expression
 * being tried on.
 *
 * @param s - The rehearsal.
 * @returns The values.
 */
function settled(s: Session): Record<Id, number> {
  const out = { ...s.base };
  const { expression } = useRehearsal.getState();
  const worn = s.model.expressions?.find((e) => e.name === expression);
  for (const p of worn?.parameters ?? []) {
    const def = s.model.parameters.find((d) => d.id === p.id);
    if (!def) continue;
    const value = blendExpressionValue(out[p.id] ?? def.default, p.value, p.blend, 1);
    out[p.id] = constrainParameterValue(def, value);
  }
  return out;
}

/**
 * Whether anything is moving, so that slow work can wait.
 *
 * @returns True during playback.
 */
export function isPlaying(): boolean {
  return !!session?.run;
}

/** Stops playback, leaving what is on screen as it is. */
function halt(): void {
  if (session?.run) cancelAnimationFrame(session.run.frame);
  if (session) session.run = null;
  useRehearsal.setState({ move: null, progress: 0 });
}

/** Ends playback, and the rehearsal too unless an expression is still on. */
function rest(): void {
  const s = session;
  if (!s) return;
  halt();
  show(s, settled(s));
  if (useRehearsal.getState().expression === null) session = null;
}

/** Stops everything and puts the character back as it was posed. */
export function endRehearsal(): void {
  useRehearsal.setState({ expression: null });
  rest();
}

/**
 * Draws the next frame.
 *
 * @param now - Frame time in milliseconds.
 */
function step(now: number): void {
  const s = session;
  const run = s?.run;
  if (!s || !run) return;
  const time = now - run.zero;
  if (time >= run.until) {
    rest();
    return;
  }
  if (run.sway) push(s, run.animator, run.sway, time);
  run.animator.update(time);
  show(s, valuesOf(s.model, run.animator));
  if (run.length > 0)
    useRehearsal.setState(
      time - run.from < run.length
        ? { progress: Math.max(0, time - run.from) / run.length }
        : { move: null, progress: 0 },
    );
  run.frame = requestAnimationFrame(step);
}

/**
 * Pushes parameters from side to side about the pose.
 *
 * @param s - The rehearsal.
 * @param animator - Takes the values.
 * @param sway - What to push.
 * @param time - The run's clock, in milliseconds.
 */
function push(s: Session, animator: Animator, sway: Sway, time: number): void {
  const k = Math.min(1, Math.max(0, (time - sway.start) / SWAY_MS));
  const wave = Math.sin(k * SWAY_TURNS * 2 * Math.PI) * Math.sin(k * Math.PI) * SWAY_REACH;
  for (const id of sway.ids) {
    const def = s.model.parameters.find((p) => p.id === id);
    if (!def) continue;
    const span = wave >= 0 ? def.max - def.default : def.default - def.min;
    animator.setParameter(id, (s.base[id] ?? def.default) + wave * span);
  }
}

/**
 * Reads every parameter from an animator.
 *
 * @param model - The model.
 * @param animator - The animator.
 * @returns Values by parameter id.
 */
function valuesOf(model: Model, animator: Animator): Record<Id, number> {
  return Object.fromEntries(model.parameters.map((p) => [p.id, animator.valueOf(p.id)]));
}

/**
 * Starts playing something, carrying on from what is already playing so that
 * nothing jumps.
 *
 * @param lasts - How long it takes, in milliseconds.
 * @param begin - Starts it on the animator; receives the run.
 * @returns False when nothing is open.
 */
function start(lasts: number, begin: (run: Run) => void): boolean {
  const state = studioStore.getState();
  const model = currentModel(state);
  if (!model || !state.doc) return false;
  session ??= {
    model,
    revision: state.doc.revision,
    base: { ...Object.fromEntries(createDefaultParameterValues(model)), ...state.values },
    shown: state.values,
    run: null,
  };
  const s = session;
  let run = s.run;
  const now = performance.now();
  if (run) {
    cancelAnimationFrame(run.frame);
    // A push that is cut short leaves its parameters where they were.
    for (const id of run.sway?.ids ?? []) run.animator.setParameter(id, s.base[id] ?? 0, 200);
  } else {
    const animator = new Animator(s.model, { idle: false, chatter: false });
    for (const [id, value] of Object.entries(s.base)) animator.setParameter(id, value);
    const { expression } = useRehearsal.getState();
    if (expression !== null) animator.setExpression(expression, 0);
    for (let t = 0; t < WARM_MS; t += WARM_STEP_MS) animator.update(t);
    animator.update(WARM_MS);
    run = { animator, zero: now - WARM_MS, from: 0, until: 0, length: 0, sway: null, frame: 0 };
    s.run = run;
  }
  run.from = Math.max(WARM_MS, now - run.zero);
  run.until = run.from + lasts + AFTER_MS;
  run.length = 0;
  run.sway = null;
  begin(run);
  run.frame = requestAnimationFrame(step);
  return true;
}

/**
 * Plays a move on the character in the viewport.
 *
 * @param move - The move.
 */
export function playMove(move: Pick<Move, 'name' | 'seconds'>): void {
  const length = move.seconds * 1000;
  start(length, (run) => {
    run.length = length;
    run.animator.playMotion(move.name, false);
    useRehearsal.setState({ move: move.name, progress: 0 });
  });
}

/**
 * Tries an expression on the character in the viewport.
 *
 * @param name - The expression, or null to take it off.
 */
export function tryExpression(name: string | null): void {
  start(EXPRESSION_MS, (run) => {
    run.animator.setExpression(name ?? 'neutral');
    useRehearsal.setState({ expression: name, move: null, progress: 0 });
  });
}

/**
 * Pushes parameters from side to side, to see what trails behind them.
 *
 * @param ids - The parameters.
 */
export function swayThrough(ids: readonly Id[]): void {
  start(SWAY_MS, (run) => {
    run.sway = { ids, start: run.from };
    useRehearsal.setState({ move: null, progress: 0 });
  });
}

// Anyone else touching the pose or the model has the last word.
studioStore.subscribe((state, before) => {
  const s = session;
  if (!s || writing) return;
  const model = currentModel(state);
  if (!model || state.doc?.revision !== s.revision) {
    // Another document: its values are not ours to touch.
    halt();
    session = null;
    useRehearsal.setState(RESTING);
    return;
  }
  if (model !== s.model) {
    s.model = model;
    const { expression } = useRehearsal.getState();
    if (!model.expressions?.some((e) => e.name === expression))
      useRehearsal.setState({ expression: null });
    if (s.run) rest();
    return;
  }
  if (state.detail !== before.detail || modeOf(state.tab) !== modeOf(before.tab)) {
    endRehearsal();
    return;
  }
  if (state.values === s.shown) return;
  const changed = Object.fromEntries(
    Object.entries(state.values).filter(([id, value]) => value !== s.shown[id]),
  );
  const { expression } = useRehearsal.getState();
  const worn = model.expressions?.find((e) => e.name === expression)?.parameters ?? [];
  // Posing what an expression moves makes the expression part of the pose.
  if (worn.some((p) => p.id in changed)) {
    s.base = settled(s);
    useRehearsal.setState({ expression: null });
  }
  s.base = { ...s.base, ...changed };
  if (s.run) rest();
  else s.shown = state.values;
  if (useRehearsal.getState().expression === null) session = null;
});

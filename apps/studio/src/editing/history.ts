/**
 * Undo and redo over immutable snapshots. Because edits share unchanged data
 * with earlier versions, keeping whole snapshots costs little.
 *
 * @module
 */

/** One undoable state with a label. */
export interface HistoryEntry<T> {
  /** The state. */
  state: T;
  /** What the edit that produced this state did, such as "Move vertices". */
  label: string;
}

/** An undo history. */
export interface History<T> {
  /** Earlier states, oldest first. */
  past: HistoryEntry<T>[];
  /** The current state. */
  present: HistoryEntry<T>;
  /** Undone states, the next redo first. */
  future: HistoryEntry<T>[];
}

/** How many undo steps are kept. */
export const HISTORY_LIMIT = 200;

/**
 * Starts a history.
 *
 * @param state - The initial state.
 * @param label - Its label.
 * @returns A history with nothing to undo.
 */
export function createHistory<T>(state: T, label = 'Open'): History<T> {
  return { past: [], present: { state, label }, future: [] };
}

/**
 * Records a new state. Clears the redo list. Recording the current state
 * again does nothing.
 *
 * @param history - The history.
 * @param state - The new state.
 * @param label - What the edit did.
 * @returns The new history.
 */
export function pushHistory<T>(history: History<T>, state: T, label: string): History<T> {
  if (state === history.present.state) return history;
  const past = [...history.past, history.present];
  return {
    past: past.length > HISTORY_LIMIT ? past.slice(past.length - HISTORY_LIMIT) : past,
    present: { state, label },
    future: [],
  };
}

/**
 * Replaces the current state without making an undo step, for intermediate
 * states during a drag.
 *
 * @param history - The history.
 * @param state - The state.
 * @returns The new history.
 */
export function replacePresent<T>(history: History<T>, state: T): History<T> {
  return { ...history, present: { ...history.present, state } };
}

/**
 * Steps back.
 *
 * @param history - The history.
 * @returns The new history; unchanged when there is nothing to undo.
 */
export function undo<T>(history: History<T>): History<T> {
  const previous = history.past[history.past.length - 1];
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

/**
 * Steps forward again.
 *
 * @param history - The history.
 * @returns The new history; unchanged when there is nothing to redo.
 */
export function redo<T>(history: History<T>): History<T> {
  const next = history.future[0];
  if (!next) return history;
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
  };
}

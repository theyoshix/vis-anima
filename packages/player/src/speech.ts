/**
 * Speech without audio: a queue of text that the mouth works through at a
 * speaking pace, firing each inline cue when its place in the text is
 * reached. Text can keep arriving while earlier text is being spoken, so an
 * LLM reply can be shown and "spoken" as it streams.
 *
 * No browser dependencies.
 *
 * @module
 */
import type { BridgeCommand, PlacedCue } from '@vis-anima/bridge';
import { characterOpen, MS_PER_CHARACTER } from './lip-sync.js';

/** A mouth opening at an absolute time. */
export interface SpeechKey {
  /** Milliseconds on the caller's clock. */
  time: number;
  /** Opening from 0 to 1. */
  open: number;
}

/** A cue waiting for its moment. */
export interface TimedCue {
  /** Milliseconds on the caller's clock. */
  time: number;
  /** What to do. */
  command: BridgeCommand;
}

/** What the speech is doing this frame. */
export interface SpeechFrame {
  /** Mouth opening from 0 to 1. */
  open: number;
  /** Cues whose time has come, in order. */
  cues: BridgeCommand[];
  /** False once everything queued has been said. */
  speaking: boolean;
}

/** Pause added after sentence-ending punctuation, in milliseconds. */
export const SENTENCE_PAUSE_MS = 250;

/** Text queued for speaking, with its cues. */
export class SpeechQueue {
  /** Speaking pace. */
  msPerCharacter: number;
  #keys: SpeechKey[] = [];
  #cues: TimedCue[] = [];
  /** When the text queued so far finishes. */
  #end = 0;
  /** Start time of each UTF-16 unit queued in the current reply, to place cues by offset. */
  #charTimes: number[] = [];

  /**
   * Creates an empty queue.
   *
   * @param msPerCharacter - Speaking pace.
   */
  constructor(msPerCharacter = MS_PER_CHARACTER) {
    this.msPerCharacter = msPerCharacter;
  }

  /**
   * Adds text to be spoken after whatever is still queued.
   *
   * @param text - Cleaned text (without cues).
   * @param cues - Cues with offsets counted from the start of the reply, as
   *   `CueParser` from `@vis-anima/bridge` gives them.
   * @param now - The current time in milliseconds.
   */
  push(text: string, cues: readonly PlacedCue[], now: number): void {
    let t = Math.max(now, this.#end);
    // Drop the closing key so the mouth flows on into the new text.
    const last = this.#keys[this.#keys.length - 1];
    if (last && last.open === 0 && last.time >= now && this.#end > now) this.#keys.pop();
    else this.#keys.push({ time: t, open: 0 });

    for (const c of text) {
      for (let unit = 0; unit < c.length; unit++) this.#charTimes.push(t);
      this.#keys.push({ time: t + this.msPerCharacter / 2, open: characterOpen(c) });
      t += this.msPerCharacter;
      if ('.!?…'.includes(c)) t += SENTENCE_PAUSE_MS;
    }
    this.#keys.push({ time: t, open: 0 });
    this.#end = t;

    for (const cue of cues) {
      const time = this.#charTimes[cue.offset] ?? t;
      this.#cues.push({ time: Math.max(now, time), command: cue.command });
    }
    this.#cues.sort((a, b) => a.time - b.time);
  }

  /** Starts a new reply: cue offsets count from zero again. */
  newReply(): void {
    this.#charTimes = [];
  }

  /** Drops everything queued. */
  clear(): void {
    this.#keys = [];
    this.#cues = [];
    this.#end = 0;
    this.newReply();
  }

  /**
   * When the queued text finishes.
   *
   * @returns Milliseconds on the caller's clock.
   */
  get end(): number {
    return this.#end;
  }

  /**
   * Advances to a time.
   *
   * @param now - The current time in milliseconds.
   * @returns The mouth opening, the cues now due, and whether speech goes on.
   */
  update(now: number): SpeechFrame {
    const due: BridgeCommand[] = [];
    while (this.#cues.length > 0 && (this.#cues[0] as TimedCue).time <= now)
      due.push((this.#cues.shift() as TimedCue).command);

    // Forget keys that are wholly in the past.
    while (this.#keys.length > 2 && (this.#keys[1] as SpeechKey).time <= now) this.#keys.shift();
    return {
      open: openAt(this.#keys, now),
      cues: due,
      speaking: now < this.#end || this.#cues.length > 0,
    };
  }
}

/**
 * Reads mouth keys at a time.
 *
 * @param keys - Keys in time order.
 * @param now - Milliseconds.
 * @returns Opening, interpolated; 0 outside the keys.
 */
export function openAt(keys: readonly SpeechKey[], now: number): number {
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i] as SpeechKey;
    if (now <= b.time) {
      const a = keys[i - 1] as SpeechKey;
      if (now < a.time) return 0;
      const span = b.time - a.time;
      return span > 0 ? a.open + ((b.open - a.open) * (now - a.time)) / span : b.open;
    }
  }
  return 0;
}

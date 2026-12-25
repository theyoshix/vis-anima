/**
 * Chatter: mouth movement for an avatar that is `talking` while nothing tells
 * it what is being said. Apps that show a streamed reply as text often just
 * set the state (or the mood) to `talking`; without audio or text to follow
 * the mouth would stay shut. Chatter babbles plausible syllables instead:
 * open and close at a speaking pace, short gaps between words and a longer
 * breath now and then.
 *
 * No browser dependencies; randomness comes from an injectable source.
 *
 * @module
 */
import { smoothOpen } from './lip-sync.js';

/** Shortest and longest syllable, in seconds. */
export const CHATTER_SYLLABLE: readonly [min: number, max: number] = [0.11, 0.2];
/** Syllables in a word, fewest and most. */
export const CHATTER_WORD: readonly [min: number, max: number] = [1, 4];
/** Gap between words, in seconds. */
export const CHATTER_WORD_GAP: readonly [min: number, max: number] = [0.05, 0.14];
/** Chance that a word ends a phrase, followed by a breath. */
export const CHATTER_PHRASE_END = 0.15;
/** Breath between phrases, in seconds. */
export const CHATTER_BREATH: readonly [min: number, max: number] = [0.35, 0.7];
/** How open a syllable's vowel is, least and most. */
export const CHATTER_OPEN: readonly [min: number, max: number] = [0.35, 0.95];
/** How open the mouth is on a consonant between syllables of a word. */
export const CHATTER_CONSONANT = 0.08;

/** Plays made-up speech on the mouth. */
export class Chatter {
  readonly #random: () => number;
  /** Seconds at which the current sound ends. */
  #until = 0;
  /** Opening the mouth is heading for. */
  #target = 0;
  /** Syllables left in the current word. */
  #syllables = 0;
  /** Opening this frame, smoothed. */
  #open = 0;
  #last: number | null = null;

  /**
   * Creates a chatter source.
   *
   * @param random - Random number source from 0 to 1.
   */
  constructor(random: () => number = Math.random) {
    this.#random = random;
  }

  /**
   * A random number in a range.
   *
   * @param range - Least and most.
   * @returns A value between them.
   */
  #pick(range: readonly [number, number]): number {
    return range[0] + (range[1] - range[0]) * this.#random();
  }

  /**
   * How open the mouth is now.
   *
   * @returns From 0 to 1.
   */
  get open(): number {
    return this.#open;
  }

  /**
   * Advances the babble.
   *
   * @param seconds - Current time in seconds.
   * @param active - Whether to keep talking; when false the mouth closes and stays shut.
   * @returns The mouth opening, from 0 to 1.
   */
  update(seconds: number, active: boolean): number {
    const step = this.#last === null ? 0 : Math.max(0, seconds - this.#last);
    this.#last = seconds;
    if (!active) {
      this.#target = 0;
      this.#until = seconds;
      this.#syllables = 0;
    } else if (seconds >= this.#until) {
      if (this.#syllables > 0 && this.#target > CHATTER_CONSONANT) {
        // A consonant between syllables: the mouth nearly closes.
        this.#target = CHATTER_CONSONANT;
        this.#until = seconds + this.#pick(CHATTER_SYLLABLE) * 0.4;
      } else if (this.#syllables > 0) {
        // The next syllable of this word.
        this.#syllables--;
        this.#target = this.#pick(CHATTER_OPEN);
        this.#until = seconds + this.#pick(CHATTER_SYLLABLE);
      } else if (this.#target > 0) {
        // The word ends: a gap, sometimes a breath.
        this.#target = 0;
        const breath = this.#random() < CHATTER_PHRASE_END;
        this.#until = seconds + this.#pick(breath ? CHATTER_BREATH : CHATTER_WORD_GAP);
      } else {
        // A new word.
        this.#syllables = Math.round(this.#pick(CHATTER_WORD)) - 1;
        this.#target = this.#pick(CHATTER_OPEN);
        this.#until = seconds + this.#pick(CHATTER_SYLLABLE);
      }
    }
    this.#open = smoothOpen(this.#open, this.#target, step);
    if (this.#open < 0.001) this.#open = 0;
    return this.#open;
  }
}

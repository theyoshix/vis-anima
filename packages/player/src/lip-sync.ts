/**
 * Lip-sync: turning speech into mouth opening, either from live audio (a TTS
 * clip, an `<audio>` element, a microphone) or, when no audio is available,
 * from the text being spoken.
 *
 * The pure functions here have no browser dependencies; {@link AudioLipSync}
 * uses Web Audio.
 *
 * @module
 */

/** Loudness (RMS of samples from -1 to 1) at which the mouth is fully open. */
export const FULL_OPEN_RMS = 0.18;
/** Loudness below which the mouth stays closed, to ignore background noise. */
export const SILENCE_RMS = 0.015;
/** How quickly the mouth opens, in 1/seconds. Higher is snappier. */
export const OPEN_RATE = 30;
/** How quickly the mouth closes, in 1/seconds. Lower than opening so speech doesn't flutter. */
export const CLOSE_RATE = 14;
/** Default speaking speed for {@link textMouthTimeline}, in milliseconds per character. */
export const MS_PER_CHARACTER = 65;

/**
 * Computes the loudness of audio samples.
 *
 * @param samples - Samples from -1 to 1.
 * @returns Root mean square.
 */
export function rms(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i] ?? 0;
    sum += s * s;
  }
  return Math.sqrt(sum / samples.length);
}

/**
 * Maps loudness to mouth opening.
 *
 * @param loudness - RMS loudness.
 * @param gain - Sensitivity multiplier; raise it for quiet sources.
 * @returns Mouth opening from 0 to 1.
 */
export function loudnessToOpen(loudness: number, gain = 1): number {
  const level = loudness * gain;
  if (level <= SILENCE_RMS) return 0;
  return Math.min(1, (level - SILENCE_RMS) / (FULL_OPEN_RMS - SILENCE_RMS));
}

/**
 * Moves the mouth towards a target, opening faster than it closes.
 *
 * @param current - Current opening.
 * @param target - Target opening.
 * @param seconds - Time since the last step.
 * @returns The new opening.
 */
export function smoothOpen(current: number, target: number, seconds: number): number {
  const rate = target > current ? OPEN_RATE : CLOSE_RATE;
  const k = 1 - Math.exp(-rate * Math.max(0, seconds));
  return current + (target - current) * k;
}

/** A mouth opening at a moment. */
export interface MouthKey {
  /** Milliseconds from the start. */
  time: number;
  /** Opening from 0 to 1. */
  open: number;
}

/**
 * Plans mouth movement for text spoken without audio: open on vowels, half
 * open on most consonants, closed on lip consonants (m, b, p), spaces and
 * punctuation.
 *
 * @param text - What is being said.
 * @param durationMs - How long saying it takes; defaults to {@link MS_PER_CHARACTER} per character.
 * @returns Keys in time order, starting and ending closed.
 */
export function textMouthTimeline(text: string, durationMs?: number): MouthKey[] {
  const characters = [...text];
  const total = durationMs ?? characters.length * MS_PER_CHARACTER;
  const step = characters.length > 0 ? total / characters.length : 0;
  const keys: MouthKey[] = [{ time: 0, open: 0 }];
  characters.forEach((c, i) => keys.push({ time: (i + 0.5) * step, open: characterOpen(c) }));
  keys.push({ time: total, open: 0 });
  return keys;
}

/**
 * How open the mouth is for one character.
 *
 * @param c - A character.
 * @returns Opening from 0 to 1.
 */
export function characterOpen(c: string): number {
  const lower = c.toLowerCase();
  if ('aeiouyàáâäãåèéêëìíîïòóôöõùúûüæœ'.includes(lower))
    return lower === 'i' || lower === 'u' ? 0.6 : 1;
  if ('mbp'.includes(lower)) return 0;
  if (/\p{L}|\p{N}/u.test(c)) return /\p{Script=Latin}/u.test(c) ? 0.35 : 0.7;
  return 0;
}

/**
 * Reads a mouth timeline at a time.
 *
 * @param keys - Keys from {@link textMouthTimeline}.
 * @param timeMs - Milliseconds from the start.
 * @returns Opening from 0 to 1, interpolated between keys; 0 outside the timeline.
 */
export function mouthOpenAt(keys: readonly MouthKey[], timeMs: number): number {
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i] as MouthKey;
    if (timeMs <= b.time) {
      const a = keys[i - 1] as MouthKey;
      if (timeMs < a.time) return 0;
      const span = b.time - a.time;
      return span > 0 ? a.open + ((b.open - a.open) * (timeMs - a.time)) / span : b.open;
    }
  }
  return 0;
}

/** Audio that lip-sync can follow. */
export type LipSyncSource = HTMLMediaElement | MediaStream | AudioNode;

/** Options for {@link AudioLipSync}. */
export interface AudioLipSyncOptions {
  /** Audio context to use; one is created when omitted. */
  context?: AudioContext;
  /** Sensitivity multiplier. Defaults to 1. */
  gain?: number;
}

/**
 * Follows the loudness of an audio source.
 *
 * An `<audio>` or `<video>` element is routed through Web Audio and still
 * plays to the speakers; a media stream (such as a microphone) is only
 * listened to; an audio node is tapped and left connected as it was.
 */
export class AudioLipSync {
  /** The audio context in use. */
  readonly context: AudioContext;
  /** Sensitivity multiplier. */
  gain: number;
  readonly #analyser: AnalyserNode;
  readonly #input: AudioNode;
  readonly #ownsContext: boolean;
  readonly #samples: Float32Array<ArrayBuffer>;
  #open = 0;

  /**
   * Starts listening.
   *
   * @param source - The audio to follow.
   * @param options - Context and sensitivity.
   */
  constructor(source: LipSyncSource, options: AudioLipSyncOptions = {}) {
    this.#ownsContext = !options.context;
    this.context = options.context ?? new AudioContext();
    this.gain = options.gain ?? 1;
    this.#analyser = this.context.createAnalyser();
    this.#analyser.fftSize = 1024;
    this.#samples = new Float32Array(this.#analyser.fftSize);

    if (source instanceof AudioNode) {
      this.#input = source;
    } else if (source instanceof MediaStream) {
      this.#input = this.context.createMediaStreamSource(source);
    } else {
      this.#input = this.context.createMediaElementSource(source);
      this.#input.connect(this.context.destination);
    }
    this.#input.connect(this.#analyser);
    // Browsers start contexts suspended until a user gesture; try to resume.
    if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
  }

  /**
   * Reads the current loudness and returns the smoothed mouth opening.
   *
   * @param seconds - Time since the last call.
   * @returns Opening from 0 to 1.
   */
  sample(seconds: number): number {
    this.#analyser.getFloatTimeDomainData(this.#samples);
    this.#open = smoothOpen(this.#open, loudnessToOpen(rms(this.#samples), this.gain), seconds);
    return this.#open;
  }

  /** Stops listening. Media elements keep playing to the speakers. */
  dispose(): void {
    this.#input.disconnect(this.#analyser);
    if (this.#ownsContext && !(this.#input instanceof MediaElementAudioSourceNode))
      void this.context.close();
  }
}

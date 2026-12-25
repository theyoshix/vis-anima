/**
 * Expression synonyms: when an app or an LLM asks for a face the model does
 * not have by that name, the nearest one it does have is used instead. So
 * `concerned` falls back to `worried`, then `sad`; `shocked` to `surprised`.
 *
 * @module
 */
import { wordForms } from './commands.js';

/**
 * For each expression name, the names to try in order when a model lacks it.
 * Keys and values are lower case.
 */
export const EXPRESSION_SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  happy: ['joyful', 'glad', 'cheerful', 'smile', 'excited'],
  joyful: ['happy', 'excited'],
  glad: ['happy'],
  cheerful: ['happy', 'excited'],
  smile: ['happy'],
  smiling: ['happy'],
  excited: ['happy', 'surprised'],
  laughing: ['laugh', 'happy', 'excited'],
  laugh: ['laughing', 'happy'],
  giggling: ['laughing', 'happy'],
  sad: ['unhappy', 'concerned', 'crying'],
  unhappy: ['sad'],
  upset: ['sad', 'angry'],
  crying: ['tearful', 'sad'],
  tearful: ['crying', 'sad'],
  concerned: ['worried', 'sad', 'nervous'],
  worried: ['concerned', 'nervous', 'sad'],
  anxious: ['nervous', 'worried', 'concerned'],
  nervous: ['anxious', 'worried', 'concerned', 'embarrassed'],
  scared: ['afraid', 'frightened', 'nervous', 'surprised'],
  afraid: ['scared', 'frightened', 'nervous'],
  frightened: ['scared', 'afraid', 'nervous'],
  angry: ['mad', 'annoyed', 'determined'],
  mad: ['angry'],
  annoyed: ['angry', 'pout'],
  irritated: ['annoyed', 'angry'],
  frustrated: ['annoyed', 'angry'],
  pout: ['sulky', 'annoyed', 'sad'],
  sulky: ['pout', 'sad'],
  grumpy: ['pout', 'annoyed', 'angry'],
  surprised: ['shocked', 'amazed'],
  shocked: ['surprised', 'scared'],
  amazed: ['surprised', 'excited'],
  astonished: ['surprised'],
  embarrassed: ['shy', 'flustered', 'nervous'],
  shy: ['embarrassed', 'flustered'],
  flustered: ['embarrassed', 'shy', 'nervous'],
  blushing: ['embarrassed', 'shy'],
  blush: ['blushing', 'embarrassed', 'shy'],
  frown: ['sad', 'annoyed', 'concerned'],
  cry: ['crying', 'sad'],
  grin: ['happy', 'smug', 'excited'],
  smirk: ['smug'],
  gasp: ['surprised', 'scared'],
  yawn: ['sleepy', 'bored'],
  sulk: ['pout', 'sulky', 'sad'],
  beam: ['happy', 'excited'],
  confused: ['puzzled', 'curious'],
  puzzled: ['confused', 'curious'],
  curious: ['interested', 'confused', 'surprised'],
  interested: ['curious', 'happy'],
  focused: ['determined', 'serious'],
  determined: ['focused', 'serious'],
  serious: ['focused', 'determined'],
  smug: ['proud', 'confident', 'happy'],
  proud: ['smug', 'confident', 'happy'],
  confident: ['smug', 'determined'],
  sleepy: ['tired', 'drowsy', 'bored'],
  tired: ['sleepy', 'bored'],
  drowsy: ['sleepy'],
  bored: ['tired', 'sleepy'],
  // Moods apps often track, which are states or blends rather than faces.
  thinking: ['pondering', 'curious', 'focused', 'confused'],
  pondering: ['thinking', 'curious', 'confused'],
  listening: ['attentive', 'curious', 'focused'],
  attentive: ['curious', 'focused'],
  content: ['happy', 'smug'],
  relaxed: ['content', 'happy', 'sleepy'],
  grateful: ['thankful', 'happy', 'embarrassed'],
  thankful: ['grateful', 'happy'],
  loving: ['love', 'embarrassed', 'happy'],
  love: ['loving', 'embarrassed', 'happy'],
  sorry: ['apologetic', 'concerned', 'sad'],
  apologetic: ['sorry', 'concerned', 'sad'],
  disgusted: ['annoyed', 'angry', 'pout'],
  disappointed: ['sad', 'pout'],
  wink: ['winking', 'smug'],
  winking: ['wink'],
};

/**
 * Finds the expression to use for a requested name: the model's own one of
 * that name (ignoring case), or else the first synonym it has; then the same
 * for the name's base form (`smiles`, `laughing`, `blushes`).
 *
 * @param name - The requested name.
 * @param available - The model's expression names.
 * @returns The model's name to use, or undefined when nothing fits.
 */
export function resolveExpressionName(
  name: string,
  available: readonly string[],
): string | undefined {
  const wanted = name.trim().toLowerCase();
  /**
   * Finds one of the model's names, ignoring case.
   *
   * @param n - Lower-case name.
   * @returns The model's spelling, or undefined.
   */
  const find = (n: string) => available.find((a) => a.toLowerCase() === n);
  // As written, then as a verb's base form: "smiles" is "smile", "laughs" is "laugh".
  for (const form of wordForms(wanted)) {
    const exact = find(form);
    if (exact !== undefined) return exact;
    for (const alternative of EXPRESSION_SYNONYMS[form] ?? []) {
      const found = find(alternative);
      if (found !== undefined) return found;
    }
  }
  return undefined;
}

/** Words that mean the resting face when the model has no expression so named. */
export const NEUTRAL_NAMES: readonly string[] = [
  'neutral',
  'calm',
  'normal',
  'default',
  'reset',
  'rest',
  'plain',
  'blank',
  'none',
];

/**
 * Whether a name asks for the resting face.
 *
 * @param name - The requested name.
 * @returns True for `neutral`, an empty name, or one of {@link NEUTRAL_NAMES}.
 */
export function isNeutralName(name: string): boolean {
  const wanted = name.trim().toLowerCase();
  return wanted === '' || NEUTRAL_NAMES.includes(wanted);
}

/**
 * Words that soften or strengthen an expression in a cue, with the strength
 * they give: `[a bit sad]` is `sad` at 0.4.
 */
export const INTENSITY_WORDS: Readonly<Record<string, number>> = {
  slightly: 0.35,
  'a bit': 0.4,
  'a little': 0.4,
  'a little bit': 0.35,
  'kind of': 0.5,
  kinda: 0.5,
  'sort of': 0.5,
  somewhat: 0.6,
  mildly: 0.4,
  quite: 0.85,
  very: 1,
  really: 1,
  so: 1,
  extremely: 1,
  super: 1,
};

/** A cue with its intensity word taken off. */
export interface SoftenedCue {
  /** The cue without the word. */
  rest: string;
  /** The strength the word gives, from 0 to 1. */
  intensity: number;
}

/**
 * Splits a leading intensity word off a cue: `a bit sad` gives `sad` at 0.4.
 *
 * @param text - Lower-case cue text.
 * @returns The rest of the text and the strength, or undefined when there is no such word.
 */
export function splitIntensity(text: string): SoftenedCue | undefined {
  // A phrase sorts after every phrase it starts with, so reversed order tries
  // "a little bit" before "a little".
  const words = Object.keys(INTENSITY_WORDS).sort().reverse();
  for (const word of words) {
    if (text.startsWith(`${word} `)) {
      const rest = text.slice(word.length + 1).trim();
      if (rest) return { rest, intensity: INTENSITY_WORDS[word] ?? 1 };
    }
  }
  return undefined;
}

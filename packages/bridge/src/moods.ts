/**
 * Moods: one word an app already tracks for its companion (`thinking`,
 * `happy`, `concerned`…) turned into what the avatar should do. A
 * conversational state is used as one, with a resting face; anything else
 * becomes an expression (a similar one when the model lacks that name), from
 * the idle state, with a fitting gesture for emphasis when there is one.
 *
 * @module
 */
import {
  findGesture,
  isAvatarState,
  type AvatarState,
  type BridgeCommand,
  type GestureName,
} from './commands.js';
import { isNeutralName, splitIntensity } from './synonyms.js';

/** Gestures that go with a mood when it starts, by mood name (lower case). */
export const MOOD_GESTURES: Readonly<Record<string, GestureName>> = {
  curious: 'tilt',
  confused: 'tilt',
  puzzled: 'tilt',
  focused: 'lean_in',
  interested: 'lean_in',
  attentive: 'lean_in',
  sad: 'sigh',
  tired: 'sigh',
  disappointed: 'sigh',
  grateful: 'bow',
  thankful: 'bow',
  sorry: 'bow',
  apologetic: 'bow',
  excited: 'bounce',
  surprised: 'double_take',
  shocked: 'double_take',
  agreeing: 'nod',
  unsure: 'shrug',
  indifferent: 'shrug',
  alert: 'perk',
  playful: 'wag',
  delighted: 'wag',
  intrigued: 'perk',
  celebrating: 'cheer',
  triumphant: 'cheer',
  proud: 'cheer',
  welcoming: 'open_arms',
  greeting: 'wave',
  farewell: 'wave',
};

/** Strength of a mood's expression unless asked otherwise: clear, not exaggerated. */
export const MOOD_INTENSITY = 0.7;

/** What the avatar does for a mood. */
export interface MoodPlan {
  /** The conversational state. */
  state: AvatarState;
  /** Expression name, or `neutral`. */
  expression: string;
  /** Expression strength, from 0 to 1. */
  intensity: number;
  /** A gesture to play as the mood starts, if one fits. */
  gesture?: GestureName;
}

/** Options for {@link moodPlan}. */
export interface MoodOptions {
  /**
   * Expression strength from 0 to 1. Defaults to a strength written in the
   * mood (`happy:0.4`, `a bit happy`), else {@link MOOD_INTENSITY}.
   */
  intensity?: number;
}

/**
 * Works out what the avatar does for a mood.
 *
 * @param mood - A state (`idle`, `listening`, `thinking`, `talking`), an
 *   expression or mood name, or a gesture name; optionally with a strength,
 *   as in cues: `happy:0.4`, `a bit sad`, `very excited`.
 * @param options - Strength.
 * @returns The state, expression and gesture.
 */
export function moodPlan(mood: string, options: MoodOptions = {}): MoodPlan {
  let name = mood.trim().toLowerCase();
  let written: number | undefined;
  const colon = /^(.+?)\s*:\s*(\d*\.?\d+)$/.exec(name);
  if (colon) {
    name = (colon[1] as string).trim();
    written = Number(colon[2]);
  } else {
    const soft = splitIntensity(name);
    if (soft) {
      name = soft.rest;
      written = soft.intensity;
    }
  }
  if (isAvatarState(name)) return { state: name, expression: 'neutral', intensity: 1 };
  if (isNeutralName(name)) return { state: 'idle', expression: 'neutral', intensity: 1 };
  const gesture = MOOD_GESTURES[name] ?? findGesture(name);
  return {
    state: 'idle',
    expression: name,
    intensity: Math.max(0, Math.min(1, options.intensity ?? written ?? MOOD_INTENSITY)),
    ...(gesture ? { gesture } : {}),
  };
}

/**
 * The commands that show a mood, for apps that send commands rather than
 * setting the player's `mood`.
 *
 * @param mood - See {@link moodPlan}.
 * @param options - Strength.
 * @returns `set_state`, `set_expression`, then `play_motion` when a gesture fits.
 */
export function moodCommands(mood: string, options: MoodOptions = {}): BridgeCommand[] {
  const plan = moodPlan(mood, options);
  const commands: BridgeCommand[] = [
    { type: 'set_state', state: plan.state },
    plan.expression === 'neutral'
      ? { type: 'set_expression', name: 'neutral' }
      : { type: 'set_expression', name: plan.expression, intensity: plan.intensity },
  ];
  if (plan.gesture) commands.push({ type: 'play_motion', name: plan.gesture });
  return commands;
}

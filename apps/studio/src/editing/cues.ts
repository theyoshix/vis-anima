/**
 * Fitting a move to what the character is told to say, for trying a line out
 * without writing cues.
 *
 * @module
 */
import type { GestureName } from '@vis-anima/bridge';

/** What a line sounds like, and the gesture that goes with it. */
const FITTING: readonly (readonly [RegExp, GestureName])[] = [
  [/^(hi|hiya|hey|hello|bye|goodbye|good (morning|afternoon|evening|night)|see you)\b/i, 'wave'],
  [/\b(yay|hooray|woohoo|congratulations|we did it)\b/i, 'cheer'],
  [/^(welcome|ta-?da)\b/i, 'open_arms'],
  [/^(thanks|thank you|sorry|i'm sorry)\b/i, 'bow'],
  [/^(yes|yeah|yep|sure|of course)\b/i, 'nod'],
  [/^(no|nope|never)\b/i, 'shake'],
  [/\b(who knows|no idea|i don't know|whatever)\b/i, 'shrug'],
  [/\?\s*$/, 'tilt'],
];

/**
 * Adds a cue for a fitting gesture to a line that has no cues of its own.
 *
 * @param line - What to say.
 * @param can - Names of the moves the character can do.
 * @returns The line, starting with a cue when one fits.
 */
export function withCue(line: string, can: readonly string[]): string {
  if (/\[[^\]]+\]/.test(line)) return line;
  const text = line.trim().replace(/’/g, "'");
  const found = FITTING.find(([pattern, name]) => can.includes(name) && pattern.test(text));
  return found ? `[${found[1]}] ${line}` : line;
}

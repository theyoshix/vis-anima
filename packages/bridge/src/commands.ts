/**
 * The commands an LLM (or any app) can send to an avatar, and a validator
 * that turns untrusted JSON into a typed command.
 *
 * @module
 */

/** Set raw parameter values, optionally easing over time. */
export interface SetParametersCommand {
  /** Discriminator. */
  type: 'set_parameters';
  /** Parameter id to target value. */
  values: Record<string, number>;
  /** Ease-in time in milliseconds. 0 or omitted means instant. */
  durationMs?: number;
}

/** Switch to a named expression authored on the model. */
export interface SetExpressionCommand {
  /** Discriminator. */
  type: 'set_expression';
  /** Expression name, such as `happy`. `neutral` clears expressions. */
  name: string;
  /** Blend time in milliseconds. */
  durationMs?: number;
  /** Strength from 0 to 1: 0.3 is a hint of the expression, 1 is the full expression. Defaults to 1. */
  intensity?: number;
}

/**
 * Play a motion authored on the model, or one of the built-in
 * {@link GESTURES} when the model has no motion of that name.
 */
export interface PlayMotionCommand {
  /** Discriminator. */
  type: 'play_motion';
  /** Motion or gesture name, such as `wave` or `nod`. */
  name: string;
  /** Repeat until another motion is played. */
  loop?: boolean;
}

/** Point the head and eyes at a spot. */
export interface LookAtCommand {
  /** Discriminator. */
  type: 'look_at';
  /** Horizontal target from -1 (avatar's left edge of view) to 1 (right). */
  x: number;
  /** Vertical target from -1 (down) to 1 (up). */
  y: number;
}

/** Drive the mouth directly, for lip-sync. */
export interface SetMouthCommand {
  /** Discriminator. */
  type: 'set_mouth';
  /** How open the mouth is, from 0 to 1. */
  open: number;
  /** Mouth shape from -1 (frown) to 1 (smile). */
  form?: number;
}

/**
 * What the avatar is doing in the conversation. Usually set by the app, not
 * the LLM: `thinking` while waiting for a reply, `talking` while speaking it,
 * `listening` while the user types or speaks, `idle` otherwise. Each state
 * has its own body language.
 */
export type AvatarState = 'idle' | 'listening' | 'thinking' | 'talking';

/** Every avatar state. */
export const AVATAR_STATES = [
  'idle',
  'listening',
  'thinking',
  'talking',
] as const satisfies readonly AvatarState[];

/** Change the avatar's conversational state. */
export interface SetStateCommand {
  /** Discriminator. */
  type: 'set_state';
  /** The new state. */
  state: AvatarState;
}

/** A gesture every model can perform, without any authored motion. */
export interface GestureInfo {
  /** Name, used with `play_motion`. */
  name: string;
  /** What it looks like, written for the LLM. */
  description: string;
  /** Parameters it needs, any one of them; without them it does nothing worth offering. */
  needs?: readonly string[];
}

/**
 * Gestures built into the player. They move the standard head, body, eye
 * and arm parameters, so they work on any model that has those; `perk` and
 * `wag` need animal ears or a tail, and `wave`, `cheer` and `open_arms` arms.
 */
export const GESTURES = [
  { name: 'nod', description: 'nod yes' },
  { name: 'shake', description: 'shake the head no' },
  { name: 'tilt', description: 'tilt the head, curious or puzzled' },
  { name: 'bounce', description: 'a small excited hop' },
  { name: 'sigh', description: 'a tired or exasperated sigh' },
  { name: 'lean_in', description: 'lean in, interested' },
  { name: 'double_take', description: 'a startled double take' },
  { name: 'shrug', description: "shrug the shoulders: who knows, or it's no big deal" },
  { name: 'bow', description: 'a polite bow, for a greeting, thanks or an apology' },
  {
    name: 'perk',
    description: 'perk up, ears twitching: something caught your attention',
    needs: ['ParamEarL', 'ParamEarR'],
  },
  { name: 'wag', description: 'wag the tail, happy or playful', needs: ['ParamTailWag'] },
  {
    name: 'wave',
    description: 'raise a hand and wave: hello, goodbye, or over here',
    needs: ['ParamArmLA', 'ParamArmRA'],
  },
  {
    name: 'cheer',
    description: 'throw both arms up: celebrating, yay',
    needs: ['ParamArmLA', 'ParamArmRA'],
  },
  {
    name: 'open_arms',
    description: 'open the arms wide: welcome, ta-da, or here I am',
    needs: ['ParamArmLA', 'ParamArmRA'],
  },
] as const satisfies readonly GestureInfo[];

/** Name of a built-in gesture. */
export type GestureName = (typeof GESTURES)[number]['name'];

/** Any command the bridge understands. */
export type BridgeCommand =
  | SetParametersCommand
  | SetExpressionCommand
  | PlayMotionCommand
  | LookAtCommand
  | SetMouthCommand
  | SetStateCommand;

/** Every command type, in a stable order. */
export const COMMAND_TYPES = [
  'set_parameters',
  'set_expression',
  'play_motion',
  'look_at',
  'set_mouth',
  'set_state',
] as const satisfies readonly BridgeCommand['type'][];

/** Thrown when input cannot be turned into a valid command. */
export class BridgeCommandError extends Error {
  /**
   * Creates the error.
   *
   * @param message - What was wrong with the input.
   */
  constructor(message: string) {
    super(message);
    this.name = 'BridgeCommandError';
  }
}

/**
 * Validates untrusted input (such as an LLM tool call) and returns a typed command.
 *
 * Numbers are clamped to their documented ranges rather than rejected, since
 * language models often overshoot slightly.
 *
 * @param type - The command type, usually the tool name the LLM called.
 * @param input - The command's arguments.
 * @returns The validated command.
 * @throws BridgeCommandError when the type is unknown or a required field is missing or the wrong type.
 */
export function parseCommand(type: string, input: unknown): BridgeCommand {
  const args = asRecord(input);
  switch (type) {
    case 'set_parameters': {
      const raw = asRecord(args['values'], 'values');
      const values: Record<string, number> = {};
      for (const [id, v] of Object.entries(raw)) values[id] = requireNumber(v, `values.${id}`);
      return withOptional({ type, values }, 'durationMs', optionalDuration(args));
    }
    case 'set_expression':
      return withOptional(
        withOptional(
          { type, name: requireString(args['name'], 'name') },
          'durationMs',
          optionalDuration(args),
        ),
        'intensity',
        args['intensity'] === undefined
          ? undefined
          : clamp(requireNumber(args['intensity'], 'intensity'), 0, 1),
      );
    case 'play_motion':
      return withOptional(
        { type, name: requireString(args['name'], 'name') },
        'loop',
        args['loop'] === undefined ? undefined : Boolean(args['loop']),
      );
    case 'look_at':
      return {
        type,
        x: clamp(requireNumber(args['x'], 'x'), -1, 1),
        y: clamp(requireNumber(args['y'], 'y'), -1, 1),
      };
    case 'set_mouth':
      return withOptional(
        { type, open: clamp(requireNumber(args['open'], 'open'), 0, 1) },
        'form',
        args['form'] === undefined ? undefined : clamp(requireNumber(args['form'], 'form'), -1, 1),
      );
    case 'set_state': {
      const state = requireString(args['state'], 'state');
      if (!isAvatarState(state))
        throw new BridgeCommandError(`"state" must be one of ${AVATAR_STATES.join(', ')}.`);
      return { type, state };
    }
    default:
      throw new BridgeCommandError(`Unknown command type "${type}".`);
  }
}

/**
 * Returns a copy of `base` with `key` set, or `base` unchanged when the value is undefined.
 *
 * @param base - The object to extend.
 * @param key - The optional field to set.
 * @param value - The value, or undefined to leave the field out.
 * @returns The object, with the field when a value was given.
 */
export function withOptional<T extends object, K extends string, V>(
  base: T,
  key: K,
  value: V | undefined,
): T & Partial<Record<K, V>> {
  return value === undefined ? base : { ...base, [key]: value };
}

/**
 * Reads the optional `durationMs` field.
 *
 * @param args - Command arguments.
 * @returns A non-negative duration, or undefined when absent.
 */
export function optionalDuration(args: Record<string, unknown>): number | undefined {
  const v = args['durationMs'];
  return v === undefined ? undefined : Math.max(0, requireNumber(v, 'durationMs'));
}

/**
 * Checks that a value is a plain object.
 *
 * @param value - The value to check.
 * @param field - Field name for the error message.
 * @returns The value as a record.
 */
export function asRecord(value: unknown, field = 'input'): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new BridgeCommandError(`"${field}" must be an object.`);
  }
  return value as Record<string, unknown>;
}

/**
 * Checks that a value is a finite number.
 *
 * @param value - The value to check.
 * @param field - Field name for the error message.
 * @returns The number.
 */
export function requireNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new BridgeCommandError(`"${field}" must be a finite number.`);
  }
  return value;
}

/**
 * Checks that a value is a non-empty string.
 *
 * @param value - The value to check.
 * @param field - Field name for the error message.
 * @returns The string.
 */
export function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new BridgeCommandError(`"${field}" must be a non-empty string.`);
  }
  return value;
}

/**
 * Restricts a number to a range.
 *
 * @param value - The number.
 * @param min - Lower bound.
 * @param max - Upper bound.
 * @returns The number, clamped.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Checks whether a string is an avatar state.
 *
 * @param value - The string.
 * @returns True for one of {@link AVATAR_STATES}.
 */
export function isAvatarState(value: string): value is AvatarState {
  return (AVATAR_STATES as readonly string[]).includes(value);
}

/**
 * The base forms a verb-like word may come from, so that `nods`, `nodding`,
 * `shrugged` and `leaning in` find `nod`, `shrug` and `lean_in`. Each word of
 * the name is tried as written, then without `s`, `es`, `ing` or `ed`
 * (restoring a dropped `e` or undoing a doubled consonant).
 *
 * @param word - One lower-case word.
 * @returns Candidate base forms, the word itself first.
 */
export function wordForms(word: string): string[] {
  const forms = [word];
  for (const ending of ['ing', 'ed', 'es', 's']) {
    if (!word.endsWith(ending) || word.length <= ending.length + 2) continue;
    const stem = word.slice(0, -ending.length);
    forms.push(stem);
    if (ending === 'ing' || ending === 'ed') {
      forms.push(`${stem}e`);
      if (stem.at(-1) === stem.at(-2)) forms.push(stem.slice(0, -1));
    }
  }
  return forms;
}

/**
 * Finds a built-in gesture by name, ignoring case, and accepting verb forms
 * such as `nods`, `shrugging` or `leans in`.
 *
 * @param name - The name.
 * @returns The gesture name in its canonical form, or undefined.
 */
export function findGesture(name: string): GestureName | undefined {
  const words = name
    .toLowerCase()
    .trim()
    .split(/[\s_-]+/);
  /**
   * Every way of writing the name from its words' forms.
   *
   * @param i - The first word still to place.
   * @returns Joined candidates.
   */
  const joined = (i: number): string[] => {
    if (i >= words.length) return [''];
    const rest = joined(i + 1);
    return wordForms(words[i] ?? '').flatMap((w) => rest.map((r) => (r ? `${w}_${r}` : w)));
  };
  for (const candidate of joined(0)) {
    const found = GESTURES.find((g) => g.name === candidate);
    if (found) return found.name;
  }
  // "perks up", "shrugs off": the verb alone.
  const last = words[words.length - 1] ?? '';
  if (words.length > 1 && TRAILING_PARTICLES.includes(last))
    return findGesture(words.slice(0, -1).join(' '));
  return undefined;
}

/** Words that may follow a gesture's verb without changing it: `perks up`. */
export const TRAILING_PARTICLES: readonly string[] = ['up', 'off', 'away', 'again'];

/**
 * Inline cues: short tags such as `[happy]`, `[smug:0.4]`, `[nod]` or
 * `[look:left]` that an LLM writes inside its reply to act while it talks.
 *
 * Tool calls are good for deliberate actions, but they arrive before or after
 * the text. Cues sit at the exact point in the sentence where the face should
 * change, so they can fire as that part is spoken. {@link CueParser} strips
 * them from a streamed reply and says where each one was; unknown bracketed
 * text (such as `[sic]` or a markdown link) stays in the text.
 *
 * @module
 */
import { clamp, findGesture, type BridgeCommand, type LookAtCommand } from './commands.js';
import { isNeutralName, resolveExpressionName, splitIntensity } from './synonyms.js';
import { gesturesFor, type ModelAbilities } from './tools.js';

/** Longest cue body (the text between the brackets) the parser looks for. */
export const MAX_CUE_LENGTH = 40;

/** Named directions for `[look:…]` cues, as `look_at` coordinates. */
export const LOOK_DIRECTIONS: Readonly<Record<string, readonly [number, number]>> = {
  ahead: [0, 0],
  you: [0, 0],
  left: [-0.8, 0],
  right: [0.8, 0],
  up: [0, 0.7],
  down: [0, -0.7],
  away: [0.7, 0.4],
};

/** A cue found in the text. */
export interface PlacedCue {
  /** Position in the cleaned text (UTF-16 units from the start of the whole reply) where it was. */
  offset: number;
  /** What to do. */
  command: BridgeCommand;
}

/** Cleaned text and the cues taken out of it. */
export interface CueChunk {
  /** Text with the cues removed. */
  text: string;
  /** The cues, in order. */
  cues: PlacedCue[];
}

/**
 * Turns the text between brackets into a command, if it is a cue.
 *
 * Recognised, ignoring case:
 * - `neutral`, or an expression name, optionally with a strength: `happy:0.5`
 *   or `a bit happy`;
 * - a motion name or built-in gesture: `nod`, `wave`;
 * - `look:left` (also `right`, `up`, `down`, `ahead`, `you`, `away`) or `look:0.5,-0.2`,
 *   or written out: `looks away`, `glancing left`, `looks at you`.
 *
 * Expressions win over motions of the same name. A name the model has no
 * expression or motion for falls back to a synonym expression (`worried` to
 * `concerned` or `sad`), see `EXPRESSION_SYNONYMS`. A leading word such as
 * `a bit` or `very` sets the strength (`[a bit sad]`), and words such as
 * `calm` mean `neutral` when the model has no expression so named.
 *
 * @param body - The text inside the brackets.
 * @param abilities - The model's expression and motion names.
 * @returns The command, or null when this is ordinary text.
 */
export function cueCommand(body: string, abilities: ModelAbilities): BridgeCommand | null {
  const trimmed = body.trim();
  const colon = trimmed.indexOf(':');
  const head = (colon < 0 ? trimmed : trimmed.slice(0, colon)).trim().toLowerCase();
  const arg = colon < 0 ? undefined : trimmed.slice(colon + 1).trim();
  if (head === '') return null;

  if (head === 'look') return arg === undefined ? null : lookCue(arg);
  // Written out: "looks away", "looking up at you", "glances left".
  const phrase =
    /^(?:look|looks|looking|looked|glance|glances|glancing|glanced)\s+(?:at\s+|to\s+(?:the\s+)?)?(\w+)(?:\s+at\s+you)?$/.exec(
      head,
    );
  if (phrase && arg === undefined && phrase[1] && LOOK_DIRECTIONS[phrase[1]])
    return lookCue(phrase[1]);

  const expressions = abilities.expressions ?? [];
  const motion = abilities.motions?.find((m) => m.toLowerCase() === head) ?? findGesture(head);
  // An exact expression first, then a motion or gesture, then a synonym or
  // a word for the resting face; "a bit sad" is sad at a lower strength.
  const exact = expressions.find((e) => e.toLowerCase() === head);
  const softened = exact || motion ? undefined : splitIntensity(head);
  const name = softened?.rest ?? head;
  const expression =
    exact ??
    (motion === undefined
      ? (resolveExpressionName(name, expressions) ?? (isNeutralName(name) ? 'neutral' : undefined))
      : undefined);
  if (expression !== undefined) {
    if (arg === undefined)
      return softened && expression !== 'neutral'
        ? { type: 'set_expression', name: expression, intensity: softened.intensity }
        : { type: 'set_expression', name: expression };
    const intensity = Number(arg);
    if (arg === '' || !Number.isFinite(intensity)) return null;
    return { type: 'set_expression', name: expression, intensity: clamp(intensity, 0, 1) };
  }
  if (arg !== undefined) return null;
  return motion === undefined ? null : { type: 'play_motion', name: motion };
}

/**
 * Reads the argument of a `[look:…]` cue.
 *
 * @param arg - A direction name or `x,y`.
 * @returns The command, or null when it is not understood.
 */
export function lookCue(arg: string): LookAtCommand | null {
  const named = LOOK_DIRECTIONS[arg.toLowerCase()];
  if (named) return { type: 'look_at', x: named[0], y: named[1] };
  const parts = arg.split(',').map((p) => Number(p.trim()));
  const [x, y] = parts;
  if (parts.length !== 2 || x === undefined || y === undefined) return null;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { type: 'look_at', x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
}

/**
 * Takes cues out of a reply as it streams in.
 *
 * Feed each chunk to {@link CueParser.push} and show or speak the text it
 * returns; call {@link CueParser.end} when the reply is complete. A cue split
 * across chunks is held back until its closing bracket arrives. Spacing is
 * tidied so `Hi [happy] there` becomes `Hi there` and `Oh [nod].` becomes `Oh.`.
 */
export class CueParser {
  readonly #abilities: ModelAbilities;
  /** Unfinished input starting at a `[`. */
  #pending = '';
  /** Whitespace not yet emitted, in case a cue makes it unnecessary. */
  #space = '';
  /** Whether a cue was removed since the last visible character. */
  #afterCue = false;
  /** Characters emitted so far. */
  #offset = 0;

  /**
   * Creates a parser for one reply.
   *
   * @param abilities - The model's expression and motion names.
   */
  constructor(abilities: ModelAbilities) {
    this.#abilities = abilities;
  }

  /**
   * Adds the next piece of the reply.
   *
   * @param chunk - New text.
   * @returns The cleaned text that is ready, and the cues in it.
   */
  push(chunk: string): CueChunk {
    const input = this.#pending + chunk;
    this.#pending = '';
    const out: CueChunk = { text: '', cues: [] };
    let i = 0;
    while (i < input.length) {
      const c = input[i] as string;
      if (c === '[') {
        const close = input.indexOf(']', i + 1);
        if (close < 0 && input.length - i <= MAX_CUE_LENGTH + 1) {
          this.#pending = input.slice(i);
          break;
        }
        const body = close < 0 ? '' : input.slice(i + 1, close);
        const command =
          close >= 0 && body.length <= MAX_CUE_LENGTH && !body.includes('[')
            ? cueCommand(body, this.#abilities)
            : null;
        if (command) {
          out.cues.push({ offset: this.#offset, command });
          this.#afterCue = true;
          i = close + 1;
          continue;
        }
      }
      this.#emit(c, out);
      i++;
    }
    return out;
  }

  /**
   * Finishes the reply, releasing anything held back.
   *
   * @returns The remaining text; it never contains cues.
   */
  end(): CueChunk {
    const out: CueChunk = { text: '', cues: [] };
    const rest = this.#pending;
    this.#pending = '';
    for (const c of rest) this.#emit(c, out);
    out.text += this.#space;
    this.#offset += this.#space.length;
    this.#space = '';
    return out;
  }

  /**
   * Emits one character, holding back spaces until the next visible character.
   *
   * @param c - The character.
   * @param out - Where the text goes.
   */
  #emit(c: string, out: CueChunk): void {
    if (c === ' ' || c === '\t') {
      // After "word [cue]", a second space would double up; keep only the first.
      if (!(this.#afterCue && this.#space !== '')) this.#space += c;
      return;
    }
    // "Oh [nod]." or "Oh [nod] ." should read "Oh."
    if (this.#afterCue && /^[.,!?;:…)]/u.test(c)) this.#space = '';
    out.text += this.#space + c;
    this.#offset += this.#space.length + c.length;
    this.#space = '';
    this.#afterCue = false;
  }
}

/**
 * Takes the cues out of a complete reply.
 *
 * @param text - The reply.
 * @param abilities - The model's expression and motion names.
 * @returns The cleaned text and its cues.
 */
export function extractCues(text: string, abilities: ModelAbilities): CueChunk {
  const parser = new CueParser(abilities);
  const first = parser.push(text);
  const last = parser.end();
  return { text: first.text + last.text, cues: [...first.cues, ...last.cues] };
}

/**
 * Writes the part of a system prompt that teaches an LLM the cues this model
 * understands. Add it to the character's instructions.
 *
 * @param abilities - The model's expression and motion names.
 * @returns Plain text instructions.
 */
export function cueInstructions(abilities: ModelAbilities): string {
  const expressions = abilities.expressions ?? [];
  const motions = [...new Set([...(abilities.motions ?? []), ...gesturesFor(abilities)])];
  const lines = [
    'You have an animated avatar. While you talk you can act by writing short cues in square brackets inside your reply. They are removed before the text is shown or spoken, and happen at the point in the sentence where you put them.',
  ];
  if (expressions.length > 0)
    lines.push(
      `- Facial expressions: ${expressions.map((e) => `[${e}]`).join(' ')} and [neutral]. Add a strength from 0 to 1 for subtler faces, like [${expressions[0] ?? 'happy'}:0.4] or [a bit ${expressions[0] ?? 'happy'}]. An expression stays until you change it.`,
    );
  lines.push(`- Gestures: ${motions.map((m) => `[${m}]`).join(' ')}.`);
  lines.push(
    '- Looking: [look:left] [look:right] [look:up] [look:down] [look:away] [look:you].',
    `Use cues the way a person uses their face and body: often enough to feel alive, matched to what you are saying, never as a list. Example: "Oh, really?${expressions[0] ? ` [${expressions[0]}]` : ''} That's [look:away] actually [nod] a great idea."`,
  );
  return lines.join('\n');
}

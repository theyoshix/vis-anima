/**
 * The relay protocol: messages between an avatar page and a process that
 * drives it from elsewhere, such as the Vis Anima MCP server. The page
 * connects (usually over a local WebSocket), says what its model can do, and
 * then receives commands and text to speak, answering each one.
 *
 * Apps that run their LLM in the same page don't need this; they call the
 * player directly.
 *
 * @module
 */
import { BridgeCommandError, parseCommand, type BridgeCommand } from './commands.js';
import type { ListedAbilities } from './tools.js';

/** Version of the relay protocol. A page and a server must agree on it. */
export const RELAY_VERSION = 1;
/** Port the MCP server listens on for avatar pages by default. */
export const DEFAULT_RELAY_PORT = 7357;

/** Sent by the page on connecting, and again whenever its model changes. */
export interface HelloMessage {
  /** Discriminator. */
  kind: 'hello';
  /** Protocol version, {@link RELAY_VERSION}. */
  version: number;
  /** The loaded model's expression and motion names. */
  abilities: ListedAbilities;
  /** The model's name, when known. */
  name?: string;
}

/** Sent by the page when it has dealt with a request. */
export interface ResultMessage {
  /** Discriminator. */
  kind: 'result';
  /** The request's id. */
  id: number;
  /** False when the request failed; `error` says why. */
  ok: boolean;
  /** For commands: false when the model has nothing to act on. */
  handled?: boolean;
  /** For speech: the text as spoken, without cues. */
  text?: string;
  /** What went wrong. */
  error?: string;
}

/** Anything an avatar page sends. */
export type AvatarMessage = HelloMessage | ResultMessage;

/** Asks the page to apply a command. */
export interface CommandMessage {
  /** Discriminator. */
  kind: 'command';
  /** Request id, echoed in the result. */
  id: number;
  /** The command. */
  command: BridgeCommand;
}

/** Asks the page to say some text, acting on its inline cues. Answered once it has been said. */
export interface SpeakMessage {
  /** Discriminator. */
  kind: 'speak';
  /** Request id, echoed in the result. */
  id: number;
  /** The text, possibly with cues. */
  text: string;
}

/** Anything a driving process sends. */
export type DriverMessage = CommandMessage | SpeakMessage;

/**
 * Reads a message from an avatar page.
 *
 * @param data - The raw message text.
 * @returns The validated message.
 * @throws BridgeCommandError when it is not a valid message.
 */
export function parseAvatarMessage(data: string): AvatarMessage {
  const message = parseJsonObject(data);
  switch (message['kind']) {
    case 'hello': {
      const abilities = isRecord(message['abilities']) ? message['abilities'] : {};
      const hello: HelloMessage = {
        kind: 'hello',
        version: typeof message['version'] === 'number' ? message['version'] : 0,
        abilities: {
          expressions: stringList(abilities['expressions']),
          motions: stringList(abilities['motions']),
          ...(Array.isArray(abilities['parameters'])
            ? { parameters: stringList(abilities['parameters']) }
            : {}),
        },
      };
      if (typeof message['name'] === 'string') hello.name = message['name'];
      return hello;
    }
    case 'result': {
      const result: ResultMessage = {
        kind: 'result',
        id: requireId(message['id']),
        ok: message['ok'] === true,
      };
      if (typeof message['handled'] === 'boolean') result.handled = message['handled'];
      if (typeof message['text'] === 'string') result.text = message['text'];
      if (typeof message['error'] === 'string') result.error = message['error'];
      return result;
    }
    default:
      throw new BridgeCommandError('Unknown relay message.');
  }
}

/**
 * Reads a message from a driving process.
 *
 * @param data - The raw message text.
 * @returns The validated message; commands are checked with {@link parseCommand}.
 * @throws BridgeCommandError when it is not a valid message.
 */
export function parseDriverMessage(data: string): DriverMessage {
  const message = parseJsonObject(data);
  const id = requireId(message['id']);
  switch (message['kind']) {
    case 'command': {
      const command = message['command'];
      if (!isRecord(command) || typeof command['type'] !== 'string')
        throw new BridgeCommandError('"command" must be an object with a "type".');
      return { kind: 'command', id, command: parseCommand(command['type'], command) };
    }
    case 'speak':
      if (typeof message['text'] !== 'string')
        throw new BridgeCommandError('"text" must be a string.');
      return { kind: 'speak', id, text: message['text'] };
    default:
      throw new BridgeCommandError('Unknown relay message.');
  }
}

/**
 * Parses JSON that must be an object.
 *
 * @param data - JSON text.
 * @returns The object.
 * @throws BridgeCommandError when it is not a JSON object.
 */
export function parseJsonObject(data: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    throw new BridgeCommandError('Relay message is not JSON.');
  }
  if (!isRecord(value)) throw new BridgeCommandError('Relay message must be a JSON object.');
  return value;
}

/**
 * Checks for a plain object.
 *
 * @param value - Anything.
 * @returns True for a non-null, non-array object.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Keeps the strings of a list.
 *
 * @param value - Anything.
 * @returns The strings, or an empty list.
 */
export function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

/**
 * Checks a request id.
 *
 * @param value - Anything.
 * @returns The id.
 * @throws BridgeCommandError when it is not a non-negative integer.
 */
export function requireId(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0)
    throw new BridgeCommandError('"id" must be a non-negative integer.');
  return value;
}

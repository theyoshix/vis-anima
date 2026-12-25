/**
 * Connects an avatar on a page to a relay, such as the Vis Anima MCP
 * server, so an assistant running elsewhere can drive it. The page keeps
 * reconnecting while the relay is down, and tells it what the model can do
 * whenever the model changes.
 *
 * ```ts
 * connectRelay(avatar, 'ws://localhost:7357');
 * ```
 *
 * @module
 */
import {
  parseDriverMessage,
  RELAY_VERSION,
  type AvatarMessage,
  type BridgeCommand,
  type DriverMessage,
  type HelloMessage,
  type ResultMessage,
} from '@vis-anima/bridge';
import type { CommandEventDetail, VisAnimaElement } from './element.js';

/** What the relay client needs from the avatar; a `<vis-anima>` element has it all. */
export type RelayAvatar = Pick<
  VisAnimaElement,
  'abilities' | 'reply' | 'send' | 'meta' | 'addEventListener' | 'removeEventListener'
>;

/** The parts of a WebSocket the client uses. */
export interface RelaySocket {
  /** Sends text. */
  send(data: string): void;
  /** Closes the connection. */
  close(): void;
  /** Called when the connection opens. */
  onopen: (() => void) | null;
  /** Called with each message. */
  onmessage: ((event: RelayMessageEvent) => void) | null;
  /** Called when the connection closes or fails to open. */
  onclose: (() => void) | null;
}

/** Longest wait between reconnection attempts, in milliseconds. */
export const MAX_RETRY_MS = 30_000;

/** A message arriving on a {@link RelaySocket}. */
export interface RelayMessageEvent {
  /** The message; text for relay messages. */
  data: unknown;
}

/** Options for {@link connectRelay}. */
export interface RelayOptions {
  /** First wait before reconnecting, in milliseconds; doubles after each failure up to {@link MAX_RETRY_MS}. Defaults to 2000. */
  retryMs?: number;
  /** Opens a socket; defaults to the browser's `WebSocket`. Replaceable for tests. */
  open?: (url: string) => RelaySocket;
  /** Called when the connection opens or closes. */
  onStatus?: (connected: boolean) => void;
}

/**
 * Connects an avatar to a relay and keeps it connected.
 *
 * @param avatar - The avatar, usually a `<vis-anima>` element.
 * @param url - The relay's WebSocket URL, such as `ws://localhost:7357`.
 * @param options - Retry, socket and status options.
 * @returns A function that disconnects for good.
 */
export function connectRelay(
  avatar: RelayAvatar,
  url: string,
  options: RelayOptions = {},
): () => void {
  const retryMs = options.retryMs ?? 2000;
  /**
   * Opens a browser WebSocket.
   *
   * @param u - URL.
   * @returns The socket.
   */
  const defaultOpen = (u: string): RelaySocket => new WebSocket(u) as unknown as RelaySocket;
  const open = options.open ?? defaultOpen;
  let socket: RelaySocket | null = null;
  let stopped = false;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let wait = retryMs;

  /**
   * Sends a message if connected.
   *
   * @param message - The message.
   */
  const post = (message: AvatarMessage): void => {
    socket?.send(JSON.stringify(message));
  };
  /** Tells the relay what the current model can do. */
  const hello = (): void => {
    post(helloMessage(avatar));
  };

  /** Opens the connection, and schedules a retry when it closes. */
  const connect = () => {
    const s = open(url);
    socket = s;
    /** Resets the back-off and says hello. */
    s.onopen = () => {
      wait = retryMs;
      options.onStatus?.(true);
      hello();
    };
    /**
     * Carries out a request and answers it.
     *
     * @param event - The incoming message.
     */
    s.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      let message: DriverMessage;
      try {
        message = parseDriverMessage(event.data);
      } catch {
        return; // Not for us, or malformed beyond answering.
      }
      void handleDriverMessage(avatar, message).then(post);
    };
    /** Schedules a reconnection, unless stopped. */
    s.onclose = () => {
      if (socket !== s) return;
      socket = null;
      options.onStatus?.(false);
      if (stopped) return;
      retry = setTimeout(connect, wait);
      wait = Math.min(MAX_RETRY_MS, wait * 2);
    };
  };

  avatar.addEventListener('modelchange', hello);
  connect();
  return () => {
    stopped = true;
    clearTimeout(retry);
    avatar.removeEventListener('modelchange', hello);
    const s = socket;
    socket = null;
    s?.close();
  };
}

/**
 * Describes the avatar's model for the relay.
 *
 * @param avatar - The avatar.
 * @returns The hello message.
 */
export function helloMessage(avatar: RelayAvatar): HelloMessage {
  const message: HelloMessage = {
    kind: 'hello',
    version: RELAY_VERSION,
    abilities: avatar.abilities(),
  };
  if (avatar.meta.name !== undefined) message.name = avatar.meta.name;
  return message;
}

/**
 * Carries out a request from the relay.
 *
 * @param avatar - The avatar.
 * @param message - The request.
 * @returns The result to send back; for speech, once it has been said.
 */
export async function handleDriverMessage(
  avatar: RelayAvatar,
  message: DriverMessage,
): Promise<ResultMessage> {
  const { id } = message;
  try {
    if (message.kind === 'speak') {
      const reply = avatar.reply();
      const first = reply.push(message.text);
      const end = reply.end();
      await end.done;
      return { kind: 'result', id, ok: true, text: first + end.text };
    }
    return { kind: 'result', id, ok: true, handled: sendAndCheck(avatar, message.command) };
  } catch (error) {
    return { kind: 'result', id, ok: false, error: String(error) };
  }
}

/**
 * Sends a command and reports whether the model acted on it.
 *
 * @param avatar - The avatar.
 * @param command - The command.
 * @returns The `handled` flag of the resulting `command` event.
 */
export function sendAndCheck(avatar: RelayAvatar, command: BridgeCommand): boolean {
  let handled = true;
  /**
   * Reads the flag from the event, which fires during `send`.
   *
   * @param event - The `command` event.
   */
  const listen = (event: Event) => {
    handled = (event as CustomEvent<CommandEventDetail>).detail.handled;
  };
  avatar.addEventListener('command', listen);
  try {
    avatar.send(command);
  } finally {
    avatar.removeEventListener('command', listen);
  }
  return handled;
}

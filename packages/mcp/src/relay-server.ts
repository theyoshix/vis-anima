/**
 * The WebSocket side of the MCP server: avatar pages connect here, say what
 * their model can do, and carry out the requests forwarded to them.
 *
 * It listens on the loopback interface only, and turns away browser pages
 * from other sites, so a web page you happen to have open cannot pose as
 * the avatar.
 *
 * @module
 */
import {
  DEFAULT_RELAY_PORT,
  parseAvatarMessage,
  RELAY_VERSION,
  type CommandMessage,
  type ListedAbilities,
  type ResultMessage,
  type SpeakMessage,
} from '@vis-anima/bridge';
import type { AddressInfo } from 'node:net';
import { WebSocket, WebSocketServer } from 'ws';

/** Options for {@link AvatarRelay}. */
export interface AvatarRelayOptions {
  /** Port to listen on; 0 picks a free one. Defaults to {@link DEFAULT_RELAY_PORT}. */
  port?: number;
  /** Interface to listen on. Defaults to `127.0.0.1`. */
  host?: string;
  /** Extra page origins to accept, such as `https://overlay.example`. */
  allowedOrigins?: readonly string[];
}

/** A request without its id; the relay assigns one. */
export type RelayRequest = Omit<CommandMessage, 'id'> | Omit<SpeakMessage, 'id'>;

/** What the WebSocket server knows about a connecting client. */
export interface ClientInfo {
  /** The `Origin` header; empty or missing for non-browser clients. */
  origin?: string;
}

/** A connected avatar page. */
interface Page {
  /** Its connection. */
  socket: WebSocket;
  /** Its model's names, once it has said hello. */
  abilities: ListedAbilities | null;
  /** Its model's name. */
  name: string | undefined;
}

/** A request waiting for its result. */
interface Pending {
  /** Resolves the request. */
  resolve: (result: ResultMessage) => void;
  /** Fails the request. */
  reject: (error: Error) => void;
  /** Its timeout. */
  timer: ReturnType<typeof setTimeout>;
}

/** Thrown when no avatar page is connected. */
export class NoAvatarError extends Error {
  /** Creates the error. */
  constructor() {
    super(
      'No avatar page is connected. Open a page that shows the avatar and connects to this server (for example the Vis Anima demo with ?relay=ws://localhost:7357).',
    );
    this.name = 'NoAvatarError';
  }
}

/**
 * Checks whether a page may connect.
 *
 * @param origin - The `Origin` header; undefined for non-browser clients.
 * @param extra - Origins allowed besides local ones.
 * @returns True for non-browser clients, local files (`null`), pages served
 *   from this machine, and the extra origins.
 */
export function isAllowedOrigin(
  origin: string | undefined,
  extra: readonly string[] = [],
): boolean {
  if (origin === undefined || origin === 'null' || origin.startsWith('file://')) return true;
  if (extra.includes(origin)) return true;
  try {
    const { protocol, hostname } = new URL(origin);
    return (
      (protocol === 'http:' || protocol === 'https:') &&
      ['localhost', '127.0.0.1', '[::1]'].includes(hostname)
    );
  } catch {
    return false;
  }
}

/** Accepts avatar pages and forwards requests to them. */
export class AvatarRelay {
  readonly #options: AvatarRelayOptions;
  readonly #pages = new Set<Page>();
  readonly #pending = new Map<number, Pending>();
  readonly #listeners = new Set<() => void>();
  #server: WebSocketServer | null = null;
  #nextId = 1;
  #latest: Page | null = null;

  /**
   * Prepares the relay; call {@link AvatarRelay.start} to listen.
   *
   * @param options - Port, interface and allowed origins.
   */
  constructor(options: AvatarRelayOptions = {}) {
    this.#options = options;
  }

  /**
   * Starts listening.
   *
   * @returns The port it listens on.
   */
  start(): Promise<number> {
    const extra = this.#options.allowedOrigins ?? [];
    const server = new WebSocketServer({
      port: this.#options.port ?? DEFAULT_RELAY_PORT,
      host: this.#options.host ?? '127.0.0.1',
      /**
       * Turns away browser pages from other sites.
       *
       * @param info - The connecting client.
       * @returns True to accept it.
       */
      verifyClient: (info: ClientInfo) => isAllowedOrigin(info.origin || undefined, extra),
    });
    this.#server = server;
    server.on('connection', (socket) => this.#accept(socket));
    return new Promise((resolve, reject) => {
      server.once('listening', () => resolve((server.address() as AddressInfo).port));
      server.once('error', reject);
    });
  }

  /**
   * Stops listening and disconnects every page.
   *
   * @returns Resolves once closed.
   */
  async close(): Promise<void> {
    for (const page of this.#pages) page.socket.terminate();
    const server = this.#server;
    this.#server = null;
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  /**
   * How many avatar pages are connected.
   *
   * @returns The count.
   */
  get connected(): number {
    return this.#pages.size;
  }

  /**
   * What the most recently connected (or changed) model can do.
   *
   * @returns Its expression and motion names; empty lists when none is connected.
   */
  get abilities(): ListedAbilities {
    return this.#latest?.abilities ?? { expressions: [], motions: [] };
  }

  /**
   * The most recent model's name.
   *
   * @returns The name, if the page gave one.
   */
  get modelName(): string | undefined {
    return this.#latest?.name;
  }

  /**
   * Calls a function whenever pages connect, disconnect or change model.
   *
   * @param listener - The function.
   * @returns A function that stops the calls.
   */
  onChange(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /**
   * Sends a request to every connected page and waits for the first answer.
   *
   * @param request - A command or text to speak.
   * @param timeoutMs - How long to wait for an answer.
   * @returns The first page's result.
   * @throws NoAvatarError when no page is connected; Error on timeout.
   */
  request(request: RelayRequest, timeoutMs = 10_000): Promise<ResultMessage> {
    if (this.#pages.size === 0) return Promise.reject(new NoAvatarError());
    const id = this.#nextId++;
    const data = JSON.stringify({ ...request, id });
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id);
        reject(new Error('The avatar page did not answer in time.'));
      }, timeoutMs);
      this.#pending.set(id, { resolve, reject, timer });
      for (const page of this.#pages) page.socket.send(data);
    });
  }

  /**
   * Starts tracking a new connection.
   *
   * @param socket - The connection.
   */
  #accept(socket: WebSocket): void {
    const page: Page = { socket, abilities: null, name: undefined };
    this.#pages.add(page);
    socket.on('message', (data, isBinary) => {
      if (isBinary) return;
      let message;
      try {
        message = parseAvatarMessage(data.toString());
      } catch {
        return;
      }
      if (message.kind === 'hello') {
        if (message.version !== RELAY_VERSION) {
          socket.close(1008, `Relay protocol ${RELAY_VERSION} needed.`);
          return;
        }
        page.abilities = message.abilities;
        page.name = message.name;
        this.#latest = page;
        this.#changed();
      } else {
        const pending = this.#pending.get(message.id);
        if (!pending) return; // another page answered first
        this.#pending.delete(message.id);
        clearTimeout(pending.timer);
        pending.resolve(message);
      }
    });
    socket.on('close', () => {
      this.#pages.delete(page);
      if (this.#latest === page)
        this.#latest = [...this.#pages].reverse().find((p) => p.abilities) ?? null;
      if (this.#pages.size === 0) {
        for (const [id, pending] of this.#pending) {
          clearTimeout(pending.timer);
          pending.reject(new NoAvatarError());
          this.#pending.delete(id);
        }
      }
      this.#changed();
    });
  }

  /** Tells the listeners something changed. */
  #changed(): void {
    for (const listener of this.#listeners) listener();
  }
}

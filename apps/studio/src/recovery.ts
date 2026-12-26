/**
 * Recovery copies: a short while after an edit, the open document is copied
 * to storage inside the app, never to the user's own files. Saving or
 * discarding the work removes the copy. After a crash the copy is still
 * there, and the next start offers it back.
 *
 * Every window keeps its own copy, and holds a lock for as long as it is
 * open, so one window never offers what another is still working on.
 *
 * @module
 */
import type { StoreApi } from 'zustand';
import { isDirty, type Studio } from './store.js';

/** How long after the last edit a copy is made, in milliseconds. */
export const COPY_DELAY_MS = 2000;

/** A recovery copy. */
export interface RecoveryCopy {
  /** The window that made it. */
  id: string;
  /** The document's name. */
  name: string;
  /** When it was made, in milliseconds since 1970. */
  time: number;
  /** The document, as an `.anima` file. */
  bytes: Uint8Array;
}

/** Where recovery copies are kept. */
export interface RecoveryStorage {
  /**
   * Keeps a copy, replacing the same window's earlier one.
   *
   * @param copy - The copy.
   */
  put(copy: RecoveryCopy): Promise<void>;
  /**
   * Removes a copy, if it is there.
   *
   * @param id - The window that made it.
   */
  remove(id: string): Promise<void>;
  /** Every copy kept. */
  all(): Promise<RecoveryCopy[]>;
}

/** Name of the database and of its one table. */
const DATABASE = 'vis-anima-recovery';
/** Start of the name of the lock each window holds. */
const LOCK = 'vis-anima-window-';

/**
 * Waits for a database request.
 *
 * @param request - The request.
 * @returns Its result.
 */
function done<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    /**
     * Passes on the result.
     *
     * @returns Nothing.
     */
    request.onsuccess = () => resolve(request.result);
    /**
     * Passes on the failure.
     *
     * @returns Nothing.
     */
    request.onerror = () => reject(request.error ?? new Error('Storage failed.'));
  });
}

/**
 * Keeps recovery copies in the browser's or desktop app's own database.
 *
 * @returns The storage.
 */
export function databaseStorage(): RecoveryStorage {
  let database: Promise<IDBDatabase> | null = null;
  /**
   * Opens the database's table.
   *
   * @param mode - Whether to change it.
   * @returns The table.
   */
  const table = async (mode: IDBTransactionMode) => {
    if (!database) {
      const request = indexedDB.open(DATABASE, 1);
      /**
       * Makes the table the first time.
       *
       * @returns The table.
       */
      request.onupgradeneeded = () => request.result.createObjectStore(DATABASE, { keyPath: 'id' });
      database = done(request);
      // Try again next time rather than keep a failure.
      database.catch(() => (database = null));
    }
    return (await database).transaction(DATABASE, mode).objectStore(DATABASE);
  };
  return {
    /**
     * See {@link RecoveryStorage.put}.
     *
     * @param copy - The copy.
     */
    async put(copy) {
      await done((await table('readwrite')).put(copy));
    },
    /**
     * See {@link RecoveryStorage.remove}.
     *
     * @param id - The window that made it.
     */
    async remove(id) {
      await done((await table('readwrite')).delete(id));
    },
    /**
     * See {@link RecoveryStorage.all}.
     *
     * @returns Every copy.
     */
    async all() {
      return done((await table('readonly')).getAll() as IDBRequest<RecoveryCopy[]>);
    },
  };
}

/**
 * Holds this window's lock until it closes or crashes.
 *
 * @param id - The window.
 */
export function holdWindow(id: string): void {
  void navigator.locks?.request(LOCK + id, () => new Promise(() => undefined));
}

/**
 * Lists the windows that are open.
 *
 * @returns Their ids.
 */
export async function openWindows(): Promise<Set<string>> {
  const { held = [] } = (await navigator.locks?.query()) ?? {};
  return new Set(
    held.flatMap(({ name }) => (name?.startsWith(LOCK) ? [name.slice(LOCK.length)] : [])),
  );
}

/**
 * Finds the copies left behind by windows that are gone.
 *
 * @param storage - Where copies are kept.
 * @param open - Windows that are still open.
 * @returns The copies, newest first.
 */
export async function leftBehind(
  storage: RecoveryStorage,
  open: ReadonlySet<string>,
): Promise<RecoveryCopy[]> {
  const copies = await storage.all();
  return copies.filter((c) => !open.has(c.id)).sort((a, b) => b.time - a.time);
}

/** What {@link keepRecoveryCopy} needs. */
export interface RecoveryOptions {
  /** The document store. */
  store: StoreApi<Studio>;
  /** Where to keep the copy. */
  storage: RecoveryStorage;
  /** This window. */
  id: string;
  /** Encodes the open document. */
  encode: () => Uint8Array | null;
  /**
   * Reports that no copy could be made.
   *
   * @param error - Why.
   */
  onError: (error: unknown) => void;
}

/** A running autosave. */
export interface Recovery {
  /** Makes a waiting copy at once. Resolves to whether the last copy worked. */
  flush: () => Promise<boolean>;
  /** Stops watching the store. */
  stop: () => void;
}

/**
 * Keeps a recovery copy of the open document up to date while it has unsaved
 * changes, and removes it once it has none.
 *
 * @param options - The store, storage and so on.
 * @returns Controls for it.
 */
export function keepRecoveryCopy(options: RecoveryOptions): Recovery {
  const { store, storage, id, encode, onError } = options;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let seen = store.getState().history?.present.state;
  let dirty = isDirty(store.getState());
  let kept = false;
  let failed = false;
  // One at a time and in order, so that a slow copy cannot land after its removal.
  let queue = Promise.resolve();

  /** Copies the document, if it still has unsaved changes. */
  const copy = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    const state = store.getState();
    if (!isDirty(state) || !state.doc) return;
    const { name } = state.doc;
    kept = true;
    queue = queue
      .then(() => {
        const bytes = encode();
        return bytes ? storage.put({ id, name, time: Date.now(), bytes }) : undefined;
      })
      .then(
        () => {
          failed = false;
        },
        (error: unknown) => {
          // Once is enough: it is tried again after every edit.
          if (!failed) onError(error);
          failed = true;
        },
      );
  };

  const unsubscribe = store.subscribe((state) => {
    const model = state.history?.present.state;
    const now = isDirty(state);
    if (model === seen && now === dirty) return;
    seen = model;
    dirty = now;
    if (timer) clearTimeout(timer);
    timer = null;
    if (now) timer = setTimeout(copy, COPY_DELAY_MS);
    else if (kept) {
      kept = false;
      // A copy that cannot be removed is offered back at the next start, which is harmless.
      queue = queue.then(() => storage.remove(id)).catch(() => undefined);
    }
  });

  return {
    /**
     * See {@link Recovery.flush}.
     *
     * @returns Whether the last copy worked.
     */
    flush: async () => {
      if (timer) copy();
      await queue;
      return !failed;
    },
    /** See {@link Recovery.stop}. */
    stop: () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
    },
  };
}

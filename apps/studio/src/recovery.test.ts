import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { testModel } from './editing/test-fixtures.js';
import {
  COPY_DELAY_MS,
  keepRecoveryCopy,
  leftBehind,
  type RecoveryCopy,
  type RecoveryStorage,
} from './recovery.js';
import { createStudioStore } from './store.js';

/**
 * Storage in memory, slow like a real one.
 *
 * @returns The storage and what is in it.
 */
function memory() {
  const copies = new Map<string, RecoveryCopy>();
  const storage: RecoveryStorage = {
    /**
     * Keeps a copy.
     *
     * @param copy - The copy.
     */
    put: async (copy) => {
      await new Promise((resolve) => setTimeout(resolve, 50));
      copies.set(copy.id, copy);
    },
    /**
     * Removes a copy.
     *
     * @param id - The window.
     */
    remove: async (id) => {
      copies.delete(id);
    },
    /**
     * Lists the copies.
     *
     * @returns Them.
     */
    all: async () => [...copies.values()],
  };
  return { copies, storage };
}

/**
 * A store with a model open, and its autosave.
 *
 * @returns Both, with what is stored.
 */
function setUp() {
  const store = createStudioStore();
  const { copies, storage } = memory();
  const onError = vi.fn();
  const recovery = keepRecoveryCopy({
    store,
    storage,
    id: 'me',
    /**
     * Stands in for the file format.
     *
     * @returns The first parameter's name, as bytes.
     */
    encode: () =>
      new TextEncoder().encode(store.getState().history?.present.state.parameters[0]?.name),
    onError,
  });
  store.getState().open({ model: testModel(), textures: [], name: 'Test', meta: {}, warnings: [] });
  /**
   * Renames the first parameter.
   *
   * @param name - Its new name.
   * @returns Whether it worked.
   */
  const rename = (name: string) =>
    store.getState().edit('Rename', (m) => ({
      ...m,
      parameters: m.parameters.map((p, i) => (i ? p : { ...p, name })),
    }));
  /**
   * What the kept copy says.
   *
   * @returns The name in it, or null without a copy.
   */
  const kept = () => {
    const copy = copies.get('me');
    return copy ? new TextDecoder().decode(copy.bytes) : null;
  };
  return { store, storage, recovery, rename, kept, onError };
}

describe('recovery copies', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('copies unsaved work a moment after the last edit', async () => {
    const { rename, kept } = setUp();
    await vi.advanceTimersByTimeAsync(COPY_DELAY_MS * 2);
    expect(kept()).toBeNull();
    rename('One');
    await vi.advanceTimersByTimeAsync(COPY_DELAY_MS / 2);
    rename('Two');
    await vi.advanceTimersByTimeAsync(COPY_DELAY_MS / 2 + 100);
    expect(kept()).toBeNull();
    await vi.advanceTimersByTimeAsync(COPY_DELAY_MS);
    expect(kept()).toBe('Two');
  });

  it('removes the copy when the work is saved, undone or replaced', async () => {
    const { store, rename, kept } = setUp();
    for (const end of [
      () => store.getState().markSaved(),
      () => store.getState().undo(),
      () =>
        store
          .getState()
          .open({ model: testModel(), textures: [], name: 'Next', meta: {}, warnings: [] }),
    ]) {
      rename(`Name ${Math.random()}`);
      await vi.advanceTimersByTimeAsync(COPY_DELAY_MS + 100);
      expect(kept()).not.toBeNull();
      end();
      await vi.advanceTimersByTimeAsync(100);
      expect(kept()).toBeNull();
    }
  });

  it('never leaves a copy behind when saving overtakes it', async () => {
    const { store, rename, kept } = setUp();
    rename('One');
    await vi.advanceTimersByTimeAsync(COPY_DELAY_MS + 10);
    store.getState().markSaved();
    await vi.advanceTimersByTimeAsync(COPY_DELAY_MS);
    expect(kept()).toBeNull();
  });

  it('copies at once when asked, and says whether it worked', async () => {
    const { recovery, rename, kept, storage, onError } = setUp();
    rename('One');
    const first = recovery.flush();
    await vi.advanceTimersByTimeAsync(100);
    expect(await first).toBe(true);
    expect(kept()).toBe('One');

    vi.spyOn(storage, 'put').mockRejectedValue(new Error('full'));
    rename('Two');
    const second = recovery.flush();
    await vi.advanceTimersByTimeAsync(100);
    expect(await second).toBe(false);
    rename('Three');
    await vi.advanceTimersByTimeAsync(COPY_DELAY_MS + 100);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('keeps a restored document unsaved', async () => {
    const { store, kept } = setUp();
    store.getState().open({
      model: testModel(),
      textures: [],
      name: 'Back',
      meta: {},
      warnings: [],
      unsaved: true,
    });
    await vi.advanceTimersByTimeAsync(COPY_DELAY_MS + 100);
    expect(kept()).toBe('Angle X');
    expect(store.getState().doc?.path).toBeNull();
  });

  it('offers only what closed windows left, newest first', async () => {
    const { storage } = memory();
    vi.useRealTimers();
    for (const [id, time] of [
      ['old', 1],
      ['open', 3],
      ['new', 2],
    ] as const)
      await storage.put({ id, time, name: id, bytes: new Uint8Array() });
    const found = await leftBehind(storage, new Set(['open']));
    expect(found.map((c) => c.id)).toEqual(['new', 'old']);
  });
});

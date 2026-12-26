/**
 * Autosave: keeps a recovery copy while there are unsaved changes, and offers
 * back what an earlier window left behind.
 *
 * @module
 */
import { useEffect, useRef, useState } from 'react';
import { encodeCurrentDocument } from '../document.js';
import { openAnima } from '../load-model.js';
import { confirmAction } from '../platform.js';
import {
  databaseStorage,
  holdWindow,
  keepRecoveryCopy,
  leftBehind,
  openWindows,
  type Recovery,
  type RecoveryCopy,
} from '../recovery.js';
import { isDirty, studioStore } from '../store.js';

/** Where this app keeps recovery copies. */
const storage = databaseStorage();
/** This window, for as long as it is open. */
const windowId = crypto.randomUUID();

/**
 * Says when a copy was made.
 *
 * @param time - Milliseconds since 1970.
 * @returns Such as "today at 14:05" or "3 May at 14:05".
 */
function when(time: number): string {
  const date = new Date(time);
  const clock = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const day =
    date.toDateString() === new Date().toDateString()
      ? 'today'
      : date.toLocaleDateString([], { day: 'numeric', month: 'long' });
  return `${day} at ${clock}`;
}

/**
 * Keeps the recovery copy, and shows the offer to bring back unsaved work.
 *
 * @returns The offer, or nothing when there is none.
 */
export function RecoveryNotice() {
  const [copies, setCopies] = useState<readonly RecoveryCopy[]>([]);
  const recovery = useRef<Recovery | null>(null);
  const copy = copies[0];

  useEffect(() => {
    holdWindow(windowId);
    const running = keepRecoveryCopy({
      store: studioStore,
      storage,
      id: windowId,
      encode: encodeCurrentDocument,
      /**
       * Says that work is not being kept.
       *
       * @param error - Why.
       */
      onError: (error) => {
        const { setStatus } = studioStore.getState();
        setStatus(`Your unsaved work could not be backed up: ${String(error)}`, true);
      },
    });
    recovery.current = running;
    openWindows()
      .then((open) => leftBehind(storage, open.add(windowId)))
      // Without storage there is nothing to offer, and a failed copy says so itself.
      .then(setCopies, () => undefined);

    /** Copies at once when the window is hidden, as it may be about to close. */
    const onHide = () => {
      if (document.visibilityState === 'hidden') void running.flush();
    };
    /**
     * Copies at once when the page is left.
     *
     * @returns Nothing.
     */
    const onLeave = () => void running.flush();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onLeave);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onLeave);
      running.stop();
    };
  }, []);

  if (!copy) return null;

  /** Removes the copy and moves on to the next, if there is one. */
  const drop = () => {
    storage.remove(copy.id).catch(() => undefined);
    setCopies((rest) => rest.filter((c) => c.id !== copy.id));
  };

  /**
   * Opens the copy as an unsaved document.
   *
   * @returns Resolves when it is open, or was not wanted after all.
   */
  const restore = async () => {
    const s = studioStore.getState();
    if (isDirty(s) && !(await confirmAction('Discard unsaved changes?'))) return;
    try {
      // Not tied to its old file, so that Save asks where it should go.
      s.open({ ...openAnima(copy.bytes, copy.name), name: copy.name, unsaved: true });
      s.setStatus(`Brought back ${copy.name}. Save it to keep it.`);
      setCopies((rest) => rest.filter((c) => c.id !== copy.id));
      // The old copy goes only once this window has made its own.
      if (await recovery.current?.flush()) await storage.remove(copy.id);
    } catch (error) {
      s.setStatus(`Could not bring back ${copy.name}: ${String(error)}`, true);
    }
  };

  return (
    <aside className="recovery" aria-label="Unsaved work">
      <p>
        <strong>{copy.name}</strong> has changes from {when(copy.time)} that were never saved.
      </p>
      <div className="buttons">
        <button className="button--primary" onClick={() => void restore()}>
          Bring them back
        </button>
        <button
          title="Keep them, and ask again next time"
          onClick={() => setCopies((rest) => rest.filter((c) => c.id !== copy.id))}
        >
          Later
        </button>
        <button
          onClick={() => {
            void confirmAction(`Delete the unsaved changes to ${copy.name}?`).then((ok) => {
              if (ok) drop();
            });
          }}
        >
          Delete them
        </button>
      </div>
    </aside>
  );
}

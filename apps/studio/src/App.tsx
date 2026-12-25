/**
 * Root component of Vis Anima Studio: the menu bar, outliner, parameters,
 * viewport, editor tabs, timeline and status bar.
 *
 * @module
 */
import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from 'react';
import { importPsdInBackground } from './authoring-client.js';
import { ExpressionsEditor } from './components/ExpressionsEditor.js';
import { AutoRigDialog } from './components/AutoRigDialog.js';
import { MergeDialog } from './components/MergeDialog.js';
import { deleteSelectedVertices } from './components/MeshPanel.js';
import { MotionEditor, Timeline } from './components/MotionEditor.js';
import { Outliner } from './components/Outliner.js';
import { ParametersPanel } from './components/ParametersPanel.js';
import { PhysicsEditor } from './components/PhysicsEditor.js';
import { PreviewPanel } from './components/PreviewPanel.js';
import { RigInspector } from './components/RigInspector.js';
import { Viewport } from './components/Viewport.js';
import { loadFromFiles, loadFromUrl, openAnima, type LoadedModel } from './load-model.js';
import { encodeCurrentDocument } from './document.js';
import {
  confirmAction,
  isDesktop,
  ANIMA_FILTERS,
  pickFiles,
  PSD_FILTERS,
  saveBytes,
} from './platform.js';
import { isDirty, studioStore, useStudio, type StudioTab } from './store.js';

/** The editor tabs, in order. */
const TABS: readonly (readonly [StudioTab, string])[] = [
  ['rig', 'Rig'],
  ['expressions', 'Expressions'],
  ['motions', 'Motions'],
  ['physics', 'Physics'],
  ['preview', 'Preview'],
];

/**
 * Puts a loaded document into the store.
 *
 * @param doc - The document.
 */
function openDocument(doc: LoadedModel): void {
  studioStore.getState().open(doc);
}

/**
 * Reports a failure in the status bar.
 *
 * @param error - What went wrong.
 */
function reportError(error: unknown): void {
  studioStore.getState().setStatus(error instanceof Error ? error.message : String(error), true);
}

/**
 * Saves the open document as `.anima`: in the desktop app back to its file
 * (or to a chosen one), in a browser as a download.
 *
 * @param saveAs - Always ask where to save.
 * @returns Resolves when saved or cancelled.
 */
async function save(saveAs = false): Promise<void> {
  const state = studioStore.getState();
  try {
    const bytes = encodeCurrentDocument();
    if (!bytes || !state.doc) return;
    const path = await saveBytes(bytes, `${state.doc.name}.anima`, saveAs ? null : state.doc.path);
    if (path === null) return;
    state.markSaved(path || undefined);
    const where = path || `${state.doc.name}.anima`;
    state.setStatus(`Saved ${where} (${Math.round(bytes.length / 1024)} KB).`);
  } catch (error) {
    reportError(error);
  }
}

/**
 * Checks whether the open document may be replaced.
 *
 * @returns True when there are no unsaved changes or the user agrees to discard them.
 */
async function mayDiscard(): Promise<boolean> {
  return !isDirty(studioStore.getState()) || confirmAction('Discard unsaved changes?');
}

/**
 * Opens models with the native dialog (desktop app).
 *
 * @returns Resolves when opened or cancelled.
 */
async function openNative(): Promise<void> {
  try {
    if (!(await mayDiscard())) return;
    const picked = await pickFiles(ANIMA_FILTERS, false);
    if (!picked) return;
    const doc = await loadFromFiles(picked.files);
    const animaPath = picked.paths.find((p) => p.toLowerCase().endsWith('.anima'));
    openDocument(animaPath ? { ...doc, path: animaPath } : doc);
  } catch (error) {
    reportError(error);
  }
}

/**
 * Imports a PSD file as a new document.
 *
 * @param file - The PSD.
 * @returns Resolves when imported or failed.
 */
async function importPsdFile(file: File): Promise<void> {
  studioStore.getState().setStatus(`Importing ${file.name}…`);
  try {
    const doc = await importPsdInBackground(
      new Uint8Array(await file.arrayBuffer()),
      file.name.replace(/\.psd$/i, ''),
    );
    openDocument(doc);
    studioStore
      .getState()
      .setStatus(
        `Imported ${file.name}: ${doc.model.meshes.length} meshes in ${doc.model.parts.length} parts.`,
      );
  } catch (error) {
    reportError(error);
  }
}

/**
 * Makes a file-input label use the native dialog in the desktop app.
 *
 * @param event - The label's click event.
 * @param action - What to do instead of the browser picker.
 */
function nativeInstead(event: MouseEvent<HTMLElement>, action: () => Promise<void>): void {
  if (!isDesktop()) return;
  event.preventDefault();
  void action();
}

declare global {
  /** Development hooks for testing the Studio from the console. */
  interface Window {
    /** Present in development builds only. */
    visAnimaStudio?: {
      /** The document store. */
      store: typeof studioStore;
      /** Encodes the open document as `.anima` bytes. */
      encode: typeof encodeCurrentDocument;
      /**
       * Opens `.anima` bytes as the document.
       *
       * @param bytes - File contents.
       * @param name - Display name.
       */
      openAnimaBytes(bytes: Uint8Array, name: string): void;
    };
  }
}

/**
 * The Studio window.
 *
 * @returns The app layout.
 */
export function App() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [merging, setMerging] = useState(false);
  const [rigging, setRigging] = useState(false);
  const doc = useStudio((s) => s.doc);
  const dirty = useStudio(isDirty);
  const tab = useStudio((s) => s.tab);
  const status = useStudio((s) => s.status);
  const statusIsError = useStudio((s) => s.statusIsError);
  const canUndo = useStudio((s) => (s.history?.past.length ?? 0) > 0);
  const canRedo = useStudio((s) => (s.history?.future.length ?? 0) > 0);
  const undoLabel = useStudio((s) => s.history?.present.label ?? '');
  const redoLabel = useStudio((s) => s.history?.future[0]?.label ?? '');

  useEffect(() => {
    // Development shortcut: ?model=<url of a .anima file> opens it at startup.
    const url = new URLSearchParams(location.search).get('model');
    if (url) loadFromUrl(url).then(openDocument, reportError);
    if (import.meta.env.DEV) {
      window.visAnimaStudio = {
        store: studioStore,
        encode: encodeCurrentDocument,
        /**
         * Opens `.anima` bytes as the document.
         *
         * @param bytes - File contents.
         * @param name - Display name.
         */
        openAnimaBytes: (bytes, name) => {
          openDocument(openAnima(bytes, name));
        },
      };
    }
  }, []);

  useEffect(() => {
    document.title = doc
      ? `${dirty ? '• ' : ''}${doc.name} - Vis Anima Studio`
      : 'Vis Anima Studio';
  }, [doc, dirty]);

  useEffect(() => {
    /**
     * Handles keyboard shortcuts.
     *
     * @param event - The key event.
     */
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) &&
        (target as HTMLInputElement).type !== 'range'
      )
        return;
      const s = studioStore.getState();
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (mod && key === 'z' && !event.shiftKey) s.undo();
      else if (mod && (key === 'y' || (key === 'z' && event.shiftKey))) s.redo();
      else if (mod && key === 's') void save(event.shiftKey);
      else if (mod && key === 'o') {
        if (isDesktop()) void openNative();
        else fileInput.current?.click();
      } else if (key === 'escape') {
        if (s.selectedPoints.length) s.setSelectedPoints([]);
        else if (s.meshMode) s.setMeshMode(false);
        else s.select([]);
      } else if (
        (key === 'delete' || key === 'backspace') &&
        s.meshMode &&
        s.selectedPoints.length
      ) {
        deleteSelectedVertices();
      } else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /**
   * Opens the files chosen in the file picker.
   *
   * @param event - The input's change event.
   */
  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;
    void mayDiscard().then((ok) => {
      if (ok) loadFromFiles(files).then(openDocument, reportError);
    });
  };

  /**
   * Imports the chosen PSD file as a new document.
   *
   * @param event - The input's change event.
   */
  const onPickPsd = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    void mayDiscard().then((ok) => {
      if (ok) void importPsdFile(file);
    });
  };

  /**
   * Picks a PSD with the native dialog and imports it.
   *
   * @returns Resolves when imported or cancelled.
   */
  const importPsdNative = async () => {
    if (!(await mayDiscard())) return;
    const picked = await pickFiles(PSD_FILTERS, false).catch((e: unknown) => {
      reportError(e);
      return null;
    });
    const file = picked?.files[0];
    if (file) await importPsdFile(file);
  };

  const s = studioStore.getState();
  return (
    <div className={`studio${tab === 'motions' ? ' studio--timeline' : ''}`}>
      <header className="studio__bar">
        <strong>Vis Anima Studio</strong>
        <label
          className="button button--primary"
          title="Open a .anima file (Ctrl+O)"
          onClick={(e) => nativeInstead(e, openNative)}
        >
          Open…
          <input
            ref={fileInput}
            type="file"
            accept=".anima"
            onChange={onPick}
            data-testid="open-input"
          />
        </label>
        <label
          className="button"
          title="Import a layered PSD: one mesh per layer, one part per group"
          onClick={(e) => nativeInstead(e, importPsdNative)}
        >
          Import PSD…
          <input type="file" accept=".psd" onChange={onPickPsd} data-testid="psd-input" />
        </label>
        <button
          disabled={!doc}
          onClick={() => setRigging(true)}
          title="Build a starting rig from the layers: head turn, blink, mouth, body, arms, physics"
        >
          Auto-rig…
        </button>
        <button
          disabled={!doc}
          onClick={() => setMerging(true)}
          title="Merge another model into this one"
        >
          Merge…
        </button>
        <button disabled={!doc} onClick={() => void save()} title="Save as .anima (Ctrl+S)">
          Save .anima
        </button>
        {isDesktop() && (
          <button
            disabled={!doc}
            onClick={() => void save(true)}
            title="Save to a new .anima file (Ctrl+Shift+S)"
          >
            Save as…
          </button>
        )}
        <span className="studio__sep" />
        <button disabled={!canUndo} onClick={() => s.undo()} title={`Undo ${undoLabel} (Ctrl+Z)`}>
          Undo
        </button>
        <button disabled={!canRedo} onClick={() => s.redo()} title={`Redo ${redoLabel} (Ctrl+Y)`}>
          Redo
        </button>
        <span className="studio__doc">
          {doc ? `${doc.name}${dirty ? ' •' : ''}` : 'No document'}
        </span>
      </header>
      <aside className="studio__left">
        <div className="studio__outliner">
          <h2>Outliner</h2>
          <Outliner />
        </div>
        <div className="studio__params">
          <h2>Parameters</h2>
          <ParametersPanel />
        </div>
      </aside>
      <main className="studio__viewport">
        <Viewport />
        {!doc && <p className="studio__empty">Open a .anima file, or import a layered PSD.</p>}
      </main>
      {tab === 'motions' && (
        <section className="studio__timeline">
          <Timeline />
        </section>
      )}
      <aside className="studio__right">
        <nav className="tabs">
          {TABS.map(([id, label]) => (
            <button key={id} className={tab === id ? 'is-active' : ''} onClick={() => s.setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="studio__tab">
          {doc && doc.warnings.length > 0 && tab === 'rig' && (
            <details className="warnings">
              <summary>{doc.warnings.length} import warning(s)</summary>
              <ul>
                {doc.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </details>
          )}
          {doc?.rigWarnings && doc.rigWarnings.length > 0 && tab === 'rig' && (
            <details className="warnings" open>
              <summary>{doc.rigWarnings.length} auto-rig note(s)</summary>
              <ul>
                {doc.rigWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </details>
          )}
          {tab === 'rig' && <RigInspector />}
          {tab === 'expressions' && <ExpressionsEditor />}
          {tab === 'motions' && <MotionEditor />}
          {tab === 'physics' && <PhysicsEditor />}
          {tab === 'preview' && <PreviewPanel />}
        </div>
      </aside>
      {merging && <MergeDialog onClose={() => setMerging(false)} />}
      {rigging && <AutoRigDialog onClose={() => setRigging(false)} />}
      <footer className={`studio__status${statusIsError ? ' is-error' : ''}`} role="status">
        {status}
      </footer>
    </div>
  );
}

/**
 * Root component of Vis Anima Studio: the character on a projector in the
 * middle, the menu above, a panel on each side, and the mode switch below.
 *
 * @module
 */
import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from 'react';
import { importPsdInBackground } from './authoring-client.js';
import { ExpressionsEditor } from './components/ExpressionsEditor.js';
import { AutoRigDialog } from './components/AutoRigDialog.js';
import { FollowThroughPanel } from './components/FollowThroughPanel.js';
import { MergeDialog } from './components/MergeDialog.js';
import { deleteSelectedVertices } from './components/MeshPanel.js';
import {
  deleteSelectedPoint,
  MotionEditor,
  Timeline,
  useMotionUi,
} from './components/MotionEditor.js';
import { MovesPanel } from './components/MovesPanel.js';
import { Outliner } from './components/Outliner.js';
import { Pane } from './components/Pane.js';
import { PartInspector } from './components/PartInspector.js';
import { PartsPanel } from './components/PartsPanel.js';
import { ParametersPanel } from './components/ParametersPanel.js';
import { PhysicsEditor } from './components/PhysicsEditor.js';
import { PerformView } from './components/PerformView.js';
import { Projector } from './components/Projector.js';
import { RecoveryNotice } from './components/RecoveryNotice.js';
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
import {
  isDirty,
  modeOf,
  studioStore,
  useStudio,
  type StudioMode,
  type StudioTab,
} from './store.js';

/** The modes, in order. */
const MODES: readonly (readonly [StudioMode, string, string])[] = [
  ['build', 'Build', 'Shape the character and how each part moves'],
  ['animate', 'Animate', 'Moves, expressions, and how hair and tail follow'],
  ['perform', 'Perform', 'See the character live, as an app will show it'],
];

/** The tabs in Animate with points and keys, in order. */
const ANIMATE_TABS: readonly (readonly [StudioTab, string])[] = [
  ['motions', 'Motions'],
  ['expressions', 'Expressions'],
  ['physics', 'Physics'],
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
  const [structure, setStructure] = useState(false);
  const [animateTab, setAnimateTab] = useState<StudioTab>('motions');
  const [performing, setPerforming] = useState(false);
  const [stage, setStage] = useState<HTMLElement | null>(null);
  const space = useRef<HTMLDivElement>(null);
  const doc = useStudio((s) => s.doc);
  const dirty = useStudio(isDirty);
  const tab = useStudio((s) => s.tab);
  const mode = modeOf(tab);
  const detail = useStudio((s) => s.detail);
  const fitted = useStudio((s) => s.viewFitted);
  const selected = useStudio((s) => s.selection.length > 0);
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
      } else if (
        (key === 'delete' || key === 'backspace') &&
        s.tab === 'motions' &&
        s.detail &&
        useMotionUi.getState().point >= 0
      ) {
        deleteSelectedPoint();
      } else if (key === 'f' && !mod && s.tab === 'rig') s.zoomToSelection();
      else if (key === 'home' && !(target instanceof HTMLInputElement)) s.fitView();
      else return;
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
  /**
   * Switches mode; Animate opens on the tab last used there.
   *
   * @param next - The mode.
   * @returns Nothing.
   */
  const setMode = (next: StudioMode) =>
    s.setTab(next === 'build' ? 'rig' : next === 'perform' ? 'preview' : animateTab);

  const leftTitle = mode === 'build' ? 'Parts' : detail ? 'Pose' : 'Moves';

  return (
    <div
      className="studio"
      data-mode={mode}
      data-tab={tab}
      data-detail={detail}
      data-panel={mode !== 'perform' || performing}
    >
      <main className="studio__stage">
        <div className="studio__space" ref={space}>
          <Projector />
        </div>
        <Viewport frame={space} />
        <div className="studio__avatar" ref={setStage} />
        {!doc && (
          <p className="studio__empty">Open a character, or import its art as a layered PSD.</p>
        )}
      </main>
      <header className="studio__bar">
        <strong>Vis Anima</strong>
        <label
          className="button"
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
          Save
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
        {doc && mode === 'build' && selected && (
          <button onClick={() => s.zoomToSelection()} title="Zoom in on what is selected (F)">
            Zoom in
          </button>
        )}
        {doc && !fitted && (
          <button onClick={() => s.fitView()} title="Show the whole character again (Home)">
            Fit view
          </button>
        )}
        <span
          className="studio__doc"
          title={dirty ? 'A copy of your unsaved work is kept, in case the app closes' : undefined}
        >
          {doc && `${doc.name}${dirty ? ' (unsaved)' : ''}`}
        </span>
      </header>
      {mode !== 'perform' && (
        <Pane key={leftTitle} side="left" label={leftTitle} flat={mode !== 'build' && detail}>
          {mode === 'build' && detail && (
            <nav className="tabs">
              <button aria-pressed={!structure} onClick={() => setStructure(false)}>
                Parts
              </button>
              <button aria-pressed={structure} onClick={() => setStructure(true)}>
                Structure
              </button>
            </nav>
          )}
          {!(mode === 'build' && detail) && <h2 className="pane__title">{leftTitle}</h2>}
          {mode === 'animate' ? (
            detail ? (
              <ParametersPanel />
            ) : (
              <MovesPanel />
            )
          ) : detail && structure ? (
            <Outliner />
          ) : (
            <PartsPanel />
          )}
        </Pane>
      )}
      {mode === 'perform' ? (
        <PerformView stage={stage} open={performing} onOpen={setPerforming} />
      ) : (
        <Pane side="right" label={mode === 'build' ? 'Build' : 'Follow-through'} flat={detail}>
          {mode === 'build' && <PartInspector />}
          {mode === 'animate' && !detail && (
            <>
              <h2 className="pane__title">Follow-through</h2>
              <FollowThroughPanel />
            </>
          )}
          {mode === 'animate' && detail && (
            <>
              <nav className="tabs">
                {ANIMATE_TABS.map(([id, label]) => (
                  <button
                    key={id}
                    aria-pressed={tab === id}
                    onClick={() => {
                      setAnimateTab(id);
                      s.setTab(id);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </nav>
              {tab === 'expressions' && <ExpressionsEditor />}
              {tab === 'motions' && <MotionEditor />}
              {tab === 'physics' && <PhysicsEditor />}
            </>
          )}
          {mode === 'animate' && doc && (
            <button
              className="detail-toggle"
              aria-expanded={detail}
              onClick={() => s.setDetail(!detail)}
              title="Edit motions on a timeline, expressions value by value, and the physics behind it all"
            >
              Points and keys
            </button>
          )}
        </Pane>
      )}
      {tab === 'motions' && detail && (
        <section className="studio__timeline" aria-label="Timeline">
          <Timeline />
        </section>
      )}
      <nav className="dock" aria-label="Mode">
        {MODES.map(([id, label, title]) => (
          <button key={id} aria-pressed={mode === id} title={title} onClick={() => setMode(id)}>
            {label}
          </button>
        ))}
      </nav>
      <RecoveryNotice />
      {merging && <MergeDialog onClose={() => setMerging(false)} />}
      {rigging && <AutoRigDialog onClose={() => setRigging(false)} />}
      <footer className={`studio__status${statusIsError ? ' is-error' : ''}`} role="status">
        {status}
      </footer>
    </div>
  );
}

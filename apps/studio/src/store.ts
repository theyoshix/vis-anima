/**
 * The Studio's document store: the open model with undo and redo, the
 * current parameter values, the selection and the viewport.
 *
 * Edits go through {@link StudioActions.edit} (one undo step) or a gesture
 * ({@link StudioActions.beginGesture}, {@link StudioActions.updateGesture},
 * {@link StudioActions.endGesture}), which turns a whole drag into one step.
 *
 * @module
 */
import { createDefaultParameterValues, type AnimaMeta, type Id, type Model } from '@vis-anima/core';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import {
  createHistory,
  pushHistory,
  redo,
  replacePresent,
  undo,
  type History,
} from './editing/history.js';
import { findObject } from './editing/objects.js';
import { DEFAULT_VIEW, type ViewState } from './editing/viewport.js';

/** The open document, apart from its edit history. */
export interface StudioDocument {
  /** Display name. */
  name: string;
  /** Encoded texture images, indexed like `model.textures`. */
  textures: Uint8Array[];
  /** Descriptive information written to `.anima` files. */
  meta: AnimaMeta;
  /** Warnings from opening the document. */
  warnings: string[];
  /** Warnings from the last auto-rig, if any. */
  rigWarnings?: string[];
  /** Changes every time a document is opened, so views know to reload textures. */
  revision: number;
  /** The `.anima` file it was opened from or last saved to (desktop app only), or null. */
  path: string | null;
}

/** The right-hand panel's tabs. */
export type StudioTab = 'rig' | 'expressions' | 'motions' | 'physics' | 'preview';

/** What the Studio is being used for; each mode shows its own panels. */
export type StudioMode = 'build' | 'animate' | 'perform';

/**
 * The mode a tab belongs to.
 *
 * @param tab - The tab.
 * @returns Its mode.
 */
export function modeOf(tab: StudioTab): StudioMode {
  if (tab === 'rig') return 'build';
  return tab === 'preview' ? 'perform' : 'animate';
}

/** An in-progress drag that becomes one undo step. */
export interface Gesture {
  /** The model when the gesture began. */
  base: Model;
  /** Label of the undo step. */
  label: string;
}

/** Store state. */
export interface StudioState {
  /** The open document, or null. */
  doc: StudioDocument | null;
  /** Edit history of the model, or null when nothing is open. */
  history: History<Model> | null;
  /** The model as last saved or opened, to tell whether there are unsaved changes. */
  savedModel: Model | null;
  /** Current parameter values by id. */
  values: Record<Id, number>;
  /** Parameter that key buttons act on. */
  activeParameter: Id | null;
  /** Selected objects; the first is the one being edited. */
  selection: Id[];
  /** Selected vertex or lattice point indices of the first selected object. */
  selectedPoints: number[];
  /** Viewport pan and zoom. */
  view: ViewState;
  /** Whether the view keeps fitting the model between the panels, until the user pans or zooms. */
  viewFitted: boolean;
  /** Counts requests to zoom in on the selection, which the viewport carries out. */
  zoomRequest: number;
  /** Objects being pointed at in a list or the viewport, to point out on the canvas. */
  hovered: readonly Id[];
  /**
   * Points and keys: Build shows the structure, keys and points for detailed
   * rigging, and dragging in the viewport edits shapes. When off, a click in
   * the viewport picks a whole part of the character.
   */
  detail: boolean;
  /** Message for the status bar. */
  status: string;
  /** Whether the status message is an error. */
  statusIsError: boolean;
  /** The drag in progress, if any. */
  gesture: Gesture | null;
  /** Right-hand panel tab. */
  tab: StudioTab;
  /** Show every mesh's wireframe, not just the selected ones. */
  showWireframes: boolean;
  /** Soft selection radius in canvas pixels; 0 moves only the selected points. */
  softSelection: number;
  /**
   * Mesh mode: the selected mesh's vertices and triangles are edited, rather
   * than its shape at the current key.
   */
  meshMode: boolean;
}

/** Store actions. */
export interface StudioActions {
  /**
   * Opens a document, replacing the current one.
   *
   * @param doc - The model, textures and information.
   */
  open(doc: {
    /** The model. */
    model: Model;
    /** Encoded textures. */
    textures: Uint8Array[];
    /** Display name. */
    name: string;
    /** Descriptive information. */
    meta: AnimaMeta;
    /** Warnings to show. */
    warnings: string[];
    /** The `.anima` file it came from, when known. */
    path?: string | undefined;
    /** Whether it has changes that are in no file yet, as when it is a recovery copy. */
    unsaved?: boolean;
  }): void;
  /**
   * Applies an edit as one undo step. Errors are shown in the status bar.
   *
   * @param label - What the edit does.
   * @param update - Returns the new model.
   * @returns True when the edit succeeded.
   */
  edit(label: string, update: (model: Model) => Model): boolean;
  /**
   * Starts a drag.
   *
   * @param label - Label of its undo step.
   */
  beginGesture(label: string): void;
  /**
   * Updates a drag. The update always starts from the model as it was when the drag began.
   *
   * @param update - Returns the new model from the starting model.
   */
  updateGesture(update: (base: Model) => Model): void;
  /** Finishes a drag, recording one undo step if anything changed. */
  endGesture(): void;
  /** Abandons a drag, restoring the starting model. */
  cancelGesture(): void;
  /** Steps back one edit. */
  undo(): void;
  /** Steps forward one edit. */
  redo(): void;
  /**
   * Sets a parameter value.
   *
   * @param id - Parameter id.
   * @param value - New value.
   */
  setValue(id: Id, value: number): void;
  /**
   * Sets several parameter values.
   *
   * @param values - Values by id.
   */
  setValues(values: Record<Id, number>): void;
  /** Puts every parameter back to its default. */
  resetValues(): void;
  /**
   * Chooses the parameter key buttons act on.
   *
   * @param id - Parameter id, or null.
   */
  setActiveParameter(id: Id | null): void;
  /**
   * Changes the selection.
   *
   * @param ids - Objects to select.
   * @param mode - Replace the selection, add to it, or toggle the objects.
   */
  select(ids: Id[], mode?: 'replace' | 'add' | 'toggle'): void;
  /**
   * Changes the selected points of the first selected object.
   *
   * @param points - Point indices.
   */
  setSelectedPoints(points: number[]): void;
  /**
   * Changes the viewport.
   *
   * @param view - Pan and zoom.
   * @param fitted - Whether this is the fitted view rather than one the user chose.
   */
  setView(view: ViewState, fitted?: boolean): void;
  /** Goes back to fitting the model between the panels. */
  fitView(): void;
  /** Zooms in on the selection, or fits the whole model when nothing is selected. */
  zoomToSelection(): void;
  /**
   * Points out objects on the canvas.
   *
   * @param ids - The objects; none to stop.
   */
  setHovered(ids: readonly Id[]): void;
  /**
   * Shows or hides points and keys. Hiding them also leaves mesh mode and
   * clears the point selection.
   *
   * @param on - Whether to show them.
   */
  setDetail(on: boolean): void;
  /**
   * Shows a message in the status bar.
   *
   * @param message - The message.
   * @param isError - Whether it reports a problem.
   */
  setStatus(message: string, isError?: boolean): void;
  /**
   * Replaces the warnings from the last auto-rig.
   *
   * @param warnings - The warnings.
   */
  setRigWarnings(warnings: string[]): void;
  /**
   * Switches the right-hand panel.
   *
   * @param tab - The tab.
   */
  setTab(tab: StudioTab): void;
  /**
   * Turns all-mesh wireframes on or off.
   *
   * @param show - Whether to show them.
   */
  setShowWireframes(show: boolean): void;
  /**
   * Turns mesh mode on or off. It only stays on while an art mesh is the
   * first selected object.
   *
   * @param on - Whether to edit the mesh itself.
   */
  setMeshMode(on: boolean): void;
  /**
   * Sets the soft selection radius.
   *
   * @param radius - Radius in canvas pixels; 0 for none.
   */
  setSoftSelection(radius: number): void;
  /**
   * Records the current model as saved.
   *
   * @param path - Where it was saved, when known; later saves go there.
   */
  markSaved(path?: string): void;
}

/** The whole store. */
export type Studio = StudioState & StudioActions;

/**
 * The current model.
 *
 * @param state - Store state.
 * @returns The model, or null when nothing is open.
 */
export function currentModel(state: Pick<StudioState, 'history'>): Model | null {
  return state.history?.present.state ?? null;
}

/**
 * Whether there are unsaved changes.
 *
 * @param state - Store state.
 * @returns True when the model differs from the last saved or opened one.
 */
export function isDirty(state: Pick<StudioState, 'history' | 'savedModel'>): boolean {
  return state.history !== null && state.history.present.state !== state.savedModel;
}

/**
 * Drops selected objects that no longer exist, for after undo or an edit.
 *
 * @param model - The model.
 * @param selection - Selected ids.
 * @returns The ids that still exist.
 */
function validSelection(model: Model, selection: readonly Id[]): Id[] {
  return selection.filter((id) => findObject(model, id));
}

/**
 * Drops selected points the first selected object no longer has, for after
 * undo or an edit that changed a mesh's vertices.
 *
 * @param model - The model.
 * @param selection - Selected ids.
 * @param points - Selected point indices.
 * @returns The points that still exist.
 */
export function validPoints(model: Model, selection: readonly Id[], points: number[]): number[] {
  const object = selection[0] ? findObject(model, selection[0]) : undefined;
  let count = Infinity;
  if (object?.kind === 'mesh') count = object.object.uvs.length / 2;
  else if (object?.kind === 'warp') count = (object.object.rows + 1) * (object.object.columns + 1);
  const valid = points.filter((p) => p < count);
  return valid.length === points.length ? points : valid;
}

/**
 * Creates a Studio store. The app uses one shared store; tests make their own.
 *
 * @returns The store.
 */
export function createStudioStore(): StoreApi<Studio> {
  let revision = 0;
  return createStore<Studio>()((set, get) => ({
    doc: null,
    history: null,
    savedModel: null,
    values: {},
    activeParameter: null,
    selection: [],
    selectedPoints: [],
    view: DEFAULT_VIEW,
    viewFitted: true,
    zoomRequest: 0,
    hovered: [],
    detail: false,
    status: '',
    statusIsError: false,
    gesture: null,
    tab: 'rig',
    showWireframes: false,
    softSelection: 0,
    meshMode: false,

    /**
     * See {@link StudioActions.open}.
     *
     * @param doc - The document.
     */
    open(doc) {
      const { model, textures, name, meta, warnings } = doc;
      revision += 1;
      set({
        doc: { name, textures, meta, warnings, revision, path: doc.path ?? null },
        history: createHistory(model),
        savedModel: doc.unsaved ? null : model,
        values: Object.fromEntries(createDefaultParameterValues(model)),
        activeParameter: model.parameters[0]?.id ?? null,
        selection: [],
        selectedPoints: [],
        viewFitted: true,
        hovered: [],
        gesture: null,
        meshMode: false,
        status: warnings.length
          ? `Opened ${name} with ${warnings.length} warning(s).`
          : `Opened ${name}.`,
        statusIsError: false,
      });
    },

    /**
     * See {@link StudioActions.edit}.
     *
     * @param label - What the edit does.
     * @param update - Returns the new model.
     * @returns True when the edit succeeded.
     */
    edit(label, update) {
      const { history, gesture } = get();
      if (!history || gesture) return false;
      try {
        const next = update(history.present.state);
        if (next === history.present.state) return true;
        set({
          history: pushHistory(history, next, label),
          selection: validSelection(next, get().selection),
          selectedPoints: validPoints(next, get().selection, get().selectedPoints),
          status: label,
          statusIsError: false,
        });
        return true;
      } catch (error) {
        set({
          status: error instanceof Error ? error.message : String(error),
          statusIsError: true,
        });
        return false;
      }
    },

    /**
     * See {@link StudioActions.beginGesture}.
     *
     * @param label - Undo label.
     */
    beginGesture(label) {
      const { history } = get();
      if (!history) return;
      set({ gesture: { base: history.present.state, label } });
    },

    /**
     * See {@link StudioActions.updateGesture}.
     *
     * @param update - Returns the new model from the starting model.
     */
    updateGesture(update) {
      const { history, gesture } = get();
      if (!history || !gesture) return;
      set({ history: replacePresent(history, update(gesture.base)) });
    },

    /**
     * See {@link StudioActions.endGesture}.
     */
    endGesture() {
      const { history, gesture } = get();
      if (!history || !gesture) return;
      const final = history.present.state;
      const restored = replacePresent(history, gesture.base);
      set({
        gesture: null,
        history: pushHistory(restored, final, gesture.label),
        ...(final !== gesture.base && { status: gesture.label, statusIsError: false }),
      });
    },

    /**
     * See {@link StudioActions.cancelGesture}.
     */
    cancelGesture() {
      const { history, gesture } = get();
      if (!history || !gesture) return;
      set({ gesture: null, history: replacePresent(history, gesture.base) });
    },

    /**
     * See {@link StudioActions.undo}.
     */
    undo() {
      const { history, gesture } = get();
      if (!history || gesture || !history.past.length) return;
      const next = undo(history);
      set({
        history: next,
        selection: validSelection(next.present.state, get().selection),
        selectedPoints: validPoints(next.present.state, get().selection, get().selectedPoints),
        status: `Undid ${history.present.label}`,
        statusIsError: false,
      });
    },

    /**
     * See {@link StudioActions.redo}.
     */
    redo() {
      const { history, gesture } = get();
      if (!history || gesture || !history.future.length) return;
      const next = redo(history);
      set({
        history: next,
        selection: validSelection(next.present.state, get().selection),
        selectedPoints: validPoints(next.present.state, get().selection, get().selectedPoints),
        status: `Redid ${next.present.label}`,
        statusIsError: false,
      });
    },

    /**
     * See {@link StudioActions.setValue}.
     *
     * @param id - Parameter id.
     * @param value - New value.
     */
    setValue(id, value) {
      set({ values: { ...get().values, [id]: value } });
    },

    /**
     * See {@link StudioActions.setValues}.
     *
     * @param values - Values by id.
     */
    setValues(values) {
      set({ values: { ...get().values, ...values } });
    },

    /**
     * See {@link StudioActions.resetValues}.
     */
    resetValues() {
      const model = currentModel(get());
      if (model) set({ values: Object.fromEntries(createDefaultParameterValues(model)) });
    },

    /**
     * See {@link StudioActions.setActiveParameter}.
     *
     * @param id - Parameter id, or null.
     */
    setActiveParameter(id) {
      set({ activeParameter: id });
    },

    /**
     * See {@link StudioActions.select}.
     *
     * @param ids - Objects to select.
     * @param mode - How to combine with the current selection.
     */
    select(ids, mode = 'replace') {
      const current = get().selection;
      let selection: Id[];
      if (mode === 'replace') selection = [...new Set(ids)];
      else if (mode === 'add') selection = [...new Set([...current, ...ids])];
      else {
        selection = current.filter((id) => !ids.includes(id));
        for (const id of ids) if (!current.includes(id)) selection.push(id);
      }
      const samePrimary = selection[0] === current[0];
      set({ selection, ...(samePrimary ? {} : { selectedPoints: [], meshMode: false }) });
    },

    /**
     * See {@link StudioActions.setSelectedPoints}.
     *
     * @param points - Point indices.
     */
    setSelectedPoints(points) {
      set({ selectedPoints: points });
    },

    /**
     * See {@link StudioActions.setView}.
     *
     * @param view - Pan and zoom.
     * @param fitted - Whether this is the fitted view.
     */
    setView(view, fitted = false) {
      set({ view, viewFitted: fitted });
    },

    /**
     * See {@link StudioActions.fitView}.
     */
    fitView() {
      set({ viewFitted: true });
    },

    /**
     * See {@link StudioActions.zoomToSelection}.
     */
    zoomToSelection() {
      const { selection, zoomRequest } = get();
      set(selection.length ? { zoomRequest: zoomRequest + 1 } : { viewFitted: true });
    },

    /**
     * See {@link StudioActions.setHovered}.
     *
     * @param ids - The objects.
     */
    setHovered(ids) {
      const current = get().hovered;
      if (ids.length !== current.length || ids.some((id, i) => id !== current[i]))
        set({ hovered: ids });
    },

    /**
     * See {@link StudioActions.setDetail}.
     *
     * @param on - Whether to show points and keys.
     */
    setDetail(on) {
      set({ detail: on, ...(on ? {} : { meshMode: false, selectedPoints: [] }) });
    },

    /**
     * See {@link StudioActions.setStatus}.
     *
     * @param message - The message.
     * @param isError - Whether it reports a problem.
     */
    setStatus(message, isError = false) {
      set({ status: message, statusIsError: isError });
    },
    /**
     * Replaces the warnings from the last auto-rig.
     *
     * @param warnings - The warnings.
     */
    setRigWarnings(warnings) {
      const doc = get().doc;
      if (doc) set({ doc: { ...doc, rigWarnings: warnings } });
    },

    /**
     * See {@link StudioActions.setTab}.
     *
     * @param tab - The tab.
     */
    setTab(tab) {
      set({ tab });
    },

    /**
     * See {@link StudioActions.setShowWireframes}.
     *
     * @param show - Whether to show them.
     */
    setShowWireframes(show) {
      set({ showWireframes: show });
    },

    /**
     * See {@link StudioActions.setMeshMode}.
     *
     * @param on - Whether to edit the mesh itself.
     */
    setMeshMode(on) {
      const model = currentModel(get());
      const primary = get().selection[0];
      const isMesh = !!model && model.meshes.some((m) => m.id === primary);
      set({ meshMode: on && isMesh, selectedPoints: [] });
    },

    /**
     * See {@link StudioActions.setSoftSelection}.
     *
     * @param radius - Radius in canvas pixels.
     */
    setSoftSelection(radius) {
      set({ softSelection: Math.max(0, radius) });
    },

    /**
     * See {@link StudioActions.markSaved}.
     *
     * @param path - Where it was saved, when known.
     */
    markSaved(path) {
      const doc = get().doc;
      set({
        savedModel: currentModel(get()),
        ...(doc && path !== undefined ? { doc: { ...doc, path } } : {}),
      });
    },
  }));
}

/**
 * Builds a parameter lookup from the store's values, falling back to defaults.
 *
 * @param model - The model.
 * @param values - Current values.
 * @returns The lookup.
 */
export function valueLookup(model: Model, values: Record<Id, number>): (id: Id) => number {
  const defaults = new Map(model.parameters.map((p) => [p.id, p.default]));
  return (id) => values[id] ?? defaults.get(id) ?? 0;
}

/**
 * Whether the viewport edits points, rather than picking whole parts.
 *
 * @param state - Store state.
 * @returns True in Build with points and keys shown.
 */
export function editsPoints(state: Pick<StudioState, 'tab' | 'detail'>): boolean {
  return state.tab === 'rig' && state.detail;
}

/** The app's store. */
export const studioStore = createStudioStore();

/**
 * Reads from the app's store in a component, re-rendering when the selected value changes.
 *
 * @param selector - Picks a value from the state.
 * @returns The value.
 */
export function useStudio<T>(selector: (state: Studio) => T): T {
  return useStore(studioStore, selector);
}

/**
 * The merge dialog: pick another model and merge it into the open document.
 *
 * @module
 */
import type { MergeOptions } from '@vis-anima/authoring';
import { useState, type ChangeEvent } from 'react';
import { runAuthoring } from '../authoring-client.js';
import { namespaceFromName } from '../authoring-io.js';
import { loadFromFiles, type LoadedModel } from '../load-model.js';
import { ANIMA_FILTERS, isDesktop, pickFiles } from '../platform.js';
import { currentModel, studioStore } from '../store.js';

/** Props for {@link MergeDialog}. */
export interface MergeDialogProps {
  /** Closes the dialog. */
  onClose(): void;
}

/** How shared parameters are handled, with labels for the choice list. */
const PARAMETER_CHOICES: readonly (readonly [NonNullable<MergeOptions['parameters']>, string])[] = [
  ['unify', 'Share every parameter both models have'],
  ['unify-standard', 'Share only standard ones (head angle, eyes, mouth…)'],
  ['separate', 'Keep all parameters separate'],
];

/**
 * Lets the user choose a model and how to merge it.
 *
 * @param props - The close callback.
 * @returns The dialog.
 */
export function MergeDialog({ onClose }: MergeDialogProps) {
  const [added, setAdded] = useState<LoadedModel | null>(null);
  const [namespace, setNamespace] = useState('');
  const [parameters, setParameters] = useState<NonNullable<MergeOptions['parameters']>>('unify');
  const [mergeParts, setMergeParts] = useState(false);
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  const [scale, setScale] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  /**
   * Loads the chosen model.
   *
   * @param event - The file input's change event.
   */
  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    loadChosen(Array.from(event.target.files ?? []));
  };

  /**
   * Loads chosen files as the model to merge.
   *
   * @param files - The files.
   */
  const loadChosen = (files: File[]) => {
    if (!files.length) return;
    setError('');
    loadFromFiles(files).then(
      (doc) => {
        setAdded(doc);
        setNamespace(namespaceFromName(doc.name));
      },
      (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
    );
  };

  /** Runs the merge and opens the result. */
  const merge = () => {
    const state = studioStore.getState();
    const model = currentModel(state);
    if (!added || !model || !state.doc) return;
    setBusy(true);
    setError('');
    const options: MergeOptions = {
      namespace: namespace.trim() || 'merged',
      parameters,
      parts: mergeParts ? 'merge' : 'separate',
      placement: { x, y, scale },
    };
    runAuthoring({
      kind: 'merge',
      open: { model, textures: state.doc.textures, name: state.doc.name, meta: state.doc.meta },
      request: { added, options },
    }).then(
      (doc) => {
        const s = studioStore.getState();
        s.open(doc);
        s.setStatus(
          `Merged ${added.name} into ${doc.name}: ${doc.model.meshes.length} meshes. Save to keep it.`,
        );
        onClose();
      },
      (e: unknown) => {
        setBusy(false);
        setError(e instanceof Error ? e.message : String(e));
      },
    );
  };

  return (
    <div className="dialog-backdrop" role="presentation" onClick={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="merge-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="merge-title">Merge a model into this one</h2>
        <p className="muted">
          The other model&apos;s meshes go on top of this one&apos;s, its ids get a prefix, and the
          textures are repacked. This starts a new undo history.
        </p>
        <label
          className="button"
          onClick={(e) => {
            if (!isDesktop()) return;
            e.preventDefault();
            pickFiles(ANIMA_FILTERS, false).then(
              (picked) => picked && loadChosen(picked.files),
              (err: unknown) => setError(String(err)),
            );
          }}
        >
          {added ? `Chosen: ${added.name}` : 'Choose a .anima file…'}
          <input type="file" accept=".anima" onChange={onPick} data-testid="merge-input" />
        </label>
        {added && (
          <div className="dialog__fields">
            <label>
              Id prefix
              <input value={namespace} onChange={(e) => setNamespace(e.target.value)} />
            </label>
            <label>
              Parameters
              <select
                value={parameters}
                onChange={(e) => setParameters(e.target.value as typeof parameters)}
              >
                {PARAMETER_CHOICES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={mergeParts}
                onChange={(e) => setMergeParts(e.target.checked)}
              />
              Put meshes into parts with the same id
            </label>
            <fieldset>
              <legend>Placement on this canvas (pixels)</legend>
              <label>
                X <input type="number" value={x} onChange={(e) => setX(Number(e.target.value))} />
              </label>
              <label>
                Y <input type="number" value={y} onChange={(e) => setY(Number(e.target.value))} />
              </label>
              <label>
                Scale
                <input
                  type="number"
                  step="0.05"
                  min="0.01"
                  value={scale}
                  onChange={(e) => setScale(Number(e.target.value) || 1)}
                />
              </label>
            </fieldset>
          </div>
        )}
        {error && <p className="dialog__error">{error}</p>}
        <div className="dialog__actions">
          <button onClick={onClose}>Cancel</button>
          <button className="button--primary" disabled={!added || busy} onClick={merge}>
            {busy ? 'Merging…' : 'Merge'}
          </button>
        </div>
      </div>
    </div>
  );
}

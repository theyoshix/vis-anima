/**
 * The Clipping section of points and keys: which meshes clip the selected art
 * mesh, whether it is drawn inside or outside them, and which meshes it
 * clips in turn.
 *
 * @module
 */
import type { ArtMesh, Id, Model } from '@vis-anima/core';
import { addMasks, meshesClippedBy, removeMask, setInvertMask } from '../editing/masks.js';
import { studioStore, useStudio } from '../store.js';
import { Section, SelectField } from './fields.js';

/** Props for {@link ClippingPanel}. */
interface ClippingPanelProps {
  /** The model. */
  model: Model;
  /** The selected mesh. */
  mesh: ArtMesh;
}

/**
 * The Clipping section for one art mesh.
 *
 * @param props - The model and mesh.
 * @returns The section.
 */
export function ClippingPanel({ model, mesh }: ClippingPanelProps) {
  const selection = useStudio((s) => s.selection);
  const s = studioStore.getState();
  const names = new Map(model.meshes.map((m) => [m.id, m.name]));
  /**
   * A mesh's display name.
   *
   * @param id - Mesh id.
   * @returns Its name, or the id when it has none.
   */
  const nameOf = (id: Id) => names.get(id) ?? id;
  const candidates = model.meshes.filter((m) => m.id !== mesh.id && !mesh.masks.includes(m.id));
  const others = selection.slice(1).filter((id) => names.has(id) && !mesh.masks.includes(id));
  const clips = meshesClippedBy(model, mesh.id);

  /**
   * Adds masks as one undo step.
   *
   * @param ids - Mesh ids.
   */
  const add = (ids: Id[]) => {
    s.edit(ids.length === 1 ? 'Add mask' : 'Add masks', (m) => addMasks(m, mesh.id, ids));
  };

  return (
    <Section title="Clipping">
      {mesh.masks.length > 0 ? (
        <>
          <p className="hint">
            Drawn only {mesh.invertMask ? 'outside' : 'inside'}{' '}
            {mesh.masks.length === 1 ? 'this mesh' : 'these meshes'}:
          </p>
          <ul className="mask-list">
            {mesh.masks.map((id) => (
              <li key={id}>
                <button className="link" title="Select this mask" onClick={() => s.select([id])}>
                  {nameOf(id)}
                </button>
                <button
                  className="chip"
                  title={`Stop clipping ${mesh.name} to ${nameOf(id)}`}
                  aria-label={`Remove mask ${nameOf(id)}`}
                  onClick={() => s.edit('Remove mask', (m) => removeMask(m, mesh.id, id))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <label className="field field--inline">
            <input
              type="checkbox"
              checked={mesh.invertMask}
              onChange={(e) =>
                s.edit(e.target.checked ? 'Invert mask' : 'Un-invert mask', (m) =>
                  setInvertMask(m, mesh.id, e.target.checked),
                )
              }
            />
            <span>Invert: draw only outside the masks</span>
          </label>
        </>
      ) : (
        <p className="hint">Not clipped: drawn in full.</p>
      )}
      <SelectField
        label="Add a mask"
        value=""
        options={[
          ['', 'Choose a mesh…'],
          ...candidates.map((m): [string, string] => [m.id, m.name]),
        ]}
        onChange={(id) => id && add([id])}
      />
      {others.length > 0 && (
        <div className="buttons">
          <button
            title="Shift-click meshes after this one, then clip it to them"
            onClick={() => add(others)}
          >
            Clip to{' '}
            {others.length === 1
              ? nameOf(others[0]!)
              : `the ${others.length} other selected meshes`}
          </button>
        </div>
      )}
      {clips.length > 0 && (
        <p className="hint">
          Clips:{' '}
          {clips.map((id, i) => (
            <span key={id}>
              {i > 0 && ', '}
              <button className="link" onClick={() => s.select([id])}>
                {nameOf(id)}
              </button>
            </span>
          ))}
        </p>
      )}
    </Section>
  );
}

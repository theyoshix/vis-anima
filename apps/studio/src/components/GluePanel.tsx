/**
 * The Glue section of points and keys: the seams the selected art mesh is glued
 * along, their strength and meeting point, and gluing it to another mesh.
 *
 * @module
 */
import type { ArtMesh, Glue, Id, Model } from '@vis-anima/core';
import { useState } from 'react';
import {
  addGlue,
  DEFAULT_GLUE_DISTANCE,
  deleteGlue,
  gluesOf,
  repairGlue,
  updateGlue,
} from '../editing/glue.js';
import { studioStore, useStudio } from '../store.js';
import { NumberField, Section } from './fields.js';

/** Props for {@link GluePanel}. */
interface GluePanelProps {
  /** The model. */
  model: Model;
  /** The selected mesh. */
  mesh: ArtMesh;
}

/**
 * The Glue section for one art mesh.
 *
 * @param props - The model and mesh.
 * @returns The section.
 */
export function GluePanel({ model, mesh }: GluePanelProps) {
  const selection = useStudio((s) => s.selection);
  const [distance, setDistance] = useState(DEFAULT_GLUE_DISTANCE);
  const s = studioStore.getState();
  const names = new Map(model.meshes.map((m) => [m.id, m.name]));
  const glues = gluesOf(model, mesh.id);
  const others = selection
    .slice(1)
    .filter((id) => names.has(id) && !glues.some((g) => g.meshes.includes(id)));

  /**
   * Glues the mesh to each of the other selected meshes, as one undo step.
   *
   * @param ids - The other meshes.
   */
  const glueTo = (ids: Id[]) => {
    s.edit(ids.length === 1 ? 'Glue' : 'Glue meshes', (m) =>
      ids.reduce((acc, id) => addGlue(acc, mesh.id, id, distance).model, m),
    );
  };

  return (
    <Section title="Glue">
      {glues.length === 0 && (
        <p className="hint">
          Not glued. Shift-click a mesh that meets this one, then glue them, so the seam between
          them holds when they move differently.
        </p>
      )}
      {glues.map((g) => (
        <GlueRow key={g.id} glue={g} names={names} distance={distance} />
      ))}
      <div className="grid-fields">
        <NumberField
          label="Within (px)"
          title="Outline vertices of the two meshes closer than this are glued in pairs"
          value={distance}
          min={1}
          max={100}
          step={1}
          onCommit={setDistance}
        />
      </div>
      {others.length > 0 && (
        <div className="buttons">
          <button onClick={() => glueTo(others)}>
            Glue to{' '}
            {others.length === 1 ? names.get(others[0]!) : `the ${others.length} other meshes`}
          </button>
        </div>
      )}
    </Section>
  );
}

/** Props for {@link GlueRow}. */
interface GlueRowProps {
  /** The glue. */
  glue: Glue;
  /** Mesh names by id. */
  names: ReadonlyMap<Id, string>;
  /** Distance for finding pairs again, in canvas pixels. */
  distance: number;
}

/**
 * One glue's settings.
 *
 * @param props - The glue, mesh names and pairing distance.
 * @returns The controls.
 */
function GlueRow({ glue, names, distance }: GlueRowProps) {
  const s = studioStore.getState();
  const [first, second] = glue.meshes.map((id) => names.get(id) ?? id) as [string, string];
  const pairs = glue.pairs.length / 2;
  return (
    <div className="glue">
      <p className="glue__title">
        <strong>{glue.name}</strong>{' '}
        <span className={pairs ? 'muted' : 'warning'}>
          {pairs} {pairs === 1 ? 'pair' : 'pairs'}
        </span>
      </p>
      <div className="grid-fields">
        <NumberField
          label="Strength"
          title="0 lets the seam open freely; 1 holds it closed"
          value={glue.intensity}
          min={0}
          max={1}
          step={0.05}
          onCommit={(intensity) =>
            s.edit('Change glue strength', (m) => updateGlue(m, glue.id, { intensity }))
          }
        />
        <NumberField
          label="Meets at"
          title={`0: at ${first} (only ${second} moves); 0.5: halfway; 1: at ${second}`}
          value={glue.weights[0] ?? 0.5}
          min={0}
          max={1}
          step={0.05}
          onCommit={(weight) =>
            s.edit('Change glue meeting point', (m) => updateGlue(m, glue.id, { weight }))
          }
        />
      </div>
      <div className="buttons">
        <button
          title="Find the pairs again, for example after moving or editing either mesh"
          onClick={() => s.edit('Re-pair glue', (m) => repairGlue(m, glue.id, distance))}
        >
          Re-pair
        </button>
        <button onClick={() => s.edit('Delete glue', (m) => deleteGlue(m, glue.id))}>Delete</button>
      </div>
    </div>
  );
}

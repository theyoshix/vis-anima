/**
 * The auto-rig panel: check what each mesh is, then build a starting rig.
 * It sits beside the viewport rather than over it, so hovering a row can
 * highlight that mesh on the canvas.
 *
 * @module
 */
import type { Id } from '@vis-anima/core';
import { useMemo, useState } from 'react';
import { autoRig, EXPRESSIONS, guessRoles, RIG_ROLES, type RigRole } from '../editing/autorig.js';
import { currentModel, studioStore, useStudio } from '../store.js';

/** Props for {@link AutoRigDialog}. */
export interface AutoRigDialogProps {
  /** Closes the panel. */
  onClose(): void;
}

/**
 * Lets the user assign roles and run the auto-rig.
 *
 * @param props - The close callback.
 * @returns The panel.
 */
export function AutoRigDialog({ onClose }: AutoRigDialogProps) {
  const model = useStudio(currentModel);
  const [roles, setRoles] = useState<Map<Id, RigRole>>(() =>
    model ? guessRoles(model) : new Map(),
  );
  const [physics, setPhysics] = useState(true);
  const [expressions, setExpressions] = useState(true);
  const [error, setError] = useState('');
  const parts = useMemo(() => new Map(model?.parts.map((p) => [p.id, p.name])), [model]);
  if (!model) return null;

  // Top layer first, as in a paint program.
  const meshes = [...model.meshes].reverse();
  const replacing = model.meshes.some(
    (m) =>
      (roles.get(m.id) ?? 'ignore') !== 'ignore' &&
      (m.parentDeformer !== null || m.keyforms.parameters.length > 0),
  );
  const hasFace = [...roles.values()].includes('face');

  /**
   * Changes one mesh's role.
   *
   * @param id - Mesh id.
   * @param role - The new role.
   */
  const setRole = (id: Id, role: RigRole) => {
    const next = new Map(roles);
    next.set(id, role);
    setRoles(next);
  };

  /** Builds the rig as one undoable step. */
  const run = () => {
    const s = studioStore.getState();
    let warnings: string[] = [];
    let failure = '';
    s.edit('Auto-rig', (m) => {
      try {
        const result = autoRig(m, { roles, physics, expressions });
        warnings = result.warnings;
        return result.model;
      } catch (e) {
        failure = e instanceof Error ? e.message : String(e);
        return m;
      }
    });
    if (failure) {
      setError(failure);
      return;
    }
    s.resetValues();
    s.setRigWarnings(warnings);
    s.setStatus(
      warnings.length
        ? `Auto-rigged, with ${warnings.length} note(s), listed in Build. Try the sliders, then refine any key.`
        : 'Auto-rigged. Try the sliders, then refine any key.',
    );
    onClose();
  };

  return (
    <div className="dialog dialog--side" role="dialog" aria-labelledby="autorig-title">
      <h2 id="autorig-title">Auto-rig</h2>
      <p className="muted">
        Builds head turn, blinking, gaze, brows, mouth, body, breathing, shoulders, arms (with
        elbows and wrists when drawn apart), planted legs and hair physics from your layers. Check
        what each mesh is; hover a row to see it on the canvas. Sides follow the screen: the left
        eye is the one on the left.
      </p>
      <div className="rig-roles">
        {meshes.map((m) => (
          <label
            key={m.id}
            className="rig-roles__row"
            onMouseEnter={() => studioStore.getState().setHovered([m.id])}
            onMouseLeave={() => studioStore.getState().setHovered([])}
          >
            <span className="rig-roles__name" title={m.id}>
              {m.name}
              {m.part && <small> {parts.get(m.part) ?? m.part}</small>}
            </span>
            <select
              value={roles.get(m.id) ?? 'ignore'}
              onChange={(e) => setRole(m.id, e.target.value as RigRole)}
              title={RIG_ROLES.find((r) => r.role === roles.get(m.id))?.description}
            >
              {RIG_ROLES.map((r) => (
                <option key={r.role} value={r.role} title={r.description}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="dialog__fields">
        <label className="checkbox">
          <input type="checkbox" checked={physics} onChange={(e) => setPhysics(e.target.checked)} />
          Hair and arm physics
        </label>
        <label className="checkbox" title={EXPRESSIONS.map(([name]) => name).join(', ')}>
          <input
            type="checkbox"
            checked={expressions}
            onChange={(e) => setExpressions(e.target.checked)}
          />
          {EXPRESSIONS.length} expressions, from happy and sad to curious and bored
        </label>
      </div>
      {replacing && (
        <p className="muted">Meshes that are already rigged are reset to their rest pose first.</p>
      )}
      {!hasFace && <p className="dialog__error">Mark at least one mesh as the face.</p>}
      {error && <p className="dialog__error">{error}</p>}
      <div className="dialog__actions">
        <button onClick={onClose}>Cancel</button>
        <button className="button--primary" disabled={!hasFace} onClick={run}>
          Rig it
        </button>
      </div>
    </div>
  );
}

/**
 * Points and keys: details of the selected object, its keyforms, its parent
 * deformer, and buttons that create deformers.
 *
 * @module
 */
import type { Id, Model } from '@vis-anima/core';
import { useState } from 'react';
import {
  createRotationDeformer,
  createWarpDeformer,
  deleteDeformer,
  isInside,
  reparent,
  resizeWarpLattice,
} from '../editing/deformers.js';
import { activeFormIndex, formParameterValues, setForm } from '../editing/grid.js';
import { copyForm, setRotationForm } from '../editing/keyform-edit.js';
import { findCounterpart, mirrorKey } from '../editing/mirror.js';
import {
  findObject,
  gridOf,
  updateDeformer,
  updateGrid,
  updateMesh,
  updatePart,
  type RigObject,
} from '../editing/objects.js';
import { currentModel, studioStore, useStudio, valueLookup } from '../store.js';
import { formatNumber, NumberField, Section, SelectField, TextField } from './fields.js';
import { ClippingPanel } from './ClippingPanel.js';
import { GluePanel } from './GluePanel.js';
import { MeshPanel } from './MeshPanel.js';

/**
 * Describes a form's position in parameter space.
 *
 * @param model - The model.
 * @param object - The object.
 * @param index - Form index.
 * @returns Such as "Angle X = 30".
 */
function describeForm(model: Model, object: RigObject, index: number): string {
  const values = formParameterValues(gridOf(object), index);
  if (!values.size) return 'rest shape (no keys)';
  return [...values]
    .map(
      ([id, v]) => `${model.parameters.find((p) => p.id === id)?.name ?? id} = ${formatNumber(v)}`,
    )
    .join(', ');
}

/**
 * Points and keys.
 *
 * @returns The panel.
 */
export function RigInspector() {
  const model = useStudio(currentModel);
  const selection = useStudio((s) => s.selection);
  const values = useStudio((s) => s.values);
  const showWireframes = useStudio((st) => st.showWireframes);
  const softSelection = useStudio((st) => st.softSelection);
  const [lattice, setLattice] = useState({ rows: 5, columns: 5 });
  if (!model) return <p className="hint">Open a model to start rigging.</p>;
  const s = studioStore.getState();
  const objects = selection.map((id) => findObject(model, id)).filter((o) => o !== undefined);
  const movable = objects.filter((o) => o.kind !== 'part');
  const primary = objects[0];

  /**
   * Creates a deformer around the selection and selects it.
   *
   * @param kind - Which kind.
   */
  const create = (kind: 'warp' | 'rotation') => {
    let created: Id | null = null;
    const ids = movable.map((o) => o.object.id);
    s.edit(kind === 'warp' ? 'New warp deformer' : 'New rotation deformer', (m) => {
      const out =
        kind === 'warp'
          ? createWarpDeformer(m, { children: ids, ...lattice })
          : createRotationDeformer(m, { children: ids });
      created = out.id;
      return out.model;
    });
    if (created) s.select([created]);
  };

  return (
    <div className="inspector">
      <Section title="Create">
        <p className="hint">
          {movable.length
            ? `${movable.length} object(s) selected. Shift-click in the viewport or structure to add more.`
            : 'Select meshes or deformers, then wrap them in a new deformer.'}
        </p>
        <div className="grid-fields">
          <NumberField
            label="Rows"
            value={lattice.rows}
            min={1}
            max={20}
            step={1}
            onCommit={(rows) => setLattice({ ...lattice, rows })}
          />
          <NumberField
            label="Columns"
            value={lattice.columns}
            min={1}
            max={20}
            step={1}
            onCommit={(columns) => setLattice({ ...lattice, columns })}
          />
        </div>
        <div className="buttons">
          <button disabled={!movable.length} onClick={() => create('warp')}>
            + Warp deformer
          </button>
          <button disabled={!movable.length} onClick={() => create('rotation')}>
            + Rotation deformer
          </button>
        </div>
      </Section>
      {primary ? (
        <ObjectDetails key={primary.object.id} model={model} object={primary} values={values} />
      ) : (
        <p className="hint">
          Click a mesh in the viewport or a row in the structure. Drag vertices, lattice points or
          the rotation handle to edit the keyform at the current parameter values.
        </p>
      )}
      {primary?.kind === 'mesh' && <MeshPanel mesh={primary.object} />}
      {primary?.kind === 'mesh' && <ClippingPanel model={model} mesh={primary.object} />}
      {primary?.kind === 'mesh' && <GluePanel model={model} mesh={primary.object} />}
      <Section title="Viewport">
        <label className="field field--inline">
          <input
            type="checkbox"
            checked={showWireframes}
            onChange={(e) => s.setShowWireframes(e.target.checked)}
          />
          <span>Show all wireframes</span>
        </label>
        <label
          className="field"
          title="Nearby points follow the selected ones, fading out over this distance"
        >
          <span>Soft selection: {softSelection > 0 ? `${softSelection} px` : 'off'}</span>
          <input
            type="range"
            min={0}
            max={300}
            step={5}
            value={softSelection}
            onChange={(e) => s.setSoftSelection(Number(e.target.value))}
          />
        </label>
        <p className="hint">
          Wheel zooms, right or middle drag (or Alt-drag) pans. Drag a box to select points; Shift
          adds. With two or more points selected, drag the box&apos;s corners or sides to scale
          (Shift: about the centre, Ctrl: corners stretch freely) and the knob above it to rotate.
        </p>
      </Section>
    </div>
  );
}

/** Props for {@link ObjectDetails}. */
interface ObjectDetailsProps {
  /** The model. */
  model: Model;
  /** The selected object. */
  object: RigObject;
  /** Current parameter values. */
  values: Record<Id, number>;
}

/**
 * Details and actions for one object.
 *
 * @param props - The object and model.
 * @returns The section.
 */
function ObjectDetails({ model, object, values }: ObjectDetailsProps) {
  const s = studioStore.getState();
  const pointCount = useStudio((st) => st.selectedPoints.length);
  const id = object.object.id;
  const grid = gridOf(object);
  const formIndex = activeFormIndex(grid, valueLookup(model, values));
  const form =
    formIndex === null ? undefined : (grid.forms[formIndex] as Record<string, unknown> | undefined);
  const parent = object.kind === 'part' ? null : object.object.parentDeformer;
  const parentOptions: [string, string][] = [
    ['', '(canvas)'],
    ...model.deformers
      .filter((d) => d.id !== id && !isInside(model, d.id, id))
      .map((d): [string, string] => [d.id, `${d.name} (${d.kind})`]),
  ];
  const restIndex = activeFormIndex(grid, valueLookup(model, {}));

  /**
   * Renames the object.
   *
   * @param name - New name.
   */
  const rename = (name: string): void => {
    s.edit('Rename', (m) => {
      switch (object.kind) {
        case 'mesh':
          return updateMesh(m, id, (x) => ({ ...x, name }));
        case 'part':
          return updatePart(m, id, (x) => ({ ...x, name }));
        default:
          return updateDeformer(m, id, (x) => ({ ...x, name }));
      }
    });
  };

  return (
    <Section
      title={
        object.kind === 'mesh'
          ? 'Art mesh'
          : object.kind === 'part'
            ? 'Part'
            : object.kind === 'warp'
              ? 'Warp deformer'
              : 'Rotation deformer'
      }
    >
      <div className="grid-fields">
        <TextField label="Name" value={object.object.name} onCommit={rename} />
        <label className="field">
          <span>Id</span>
          <code>{id}</code>
        </label>
        {object.kind !== 'part' && (
          <SelectField
            label="Parent"
            value={parent ?? ''}
            options={parentOptions}
            onChange={(p) => s.edit('Change parent', (m) => reparent(m, id, p || null))}
          />
        )}
      </div>

      <h3>Keyform</h3>
      {formIndex === null ? (
        <p className="warning">Between keys: move the parameters onto a key to edit the shape.</p>
      ) : (
        <p className="hint">
          Editing form {formIndex + 1} of {grid.forms.length}:{' '}
          {describeForm(model, object, formIndex)}
        </p>
      )}
      {grid.parameters.length > 0 && (
        <ul className="keylist">
          {grid.parameters.map((p, d) => (
            <li key={p}>
              <span>{model.parameters.find((x) => x.id === p)?.name ?? p}</span>
              {(grid.keys[d] ?? []).map((k) => (
                <button
                  key={k}
                  className={Math.abs((values[p] ?? 0) - k) < 1e-4 ? 'chip is-on' : 'chip'}
                  onClick={() => {
                    s.setActiveParameter(p);
                    s.setValue(p, k);
                  }}
                >
                  {formatNumber(k)}
                </button>
              ))}
            </li>
          ))}
        </ul>
      )}
      {form && formIndex !== null && (
        <div className="grid-fields">
          {typeof form.opacity === 'number' && (
            <NumberField
              label="Opacity"
              value={form.opacity}
              min={0}
              max={1}
              step={0.05}
              onCommit={(opacity) =>
                s.edit('Change opacity', (m) =>
                  updateGrid(m, id, (g) =>
                    setForm(g, formIndex, { ...g.forms[formIndex], opacity } as never),
                  ),
                )
              }
            />
          )}
          {typeof form.drawOrder === 'number' && (
            <NumberField
              label="Draw order"
              value={form.drawOrder}
              step={1}
              onCommit={(drawOrder) =>
                s.edit('Change draw order', (m) =>
                  updateGrid(m, id, (g) =>
                    setForm(g, formIndex, { ...g.forms[formIndex], drawOrder } as never),
                  ),
                )
              }
            />
          )}
          {object.kind === 'rotation' && (
            <>
              <NumberField
                label="Angle"
                value={form.angle as number}
                onCommit={(angle) =>
                  s.edit('Rotate', (m) => setRotationForm(m, id, formIndex, { angle }))
                }
              />
              <NumberField
                label="Scale"
                value={form.scale as number}
                step={0.05}
                onCommit={(scale) =>
                  s.edit('Scale', (m) => setRotationForm(m, id, formIndex, { scale }))
                }
              />
            </>
          )}
        </div>
      )}
      <div className="buttons">
        {formIndex !== null &&
          restIndex !== null &&
          restIndex !== formIndex &&
          object.kind !== 'part' && (
            <button
              onClick={() => s.edit('Reset keyform', (m) => copyForm(m, id, restIndex, formIndex))}
            >
              Reset to default pose shape
            </button>
          )}
        {pointCount > 0 && (
          <button onClick={() => s.setSelectedPoints([])}>Clear point selection</button>
        )}
      </div>
      {formIndex !== null && object.kind !== 'part' && grid.parameters.length > 0 && (
        <MirrorControls key={id} model={model} object={object} formIndex={formIndex} />
      )}

      {object.kind === 'warp' && (
        <>
          <h3>Lattice</h3>
          <div className="grid-fields">
            <NumberField
              label="Rows"
              value={object.object.rows}
              min={1}
              max={20}
              step={1}
              onCommit={(rows) =>
                s.edit('Resize lattice', (m) =>
                  resizeWarpLattice(m, id, rows, object.object.columns),
                )
              }
            />
            <NumberField
              label="Columns"
              value={object.object.columns}
              min={1}
              max={20}
              step={1}
              onCommit={(columns) =>
                s.edit('Resize lattice', (m) =>
                  resizeWarpLattice(m, id, object.object.rows, columns),
                )
              }
            />
          </div>
        </>
      )}
      {(object.kind === 'warp' || object.kind === 'rotation') && (
        <div className="buttons">
          <button
            className="danger"
            onClick={() => {
              if (s.edit('Delete deformer', (m) => deleteDeformer(m, id))) s.select([]);
            }}
          >
            Delete deformer
          </button>
        </div>
      )}
    </Section>
  );
}

/** Props for {@link MirrorControls}. */
interface MirrorControlsProps {
  /** The model. */
  model: Model;
  /** The selected object. */
  object: RigObject;
  /** The key being edited. */
  formIndex: number;
}

/**
 * Copies the current key onto the other side: another object (such as the
 * other eye) or this object at the mirrored parameter values.
 *
 * @param props - The object and key.
 * @returns The controls.
 */
function MirrorControls({ model, object, formIndex }: MirrorControlsProps) {
  const id = object.object.id;
  const [target, setTarget] = useState<Id>(() => findCounterpart(model, id) ?? id);
  /**
   * The kind of a mesh or deformer.
   *
   * @param otherId - Its id.
   * @returns Its kind.
   */
  const kindOf = (otherId: Id) => findObject(model, otherId)?.kind;
  const options: [string, string][] = [
    [id, 'Itself, at the mirrored values'],
    ...[...model.meshes, ...model.deformers]
      .filter((o) => o.id !== id && kindOf(o.id) === object.kind)
      .map((o): [string, string] => [o.id, o.name]),
  ];

  /** Writes the mirrored key. */
  const mirror = () => {
    const s = studioStore.getState();
    let written = '';
    const ok = s.edit('Mirror key', (m) => {
      const result = mirrorKey(m, id, formIndex, target);
      written = [...result.values]
        .map(([p, v]) => `${m.parameters.find((x) => x.id === p)?.name ?? p} = ${formatNumber(v)}`)
        .join(', ');
      return result.model;
    });
    if (ok) {
      const name =
        target === id ? object.object.name : (findObject(model, target)?.object.name ?? target);
      s.setStatus(`Mirrored onto ${name} at ${written}.`);
    }
  };

  return (
    <div className="mirror">
      <SelectField
        label="Mirror this key onto"
        value={target}
        options={options}
        onChange={setTarget}
      />
      <button onClick={mirror} title="Copy this key's shape, flipped left to right">
        Mirror key
      </button>
    </div>
  );
}

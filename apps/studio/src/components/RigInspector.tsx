/**
 * Points and keys: details of the selected object, its keyforms, its parent
 * deformer, and buttons that create deformers.
 *
 * @module
 */
import type { Id, Model } from '@vis-anima/core';
import { useState, type CSSProperties } from 'react';
import {
  createRotationDeformer,
  createWarpDeformer,
  deleteDeformer,
  isInside,
  reparent,
  resizeWarpLattice,
} from '../editing/deformers.js';
import { gluesOf } from '../editing/glue.js';
import { activeFormIndex, formParameterValues, nearestKeys, setForm } from '../editing/grid.js';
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
import { Fold, formatNumber, NumberField, SelectField, TextField } from './fields.js';
import { ClippingPanel } from './ClippingPanel.js';
import { GluePanel } from './GluePanel.js';
import { MeshPanel } from './MeshPanel.js';
import { KIND_NAMES, KindIcon } from './Outliner.js';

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
  if (!values.size) return '';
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
  const meshMode = useStudio((st) => st.meshMode);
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
      {objects.length > 1 && primary && (
        <SelectField
          label={`Working on, of ${objects.length} selected`}
          value={primary.object.id}
          options={objects.map((o): [string, string] => [o.object.id, o.object.name])}
          onChange={(id) => s.select([id, ...selection.filter((x) => x !== id)])}
        />
      )}
      {primary ? (
        <ObjectDetails key={primary.object.id} model={model} object={primary} values={values} />
      ) : (
        <p className="hint">
          Click the character, or a row in Structure, to work on one piece of it. Drag its points to
          shape it at the slider values it is posed with.
        </p>
      )}
      {primary?.kind === 'mesh' && (
        <>
          <Fold title="Mesh points" note={String(primary.object.uvs.length / 2)} forced={meshMode}>
            <MeshPanel mesh={primary.object} />
          </Fold>
          <Fold
            title="Clipping"
            note={primary.object.masks.length ? `by ${primary.object.masks.length}` : 'none'}
          >
            <ClippingPanel model={model} mesh={primary.object} />
          </Fold>
          <Fold
            title="Glue"
            note={
              gluesOf(model, primary.object.id).length
                ? `to ${gluesOf(model, primary.object.id).length}`
                : 'none'
            }
          >
            <GluePanel model={model} mesh={primary.object} />
          </Fold>
        </>
      )}
      {movable.length > 0 && (
        <Fold title="Wrap in a deformer">
          <p className="hint">
            A warp bends {movable.length === 1 ? 'it' : `all ${movable.length} selected`} with a
            grid of points; a rotation turns {movable.length === 1 ? 'it' : 'them'} about one.
            Shift-click to select more.
          </p>
          <div className="grid-fields">
            <NumberField
              label="Grid rows"
              value={lattice.rows}
              min={1}
              max={20}
              step={1}
              onCommit={(rows) => setLattice({ ...lattice, rows })}
            />
            <NumberField
              label="Grid columns"
              value={lattice.columns}
              min={1}
              max={20}
              step={1}
              onCommit={(columns) => setLattice({ ...lattice, columns })}
            />
          </div>
          <div className="buttons">
            <button onClick={() => create('warp')}>+ Warp</button>
            <button onClick={() => create('rotation')}>+ Rotation</button>
          </div>
        </Fold>
      )}
      <Fold title="Moving points" note={softSelection > 0 ? `soft, ${softSelection} px` : ''}>
        <label
          className="field"
          title="Nearby points follow the selected ones, fading out over this distance"
        >
          <span>Neighbours follow: {softSelection > 0 ? `within ${softSelection} px` : 'off'}</span>
          <input
            type="range"
            min={0}
            max={300}
            step={5}
            value={softSelection}
            style={{ '--fill': `${softSelection / 3}%` } as CSSProperties}
            onChange={(e) => s.setSoftSelection(Number(e.target.value))}
          />
        </label>
        <label className="field field--inline">
          <input
            type="checkbox"
            checked={showWireframes}
            onChange={(e) => s.setShowWireframes(e.target.checked)}
          />
          <span>Show every mesh&apos;s lines</span>
        </label>
        <ul className="hint tips">
          <li>Drag a box to select points; Shift adds to them.</li>
          <li>
            Drag the selection&apos;s corners or sides to scale it: Shift keeps the centre, Ctrl
            frees the corners. The knob above it turns it.
          </li>
          <li>F zooms to the selection, Home shows the whole character.</li>
          <li>The wheel zooms. Right, middle or Alt-drag pans.</li>
        </ul>
      </Fold>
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
  const lookup = valueLookup(model, values);
  const formIndex = activeFormIndex(grid, lookup);
  const form =
    formIndex === null ? undefined : (grid.forms[formIndex] as Record<string, unknown> | undefined);
  const parent = object.kind === 'part' ? null : object.object.parentDeformer;
  const parentOptions: [string, string][] = [
    ['', 'Nothing'],
    ...model.deformers
      .filter((d) => d.id !== id && !isInside(model, d.id, id))
      .map((d): [string, string] => [d.id, d.name]),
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
    <section className="section object">
      <h2 className="object__kind" title={`Id: ${id}`}>
        <KindIcon kind={object.kind} />
        {KIND_NAMES[object.kind]}
      </h2>
      <div className="grid-fields">
        <TextField label="Name" value={object.object.name} onCommit={rename} />
        {object.kind !== 'part' && (
          <SelectField
            label="Moves with"
            value={parent ?? ''}
            options={parentOptions}
            onChange={(p) => s.edit('Change parent', (m) => reparent(m, id, p || null))}
          />
        )}
      </div>

      <h3>Key</h3>
      {formIndex === null ? (
        <div className="between">
          <p>Between keys, where its shape is a blend. Go to a key to change it.</p>
          <button onClick={() => s.setValues(nearestKeys(grid, lookup))}>Nearest key</button>
        </div>
      ) : grid.parameters.length ? (
        <p className="hint">
          Shaping it at {describeForm(model, object, formIndex)} (key {formIndex + 1} of{' '}
          {grid.forms.length}).
        </p>
      ) : (
        <p className="hint">
          No keys, so it has one shape. To make a slider change it, click the slider&apos;s name
          above and add keys.
        </p>
      )}
      {grid.parameters.length > 0 && (
        <ul className="keylist">
          {grid.parameters.map((p, d) => (
            <li key={p}>
              <span>{model.parameters.find((x) => x.id === p)?.name ?? p}</span>
              <span className="keylist__keys">
                {(grid.keys[d] ?? []).map((k) => (
                  <button
                    key={k}
                    className="chip"
                    aria-pressed={Math.abs(lookup(p) - k) < 1e-4}
                    onClick={() => {
                      s.setActiveParameter(p);
                      s.setValue(p, k);
                    }}
                  >
                    {formatNumber(k)}
                  </button>
                ))}
              </span>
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
              Same shape as at rest
            </button>
          )}
        {pointCount > 0 && (
          <button onClick={() => s.setSelectedPoints([])}>
            Let go of {pointCount === 1 ? 'the point' : `${pointCount} points`}
          </button>
        )}
      </div>
      {formIndex !== null && object.kind !== 'part' && grid.parameters.length > 0 && (
        <MirrorControls key={id} model={model} object={object} formIndex={formIndex} />
      )}

      {object.kind === 'warp' && (
        <>
          <h3>Grid</h3>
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
    </section>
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

/**
 * Parameter sliders, key buttons for the selected object, and the
 * parameter range editor.
 *
 * @module
 */
import type { Id, Model, ParameterDef } from '@vis-anima/core';
import { useState, type CSSProperties } from 'react';
import { keyIndexOf } from '../editing/grid.js';
import { addObjectKey, findObject, objectKeys, removeObjectKey } from '../editing/objects.js';
import {
  addParameter,
  deleteParameter,
  groupLabel,
  groupParameters,
  keysOutsideRange,
  parameterKeys,
  renameParameter,
  updateParameter,
} from '../editing/parameters.js';
import { sliderLabel } from '../editing/labels.js';
import { parametersMoving } from '../editing/parts.js';
import { currentModel, editsPoints, studioStore, useStudio } from '../store.js';
import { formatNumber, NumberField, TextField } from './fields.js';

/** Props for {@link ParametersPanel}. */
export interface ParametersPanelProps {
  /** Show only the parameters that move these objects. All of them when empty or omitted. */
  ids?: readonly Id[];
}

/**
 * The parameters panel.
 *
 * @param props - What to show the parameters of.
 * @returns The panel.
 */
export function ParametersPanel({ ids = [] }: ParametersPanelProps) {
  const model = useStudio(currentModel);
  const values = useStudio((s) => s.values);
  const active = useStudio((s) => s.activeParameter);
  const primary = useStudio((s) => s.selection[0] ?? null);
  const detail = useStudio(editsPoints);
  if (!model) return null;
  const s = studioStore.getState();

  /**
   * Sliders for some parameters, under their group headings.
   *
   * @param list - The parameters.
   * @returns The sliders.
   */
  const grouped = (list: ParameterDef[]) =>
    groupParameters(list).map(([group, members]) =>
      group === null ? (
        rows(members)
      ) : (
        <details key={group} className="params__group" open>
          <summary>{groupLabel(group)}</summary>
          {rows(members)}
        </details>
      ),
    );
  /**
   * Sliders for some parameters.
   *
   * @param list - The parameters.
   * @param ends - Whether to say what each end does.
   * @returns One row each.
   */
  const rows = (list: ParameterDef[], ends = false) =>
    list.map((p) => (
      <ParameterRow
        key={p.id}
        model={model}
        def={p}
        value={values[p.id] ?? p.default}
        active={detail && p.id === active}
        detail={detail}
        ends={ends}
        primary={primary}
      />
    ));

  const moving = ids.length ? parametersMoving(model, ids) : null;
  const own = model.parameters.filter((p) => moving?.own.includes(p.id));
  const shared = model.parameters.filter((p) => moving?.shared.includes(p.id));
  let sliders;
  if (!moving) sliders = grouped(model.parameters);
  else if (!own.length) sliders = grouped(shared);
  else
    sliders = (
      <>
        {rows(own, true)}
        {shared.length > 0 && (
          <details className="params__group">
            <summary>Moves with the rest of the body</summary>
            {rows(shared)}
          </details>
        )}
      </>
    );

  return (
    <div className="params">
      {!model.parameters.length && (
        <p className="hint">Nothing moves yet. Auto-rig builds the first sliders for you.</p>
      )}
      {moving && model.parameters.length > 0 && !own.length && !shared.length && (
        <p className="hint">No slider moves this yet.</p>
      )}
      {sliders}
      <div className="params__tools">
        {model.parameters.length > 0 && (
          <button onClick={() => s.resetValues()} title="Put every parameter back to its default">
            Reset pose
          </button>
        )}
        {detail && (
          <button
            onClick={() => {
              let n = model.parameters.length + 1;
              while (model.parameters.some((p) => p.id === `Param${n}`)) n++;
              const id = `Param${n}`;
              if (
                s.edit('Add parameter', (m) =>
                  addParameter(m, { id, name: id, min: -1, max: 1, default: 0 }),
                )
              ) {
                // Nothing is bound to it yet, so it is only in the list of all parameters.
                s.select([]);
                s.setActiveParameter(id);
              }
            }}
          >
            + Parameter
          </button>
        )}
      </div>
    </div>
  );
}

/** Props for {@link ParameterRow}. */
interface ParameterRowProps {
  /** The model. */
  model: Model;
  /** The parameter. */
  def: ParameterDef;
  /** Its current value. */
  value: number;
  /** Whether it is the active parameter, shown with its keys and settings. */
  active: boolean;
  /** Whether to mark where the keys are. */
  detail: boolean;
  /** Whether to say what each end does. */
  ends: boolean;
  /** The selected object being edited, if any. */
  primary: Id | null;
}

/**
 * One parameter: slider and key ticks, plus key buttons and range fields when active.
 *
 * @param props - The parameter and its state.
 * @returns The row.
 */
function ParameterRow({ model, def, value, active, detail, ends, primary }: ParameterRowProps) {
  const [editing, setEditing] = useState(false);
  const s = studioStore.getState();
  const object = primary ? findObject(model, primary) : undefined;
  const own = object ? objectKeys(object, def.id) : [];
  const all = parameterKeys(model, def.id);
  const span = def.max - def.min || 1;
  // Points and keys shows the model's own names, which other tools know it by.
  const label = detail ? { name: def.name } : sliderLabel(def);
  const onKey = keyIndexOf(own, value) >= 0;
  const outside = keysOutsideRange(model, def.id);

  /**
   * Adds keys to the selected object.
   *
   * @param keys - Key values.
   */
  const addKeys = (keys: number[]) => {
    if (!object) return;
    s.edit(keys.length > 1 ? 'Add keys' : 'Add key', (m) =>
      keys.reduce((acc, k) => addObjectKey(acc, object.object.id, def.id, k), m),
    );
  };

  return (
    <div className={`param${active ? ' is-active' : ''}`}>
      <div className="param__line" onClick={() => s.setActiveParameter(def.id)}>
        <span className="param__name" title={def.id}>
          {label.name}
        </span>
        <div className="param__slider">
          <input
            type="range"
            aria-label={label.name}
            min={def.min}
            max={def.max}
            step={span / 600}
            value={value}
            style={{ '--fill': `${((value - def.min) / span) * 100}%` } as CSSProperties}
            onChange={(e) => s.setValue(def.id, snap(Number(e.target.value), all, span))}
            onDoubleClick={() => s.setValue(def.id, def.default)}
          />
          {ends && label.ends && (
            <div className="param__ends">
              <span>{label.ends[0]}</span>
              <span>{label.ends[1]}</span>
            </div>
          )}
          {detail && (
            <div className="param__ticks">
              {all.map((k) => (
                <button
                  key={k}
                  className={`tick${keyIndexOf(own, k) >= 0 ? ' tick--own' : ''}${Math.abs(k - value) < 1e-4 ? ' tick--on' : ''}`}
                  style={{ left: `${((k - def.min) / span) * 100}%` }}
                  title={`Key ${formatNumber(k)}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    s.setActiveParameter(def.id);
                    s.setValue(def.id, k);
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <output>{detail ? formatNumber(value) : Number(value.toFixed(1))}</output>
      </div>
      {active && (
        <div className="param__detail">
          {object && object.kind !== 'part' ? (
            <div className="param__keys">
              <span className="hint">
                Keys of <b>{object.object.name}</b>:{' '}
                {own.length ? own.map(formatNumber).join(', ') : 'none'}
              </span>
              <div className="buttons">
                <button disabled={onKey} onClick={() => addKeys([value])}>
                  + Key at {formatNumber(value)}
                </button>
                <button
                  disabled={[def.min, def.default, def.max].every((k) => keyIndexOf(own, k) >= 0)}
                  onClick={() => addKeys([...new Set([def.min, def.default, def.max])])}
                  title="Add keys at the minimum, default and maximum"
                >
                  + Min/default/max
                </button>
                <button
                  disabled={!onKey}
                  onClick={() =>
                    s.edit('Remove key', (m) => removeObjectKey(m, object.object.id, def.id, value))
                  }
                >
                  − Remove key
                </button>
              </div>
            </div>
          ) : (
            <span className="hint">Select a mesh or deformer to add keys.</span>
          )}
          <div className="buttons">
            <button onClick={() => setEditing(!editing)}>
              {editing ? 'Done' : 'Edit parameter…'}
            </button>
          </div>
          {editing && (
            <div className="grid-fields">
              <TextField
                label="Id"
                value={def.id}
                onCommit={(id) => {
                  if (s.edit('Rename parameter', (m) => renameParameter(m, def.id, id)))
                    s.setActiveParameter(id);
                }}
              />
              <TextField
                label="Name"
                value={def.name}
                onCommit={(name) =>
                  s.edit('Rename parameter', (m) => updateParameter(m, def.id, { name }))
                }
              />
              <NumberField
                label="Min"
                value={def.min}
                onCommit={(min) =>
                  s.edit('Change range', (m) => updateParameter(m, def.id, { min }))
                }
              />
              <NumberField
                label="Default"
                value={def.default}
                onCommit={(d) =>
                  s.edit('Change default', (m) => updateParameter(m, def.id, { default: d }))
                }
              />
              <NumberField
                label="Max"
                value={def.max}
                onCommit={(max) =>
                  s.edit('Change range', (m) => updateParameter(m, def.id, { max }))
                }
              />
              <label className="field">
                <span>Repeat</span>
                <input
                  type="checkbox"
                  checked={def.repeat ?? false}
                  onChange={(e) =>
                    s.edit('Change repeat', (m) =>
                      updateParameter(m, def.id, { repeat: e.target.checked }),
                    )
                  }
                />
              </label>
              {outside.length > 0 && (
                <p className="warning">
                  Keys outside the range: {outside.map(formatNumber).join(', ')}
                </p>
              )}
              <button
                className="danger"
                onClick={() => {
                  if (
                    confirm(
                      `Delete parameter ${def.name}? Objects keep their shape at the default.`,
                    )
                  )
                    s.edit('Delete parameter', (m) => deleteParameter(m, def.id));
                }}
              >
                Delete parameter
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Snaps a slider value onto a nearby key.
 *
 * @param value - Slider value.
 * @param keys - Key values.
 * @param span - Parameter range.
 * @returns The key when within 1.5% of the range, otherwise the value.
 */
export function snap(value: number, keys: readonly number[], span: number): number {
  for (const k of keys) if (Math.abs(k - value) <= span * 0.015) return k;
  return value;
}

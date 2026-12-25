/**
 * Parameter sliders, key buttons for the selected object, and the
 * parameter range editor.
 *
 * @module
 */
import type { Id, Model, ParameterDef } from '@vis-anima/core';
import { useState } from 'react';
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
import { currentModel, studioStore, useStudio } from '../store.js';
import { formatNumber, NumberField, TextField } from './fields.js';

/**
 * The parameters panel.
 *
 * @returns The panel.
 */
export function ParametersPanel() {
  const model = useStudio(currentModel);
  const values = useStudio((s) => s.values);
  const active = useStudio((s) => s.activeParameter);
  const primary = useStudio((s) => s.selection[0] ?? null);
  if (!model) return null;
  const s = studioStore.getState();

  return (
    <div className="params">
      <div className="params__tools">
        <button onClick={() => s.resetValues()} title="Put every parameter back to its default">
          Reset pose
        </button>
        <button
          onClick={() => {
            let n = model.parameters.length + 1;
            while (model.parameters.some((p) => p.id === `Param${n}`)) n++;
            const id = `Param${n}`;
            if (
              s.edit('Add parameter', (m) =>
                addParameter(m, { id, name: id, min: -1, max: 1, default: 0 }),
              )
            )
              s.setActiveParameter(id);
          }}
        >
          + Parameter
        </button>
      </div>
      {groupParameters(model.parameters).map(([group, list]) => {
        const rows = list.map((p) => (
          <ParameterRow
            key={p.id}
            model={model}
            def={p}
            value={values[p.id] ?? p.default}
            active={p.id === active}
            primary={primary}
          />
        ));
        return group === null ? (
          rows
        ) : (
          <details key={group} className="params__group" open>
            <summary>{groupLabel(group)}</summary>
            {rows}
          </details>
        );
      })}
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
  /** Whether it is the active parameter. */
  active: boolean;
  /** The selected object being edited, if any. */
  primary: Id | null;
}

/**
 * One parameter: slider and key ticks, plus key buttons and range fields when active.
 *
 * @param props - The parameter and its state.
 * @returns The row.
 */
function ParameterRow({ model, def, value, active, primary }: ParameterRowProps) {
  const [editing, setEditing] = useState(false);
  const s = studioStore.getState();
  const object = primary ? findObject(model, primary) : undefined;
  const own = object ? objectKeys(object, def.id) : [];
  const all = parameterKeys(model, def.id);
  const span = def.max - def.min || 1;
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
          {def.name}
        </span>
        <div className="param__slider">
          <input
            type="range"
            aria-label={def.name}
            min={def.min}
            max={def.max}
            step={span / 600}
            value={value}
            onChange={(e) => s.setValue(def.id, snap(Number(e.target.value), all, span))}
            onDoubleClick={() => s.setValue(def.id, def.default)}
          />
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
        </div>
        <output>{formatNumber(value)}</output>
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

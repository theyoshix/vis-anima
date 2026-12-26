/**
 * The Expressions tab: named sets of parameter changes with a blend mode each.
 *
 * @module
 */
import { blendExpressionValue, type ExpressionBlend, type Model } from '@vis-anima/core';
import { useState } from 'react';
import { nameOf, sliderLabel } from '../editing/labels.js';
import {
  createExpression,
  neutralExpressionValue,
  removeExpressionParameter,
  setExpressionParameter,
  uniqueName,
  updateExpression,
} from '../editing/behaviour-edit.js';
import { currentModel, studioStore, useStudio } from '../store.js';
import { NumberField, Section, SelectField, TextField } from './fields.js';

/** Blend choices. */
const BLENDS: readonly (readonly [ExpressionBlend, string])[] = [
  ['add', 'Add'],
  ['multiply', 'Multiply'],
  ['overwrite', 'Overwrite'],
];

/**
 * The Expressions tab.
 *
 * @returns The panel.
 */
export function ExpressionsEditor() {
  const model = useStudio(currentModel);
  const [selected, setSelected] = useState(0);
  if (!model) return null;
  const s = studioStore.getState();
  const list = model.expressions ?? [];
  const index = Math.min(selected, list.length - 1);
  const expression = list[index];

  return (
    <div className="inspector">
      <Section
        title="Expressions"
        actions={
          <button
            onClick={() => {
              const name = uniqueName(
                list.map((e) => e.name),
                'expression',
              );
              if (
                s.edit('Add expression', (m) => ({
                  ...m,
                  expressions: [...list, createExpression(name)],
                }))
              )
                setSelected(list.length);
            }}
          >
            + Add
          </button>
        }
      >
        {list.length === 0 && <p className="hint">No expressions yet.</p>}
        <ul className="pick-list">
          {list.map((e, i) => (
            <li key={i} className={i === index ? 'is-active' : ''} onClick={() => setSelected(i)}>
              {e.name}
              <span className="hint"> · {e.parameters.length} parameter(s)</span>
            </li>
          ))}
        </ul>
      </Section>
      {expression && (
        <Section
          title={expression.name}
          actions={
            <button
              className="danger"
              onClick={() => s.edit('Delete expression', (m) => updateExpression(m, index, null))}
            >
              Delete
            </button>
          }
        >
          <div className="grid-fields">
            <TextField
              label="Name"
              value={expression.name}
              onCommit={(name) =>
                s.edit('Rename expression', (m) =>
                  updateExpression(m, index, { ...expression, name }),
                )
              }
            />
            <NumberField
              label="Fade in (s)"
              value={expression.fadeIn}
              min={0}
              onCommit={(fadeIn) =>
                s.edit('Change fade', (m) => updateExpression(m, index, { ...expression, fadeIn }))
              }
            />
            <NumberField
              label="Fade out (s)"
              value={expression.fadeOut}
              min={0}
              onCommit={(fadeOut) =>
                s.edit('Change fade', (m) => updateExpression(m, index, { ...expression, fadeOut }))
              }
            />
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Parameter</th>
                <th>Value</th>
                <th>Blend</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {expression.parameters.map((p) => (
                <tr key={p.id}>
                  <td title={p.id}>{nameOf(model, p.id)}</td>
                  <td>
                    <NumberField
                      value={p.value}
                      onCommit={(value) =>
                        s.edit('Change expression', (m) =>
                          updateExpression(
                            m,
                            index,
                            setExpressionParameter(expression, p.id, value, p.blend),
                          ),
                        )
                      }
                    />
                  </td>
                  <td>
                    <SelectField
                      value={p.blend}
                      options={BLENDS}
                      onChange={(blend) =>
                        s.edit('Change expression', (m) =>
                          updateExpression(
                            m,
                            index,
                            setExpressionParameter(expression, p.id, p.value, blend),
                          ),
                        )
                      }
                    />
                  </td>
                  <td>
                    <button
                      title="Remove"
                      onClick={() =>
                        s.edit('Change expression', (m) =>
                          updateExpression(m, index, removeExpressionParameter(expression, p.id)),
                        )
                      }
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <AddParameter model={model} index={index} />
          <div className="buttons">
            <button
              title="Show this expression at full strength in the viewport"
              onClick={() => {
                const values = s.values;
                const out: Record<string, number> = {};
                for (const p of expression.parameters) {
                  const def = model.parameters.find((d) => d.id === p.id);
                  const base = values[p.id] ?? def?.default ?? 0;
                  out[p.id] = blendExpressionValue(base, p.value, p.blend, 1);
                }
                s.setValues(out);
              }}
            >
              Apply to pose
            </button>
            <button
              title="Set every entry's value from the current pose (blend Overwrite)"
              onClick={() =>
                s.edit('Capture pose', (m) =>
                  updateExpression(m, index, {
                    ...expression,
                    parameters: expression.parameters.map((p) => ({
                      ...p,
                      value: s.values[p.id] ?? p.value,
                      blend: 'overwrite',
                    })),
                  }),
                )
              }
            >
              Capture pose
            </button>
          </div>
        </Section>
      )}
    </div>
  );
}

/** Props for {@link AddParameter}. */
interface AddParameterProps {
  /** The model. */
  model: Model;
  /** Expression index. */
  index: number;
}

/**
 * Adds a parameter entry to an expression.
 *
 * @param props - Model and expression index.
 * @returns The control.
 */
function AddParameter({ model, index }: AddParameterProps) {
  const expression = model.expressions?.[index];
  if (!expression) return null;
  const free = model.parameters.filter((p) => !expression.parameters.some((e) => e.id === p.id));
  if (!free.length) return null;
  const s = studioStore.getState();
  return (
    <SelectField
      label="Add"
      value=""
      options={[
        ['', 'Choose a parameter…'],
        ...free.map((p): [string, string] => [p.id, sliderLabel(p).name]),
      ]}
      onChange={(id) => {
        const def = model.parameters.find((p) => p.id === id);
        if (!def) return;
        s.edit('Change expression', (m) =>
          updateExpression(
            m,
            index,
            setExpressionParameter(
              expression,
              id,
              neutralExpressionValue('add', def.default),
              'add',
            ),
          ),
        );
      }}
    />
  );
}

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
import { Entry, Fold, NumberField, PickList, Section, SelectField, TextField } from './fields.js';

/** Blend choices. */
const BLENDS: readonly (readonly [ExpressionBlend, string])[] = [
  ['add', 'Add to the pose'],
  ['multiply', 'Multiply the pose'],
  ['overwrite', 'Set exactly'],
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
        <PickList
          label="Expressions"
          items={list.map((e, i) => ({
            key: i,
            name: e.name,
            note: `${e.parameters.length} ${e.parameters.length === 1 ? 'slider' : 'sliders'}`,
          }))}
          selected={index}
          onSelect={setSelected}
        />
      </Section>
      {expression && (
        <>
          <Section title="What it changes">
            {expression.parameters.length === 0 && (
              <p className="hint">Nothing yet. Add the sliders that make this face.</p>
            )}
            <ul className="entries">
              {expression.parameters.map((p) => (
                <Entry
                  key={p.id}
                  head={<span title={p.id}>{nameOf(model, p.id)}</span>}
                  removeLabel={`Stop changing ${nameOf(model, p.id)}`}
                  onRemove={() =>
                    s.edit('Change expression', (m) =>
                      updateExpression(m, index, removeExpressionParameter(expression, p.id)),
                    )
                  }
                >
                  <SelectField
                    label="How"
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
                  <NumberField
                    label="Value"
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
                </Entry>
              ))}
            </ul>
            <AddParameter model={model} index={index} />
            <div className="buttons">
              <button
                title="Move the sliders to this expression at full strength"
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
                Show on the character
              </button>
              <button
                title="Take every value above from the sliders as they are now"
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
                Take from the pose
              </button>
            </div>
          </Section>
          <Fold title="Expression settings" note={expression.name}>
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
                  s.edit('Change fade', (m) =>
                    updateExpression(m, index, { ...expression, fadeIn }),
                  )
                }
              />
              <NumberField
                label="Fade out (s)"
                value={expression.fadeOut}
                min={0}
                onCommit={(fadeOut) =>
                  s.edit('Change fade', (m) =>
                    updateExpression(m, index, { ...expression, fadeOut }),
                  )
                }
              />
            </div>
            <div className="buttons">
              <button
                className="danger"
                onClick={() => s.edit('Delete expression', (m) => updateExpression(m, index, null))}
              >
                Delete expression
              </button>
            </div>
          </Fold>
        </>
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
      label="Also change"
      value=""
      options={[
        ['', 'Choose a slider…'],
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

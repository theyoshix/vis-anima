/**
 * The Physics tab: pendulum chains with their inputs, outputs and particles.
 *
 * @module
 */
import type { Model, PhysicsComponent, PhysicsRange, PhysicsSetting } from '@vis-anima/core';
import { useState } from 'react';
import { sliderLabel } from '../editing/labels.js';
import {
  addPhysicsSetting,
  appendParticle,
  createPhysicsInput,
  createPhysicsOutput,
  createPhysicsSetting,
  emptyPhysics,
  removeParticle,
  uniqueName,
  updatePhysicsRig,
  updatePhysicsSetting,
} from '../editing/behaviour-edit.js';
import { removeAt, replaceAt } from '../editing/list.js';
import { currentModel, studioStore, useStudio } from '../store.js';
import { NumberField, Section, SelectField, TextField } from './fields.js';

/** Component choices. */
const COMPONENTS: readonly (readonly [PhysicsComponent, string])[] = [
  ['x', 'X'],
  ['y', 'Y'],
  ['angle', 'Angle'],
];

/**
 * The Physics tab.
 *
 * @returns The panel.
 */
export function PhysicsEditor() {
  const model = useStudio(currentModel);
  const [selected, setSelected] = useState(0);
  if (!model) return null;
  const s = studioStore.getState();
  const rig = model.physics ?? emptyPhysics();
  const index = Math.min(selected, rig.settings.length - 1);
  const setting = rig.settings[index];

  return (
    <div className="inspector">
      <Section title="World">
        <div className="grid-fields">
          <NumberField
            label="Gravity x"
            value={rig.gravity[0]}
            onCommit={(v) =>
              s.edit('Change gravity', (m) => updatePhysicsRig(m, { gravity: [v, rig.gravity[1]] }))
            }
          />
          <NumberField
            label="Gravity y"
            value={rig.gravity[1]}
            onCommit={(v) =>
              s.edit('Change gravity', (m) => updatePhysicsRig(m, { gravity: [rig.gravity[0], v] }))
            }
          />
          <NumberField
            label="Wind x"
            value={rig.wind[0]}
            onCommit={(v) =>
              s.edit('Change wind', (m) => updatePhysicsRig(m, { wind: [v, rig.wind[1]] }))
            }
          />
          <NumberField
            label="Wind y"
            value={rig.wind[1]}
            onCommit={(v) =>
              s.edit('Change wind', (m) => updatePhysicsRig(m, { wind: [rig.wind[0], v] }))
            }
          />
          <NumberField
            label="Steps/s"
            value={rig.fps ?? 0}
            min={0}
            title="0 follows the frame rate"
            onCommit={(v) =>
              s.edit('Change rate', (m) => {
                const physics = { ...(m.physics ?? emptyPhysics()) };
                if (v > 0) physics.fps = v;
                else delete physics.fps;
                return { ...m, physics };
              })
            }
          />
        </div>
      </Section>
      <Section
        title="Chains"
        actions={
          <button
            onClick={() => {
              const name = uniqueName(
                rig.settings.map((x) => x.name),
                'Chain',
              );
              const id = uniqueName(
                rig.settings.map((x) => x.id),
                `PhysicsSetting${rig.settings.length + 1}`,
              );
              const input =
                model.parameters.find((p) => p.id === 'ParamAngleX')?.id ?? model.parameters[0]?.id;
              if (
                s.edit('Add chain', (m) =>
                  addPhysicsSetting(m, createPhysicsSetting(id, name, input)),
                )
              )
                setSelected(rig.settings.length);
            }}
          >
            + Add
          </button>
        }
      >
        {rig.settings.length === 0 && <p className="hint">No physics chains yet.</p>}
        <ul className="pick-list">
          {rig.settings.map((x, i) => (
            <li
              key={x.id}
              className={i === index ? 'is-active' : ''}
              onClick={() => setSelected(i)}
            >
              {x.name}
              <span className="hint">
                {' '}
                · {x.inputs.length} in · {x.outputs.length} out · {x.particles.length} particles
              </span>
            </li>
          ))}
        </ul>
      </Section>
      {setting && <SettingEditor model={model} setting={setting} index={index} />}
    </div>
  );
}

/** Props for {@link SettingEditor}. */
interface SettingEditorProps {
  /** The model. */
  model: Model;
  /** The chain. */
  setting: PhysicsSetting;
  /** Its index. */
  index: number;
}

/**
 * Editor for one chain.
 *
 * @param props - The chain.
 * @returns The section.
 */
function SettingEditor({ model, setting, index }: SettingEditorProps) {
  const s = studioStore.getState();
  /**
   * Applies a change to the chain as one undo step.
   *
   * @param label - Undo label.
   * @param next - The new chain.
   */
  const commit = (label: string, next: PhysicsSetting): void => {
    s.edit(label, (m) => updatePhysicsSetting(m, index, next));
  };
  const params: [string, string][] = model.parameters.map((p) => [p.id, sliderLabel(p).name]);
  const particleOptions: [string, string][] = setting.particles.map((_, i) => [String(i), `#${i}`]);

  /**
   * Fields for a value range.
   *
   * @param label - Range name.
   * @param range - The range.
   * @param key - Which range of the chain.
   * @returns The fields.
   */
  const rangeFields = (label: string, range: PhysicsRange, key: 'positionRange' | 'angleRange') => (
    <div className="grid-fields grid-fields--3">
      {(['minimum', 'default', 'maximum'] as const).map((f) => (
        <NumberField
          key={f}
          label={`${label} ${f.slice(0, 3)}`}
          value={range[f]}
          onCommit={(v) => commit('Change range', { ...setting, [key]: { ...range, [f]: v } })}
        />
      ))}
    </div>
  );

  return (
    <Section
      title={setting.name}
      actions={
        <button
          className="danger"
          onClick={() => s.edit('Delete chain', (m) => updatePhysicsSetting(m, index, null))}
        >
          Delete
        </button>
      }
    >
      <div className="grid-fields">
        <TextField
          label="Name"
          value={setting.name}
          onCommit={(name) => commit('Rename chain', { ...setting, name })}
        />
      </div>

      <h3>Inputs</h3>
      <table className="table">
        <thead>
          <tr>
            <th>Parameter</th>
            <th>Use</th>
            <th>Weight</th>
            <th title="Reflect">Rev</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {setting.inputs.map((input, i) => (
            <tr key={i}>
              <td>
                <SelectField
                  value={input.parameter}
                  options={params}
                  onChange={(parameter) =>
                    commit('Change input', {
                      ...setting,
                      inputs: replaceAt(setting.inputs, i, { ...input, parameter }),
                    })
                  }
                />
              </td>
              <td>
                <SelectField
                  value={input.type}
                  options={COMPONENTS}
                  onChange={(type) =>
                    commit('Change input', {
                      ...setting,
                      inputs: replaceAt(setting.inputs, i, { ...input, type }),
                    })
                  }
                />
              </td>
              <td>
                <NumberField
                  value={input.weight}
                  min={0}
                  max={100}
                  onCommit={(weight) =>
                    commit('Change input', {
                      ...setting,
                      inputs: replaceAt(setting.inputs, i, { ...input, weight }),
                    })
                  }
                />
              </td>
              <td>
                <input
                  type="checkbox"
                  checked={input.reflect}
                  onChange={(e) =>
                    commit('Change input', {
                      ...setting,
                      inputs: replaceAt(setting.inputs, i, { ...input, reflect: e.target.checked }),
                    })
                  }
                />
              </td>
              <td>
                <button
                  title="Remove"
                  onClick={() =>
                    commit('Remove input', { ...setting, inputs: removeAt(setting.inputs, i) })
                  }
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="buttons">
        <button
          disabled={!params.length}
          onClick={() =>
            commit('Add input', {
              ...setting,
              inputs: [...setting.inputs, createPhysicsInput(params[0]?.[0] ?? '')],
            })
          }
        >
          + Input
        </button>
      </div>

      <h3>Outputs</h3>
      <table className="table">
        <thead>
          <tr>
            <th>Parameter</th>
            <th>Particle</th>
            <th>Use</th>
            <th>Scale</th>
            <th>Weight</th>
            <th title="Reflect">Rev</th>
            <th title="Add the swing to the animated value (so gestures keep their pose), instead of swinging about the default">
              Add
            </th>
            <th />
          </tr>
        </thead>
        <tbody>
          {setting.outputs.map((output, i) => (
            <tr key={i}>
              <td>
                <SelectField
                  value={output.parameter}
                  options={params}
                  onChange={(parameter) =>
                    commit('Change output', {
                      ...setting,
                      outputs: replaceAt(setting.outputs, i, { ...output, parameter }),
                    })
                  }
                />
              </td>
              <td>
                <SelectField
                  value={String(output.particle)}
                  options={particleOptions}
                  onChange={(p) =>
                    commit('Change output', {
                      ...setting,
                      outputs: replaceAt(setting.outputs, i, { ...output, particle: Number(p) }),
                    })
                  }
                />
              </td>
              <td>
                <SelectField
                  value={output.type}
                  options={COMPONENTS}
                  onChange={(type) =>
                    commit('Change output', {
                      ...setting,
                      outputs: replaceAt(setting.outputs, i, { ...output, type }),
                    })
                  }
                />
              </td>
              <td>
                <NumberField
                  value={output.scale}
                  onCommit={(scale) =>
                    commit('Change output', {
                      ...setting,
                      outputs: replaceAt(setting.outputs, i, { ...output, scale }),
                    })
                  }
                />
              </td>
              <td>
                <NumberField
                  value={output.weight}
                  min={0}
                  max={100}
                  onCommit={(weight) =>
                    commit('Change output', {
                      ...setting,
                      outputs: replaceAt(setting.outputs, i, { ...output, weight }),
                    })
                  }
                />
              </td>
              <td>
                <input
                  type="checkbox"
                  checked={output.reflect}
                  onChange={(e) =>
                    commit('Change output', {
                      ...setting,
                      outputs: replaceAt(setting.outputs, i, {
                        ...output,
                        reflect: e.target.checked,
                      }),
                    })
                  }
                />
              </td>
              <td>
                <input
                  type="checkbox"
                  aria-label="Add to the animated value"
                  checked={output.additive ?? false}
                  onChange={(e) =>
                    commit('Change output', {
                      ...setting,
                      outputs: replaceAt(setting.outputs, i, {
                        ...output,
                        additive: e.target.checked,
                      }),
                    })
                  }
                />
              </td>
              <td>
                <button
                  title="Remove"
                  onClick={() =>
                    commit('Remove output', { ...setting, outputs: removeAt(setting.outputs, i) })
                  }
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="buttons">
        <button
          disabled={!params.length}
          onClick={() =>
            commit('Add output', {
              ...setting,
              outputs: [
                ...setting.outputs,
                createPhysicsOutput(params[0]?.[0] ?? '', setting.particles.length - 1),
              ],
            })
          }
        >
          + Output
        </button>
      </div>

      <h3>Particles</h3>
      <table className="table">
        <thead>
          <tr>
            <th>#</th>
            <th>x</th>
            <th>y</th>
            <th title="Mobility">Mob</th>
            <th>Delay</th>
            <th title="Acceleration">Acc</th>
            <th>Radius</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {setting.particles.map((p, i) => {
            /**
             * Changes one field of this particle.
             *
             * @param patch - Fields to change.
             */
            const change = (patch: Partial<typeof p>): void => {
              commit('Change particle', {
                ...setting,
                particles: replaceAt(setting.particles, i, { ...p, ...patch }),
              });
            };
            return (
              <tr key={i}>
                <td>{i}</td>
                <td>
                  <NumberField
                    value={p.position[0]}
                    onCommit={(v) => change({ position: [v, p.position[1]] })}
                  />
                </td>
                <td>
                  <NumberField
                    value={p.position[1]}
                    onCommit={(v) => change({ position: [p.position[0], v] })}
                  />
                </td>
                <td>
                  <NumberField
                    value={p.mobility}
                    min={0}
                    max={1}
                    onCommit={(mobility) => change({ mobility })}
                  />
                </td>
                <td>
                  <NumberField
                    value={p.delay}
                    min={0}
                    max={1}
                    onCommit={(delay) => change({ delay })}
                  />
                </td>
                <td>
                  <NumberField
                    value={p.acceleration}
                    onCommit={(acceleration) => change({ acceleration })}
                  />
                </td>
                <td>
                  <NumberField value={p.radius} min={0} onCommit={(radius) => change({ radius })} />
                </td>
                <td>
                  <button
                    title="Remove"
                    disabled={setting.particles.length <= 2}
                    onClick={() => commit('Remove particle', removeParticle(setting, i))}
                  >
                    ×
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="buttons">
        <button onClick={() => commit('Add particle', appendParticle(setting))}>+ Particle</button>
      </div>

      <h3>Normalisation</h3>
      {rangeFields('Position', setting.positionRange, 'positionRange')}
      {rangeFields('Angle', setting.angleRange, 'angleRange')}
    </Section>
  );
}

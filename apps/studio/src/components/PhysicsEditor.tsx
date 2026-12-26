/**
 * The Physics tab: chains that swing like pendulums, what pulls on them, and
 * what swings with them.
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
import {
  CheckField,
  Entry,
  Fold,
  NumberField,
  PickList,
  Section,
  SelectField,
  TextField,
} from './fields.js';

/** What an input pulls on, or an output reads from the chain. */
const COMPONENTS: readonly (readonly [PhysicsComponent, string])[] = [
  ['x', 'Across'],
  ['y', 'Up and down'],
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
        <PickList
          label="Chains"
          items={rig.settings.map((x) => ({
            key: x.id,
            name: x.name,
            note: `${x.particles.length} points`,
          }))}
          selected={index}
          onSelect={setSelected}
        />
      </Section>
      {setting && <SettingEditor model={model} setting={setting} index={index} />}
      <Fold title="Gravity and wind" note="all chains">
        <div className="grid-fields">
          <NumberField
            label="Gravity across"
            value={rig.gravity[0]}
            onCommit={(v) =>
              s.edit('Change gravity', (m) => updatePhysicsRig(m, { gravity: [v, rig.gravity[1]] }))
            }
          />
          <NumberField
            label="Gravity down"
            value={rig.gravity[1]}
            onCommit={(v) =>
              s.edit('Change gravity', (m) => updatePhysicsRig(m, { gravity: [rig.gravity[0], v] }))
            }
          />
          <NumberField
            label="Wind across"
            value={rig.wind[0]}
            onCommit={(v) =>
              s.edit('Change wind', (m) => updatePhysicsRig(m, { wind: [v, rig.wind[1]] }))
            }
          />
          <NumberField
            label="Wind down"
            value={rig.wind[1]}
            onCommit={(v) =>
              s.edit('Change wind', (m) => updatePhysicsRig(m, { wind: [rig.wind[0], v] }))
            }
          />
          <NumberField
            label="Steps a second"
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
      </Fold>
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
  const points: [string, string][] = setting.particles.map((_, i) => [
    String(i),
    i ? `Point ${i}` : 'The top',
  ]);
  /**
   * Changes one input.
   *
   * @param i - Its index.
   * @param patch - Fields to change.
   */
  const changeInput = (i: number, patch: Partial<PhysicsSetting['inputs'][number]>): void => {
    const input = setting.inputs[i];
    if (input)
      commit('Change input', {
        ...setting,
        inputs: replaceAt(setting.inputs, i, { ...input, ...patch }),
      });
  };
  /**
   * Changes one output.
   *
   * @param i - Its index.
   * @param patch - Fields to change.
   */
  const changeOutput = (i: number, patch: Partial<PhysicsSetting['outputs'][number]>): void => {
    const output = setting.outputs[i];
    if (output)
      commit('Change output', {
        ...setting,
        outputs: replaceAt(setting.outputs, i, { ...output, ...patch }),
      });
  };
  /**
   * Changes one point of the chain.
   *
   * @param i - Its index.
   * @param patch - Fields to change.
   */
  const changePoint = (i: number, patch: Partial<PhysicsSetting['particles'][number]>): void => {
    const particle = setting.particles[i];
    if (particle)
      commit('Change point', {
        ...setting,
        particles: replaceAt(setting.particles, i, { ...particle, ...patch }),
      });
  };

  /**
   * Fields for a value range.
   *
   * @param label - What it limits.
   * @param range - The range.
   * @param key - Which range of the chain.
   * @returns The fields.
   */
  const rangeFields = (label: string, range: PhysicsRange, key: 'positionRange' | 'angleRange') => (
    <>
      <h3>{label}</h3>
      <div className="grid-fields grid-fields--3">
        {(
          [
            ['minimum', 'Least'],
            ['default', 'At rest'],
            ['maximum', 'Most'],
          ] as const
        ).map(([f, name]) => (
          <NumberField
            key={f}
            label={name}
            value={range[f]}
            onCommit={(v) => commit('Change range', { ...setting, [key]: { ...range, [f]: v } })}
          />
        ))}
      </div>
    </>
  );

  return (
    <>
      <Section
        title="Pulled by"
        actions={
          <button
            disabled={!params.length}
            onClick={() =>
              commit('Add input', {
                ...setting,
                inputs: [...setting.inputs, createPhysicsInput(params[0]?.[0] ?? '')],
              })
            }
          >
            + Add
          </button>
        }
      >
        {setting.inputs.length === 0 && (
          <p className="hint">Nothing pulls on this chain, so it hangs still.</p>
        )}
        <ul className="entries">
          {setting.inputs.map((input, i) => (
            <Entry
              key={i}
              head={
                <SelectField
                  name="Slider that pulls"
                  value={input.parameter}
                  options={params}
                  onChange={(parameter) => changeInput(i, { parameter })}
                />
              }
              removeLabel="Stop it pulling"
              onRemove={() =>
                commit('Remove input', { ...setting, inputs: removeAt(setting.inputs, i) })
              }
            >
              <SelectField
                label="Pulls"
                value={input.type}
                options={COMPONENTS}
                onChange={(type) => changeInput(i, { type })}
              />
              <NumberField
                label="Strength (%)"
                value={input.weight}
                min={0}
                max={100}
                onCommit={(weight) => changeInput(i, { weight })}
              />
              <CheckField
                label="The other way"
                checked={input.reflect}
                onChange={(reflect) => changeInput(i, { reflect })}
              />
            </Entry>
          ))}
        </ul>
      </Section>

      <Section
        title="Swings"
        actions={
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
            + Add
          </button>
        }
      >
        {setting.outputs.length === 0 && (
          <p className="hint">Nothing follows this chain yet, so it cannot be seen.</p>
        )}
        <ul className="entries">
          {setting.outputs.map((output, i) => (
            <Entry
              key={i}
              head={
                <SelectField
                  name="Slider that swings"
                  value={output.parameter}
                  options={params}
                  onChange={(parameter) => changeOutput(i, { parameter })}
                />
              }
              removeLabel="Stop it swinging"
              onRemove={() =>
                commit('Remove output', { ...setting, outputs: removeAt(setting.outputs, i) })
              }
            >
              <SelectField
                label="Follows"
                value={String(output.particle)}
                options={points}
                onChange={(p) => changeOutput(i, { particle: Number(p) })}
              />
              <SelectField
                label="By its"
                value={output.type}
                options={COMPONENTS}
                onChange={(type) => changeOutput(i, { type })}
              />
              <NumberField
                label="Amount"
                title="How far the slider moves for each unit the chain does"
                value={output.scale}
                onCommit={(scale) => changeOutput(i, { scale })}
              />
              <NumberField
                label="Strength (%)"
                value={output.weight}
                min={0}
                max={100}
                onCommit={(weight) => changeOutput(i, { weight })}
              />
              <CheckField
                label="The other way"
                checked={output.reflect}
                onChange={(reflect) => changeOutput(i, { reflect })}
              />
              <CheckField
                label="Add to moves"
                title="Swing on top of what a move does, instead of about the resting value"
                checked={output.additive ?? false}
                onChange={(additive) => changeOutput(i, { additive })}
              />
            </Entry>
          ))}
        </ul>
      </Section>

      <Fold title="Points along the chain" note={String(setting.particles.length)}>
        <ul className="entries">
          {setting.particles.map((p, i) => (
            <Entry
              key={i}
              head={i ? `Point ${i}` : 'The top'}
              removeLabel={`Remove point ${i}`}
              onRemove={
                setting.particles.length > 2
                  ? () => commit('Remove point', removeParticle(setting, i))
                  : undefined
              }
            >
              <NumberField
                label="Across"
                value={p.position[0]}
                onCommit={(v) => changePoint(i, { position: [v, p.position[1]] })}
              />
              <NumberField
                label="Down"
                value={p.position[1]}
                onCommit={(v) => changePoint(i, { position: [p.position[0], v] })}
              />
              <NumberField
                label="Length"
                title="Distance from the point above"
                value={p.radius}
                min={0}
                onCommit={(radius) => changePoint(i, { radius })}
              />
              <NumberField
                label="Looseness"
                title="0 hangs stiffly; 1 keeps swinging"
                value={p.mobility}
                min={0}
                max={1}
                step={0.05}
                onCommit={(mobility) => changePoint(i, { mobility })}
              />
              <NumberField
                label="Pace"
                title="How fast it moves; 1 is real time"
                value={p.delay}
                min={0}
                max={1}
                step={0.05}
                onCommit={(delay) => changePoint(i, { delay })}
              />
              <NumberField
                label="Weight"
                title="How strongly gravity pulls it"
                value={p.acceleration}
                step={0.1}
                onCommit={(acceleration) => changePoint(i, { acceleration })}
              />
            </Entry>
          ))}
        </ul>
        <div className="buttons">
          <button onClick={() => commit('Add point', appendParticle(setting))}>+ Point</button>
        </div>
      </Fold>
      <Fold title="Limits">
        {rangeFields('Pull across and down', setting.positionRange, 'positionRange')}
        {rangeFields('Pull by angle', setting.angleRange, 'angleRange')}
      </Fold>
      <Fold title="Chain settings" note={setting.name}>
        <TextField
          label="Name"
          value={setting.name}
          onCommit={(name) => commit('Rename chain', { ...setting, name })}
        />
        <div className="buttons">
          <button
            className="danger"
            onClick={() => s.edit('Delete chain', (m) => updatePhysicsSetting(m, index, null))}
          >
            Delete chain
          </button>
        </div>
      </Fold>
    </>
  );
}

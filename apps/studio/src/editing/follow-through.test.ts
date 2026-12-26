import type { Model, PhysicsSetting } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import {
  addPhysicsSetting,
  createPhysicsInput,
  createPhysicsOutput,
  createPhysicsSetting,
} from './behaviour-edit.js';
import {
  feelOf,
  pushersOf,
  scaleOfSwing,
  setFeel,
  trailsOf,
  type Trail,
} from './follow-through.js';
import { testModel } from './test-fixtures.js';

/**
 * A chain that swings.
 *
 * @param name - Its name, also used as its id.
 * @param scale - How far it swings.
 * @returns The chain.
 */
function chain(name: string, scale: number): PhysicsSetting {
  return {
    ...createPhysicsSetting(name, name, 'ParamAngleX'),
    inputs: [{ ...createPhysicsInput('ParamAngleX'), type: 'x', weight: 60 }],
    outputs: [{ ...createPhysicsOutput(`Param${name}`, 1), scale }],
  };
}

/**
 * The test model with some chains.
 *
 * @returns The model.
 */
function trailing(): Model {
  return [
    chain('Tail', 1.2),
    chain('Hair Front', 1.2),
    chain('Hair Front 2', 2.4),
    chain('Cape', 1),
  ].reduce(addPhysicsSetting, testModel());
}

describe('Follow-through', () => {
  it('groups strands of the same hair and lists hair first', () => {
    expect(trailsOf(trailing())).toEqual([
      { label: 'Front hair', chains: ['Hair Front', 'Hair Front 2'] },
      { label: 'Tail', chains: ['Tail'] },
      { label: 'Cape', chains: ['Cape'] },
    ]);
    expect(trailsOf(testModel())).toEqual([]);
  });

  it('changes a whole trail in proportion, and nothing else', () => {
    const model = trailing();
    const hair = trailsOf(model)[0] as Trail;
    const gentle = setFeel(model, hair, { swing: 0.5 });
    const scales = gentle.physics?.settings.map((s) => s.outputs[0]?.scale ?? 0) ?? [];
    expect([scales[0], scales[3]]).toEqual([1.2, 1]);
    expect(scales[1]).toBeCloseTo(scaleOfSwing(0.5));
    expect(scales[2]).toBeCloseTo(2 * scaleOfSwing(0.5));
    expect(feelOf(gentle, hair).swing).toBeCloseTo(0.5);
  });

  it('brings a swing back from still as it was', () => {
    const model = trailing();
    const hair = trailsOf(model)[0] as Trail;
    const back = setFeel(setFeel(model, hair, { swing: 0 }), hair, feelOf(model, hair));
    expect(back.physics?.settings[2]?.outputs[0]?.scale).toBeCloseTo(2.4);
  });

  it('measures a swing against the range of what it moves', () => {
    const model = trailing();
    const wide = {
      ...model,
      parameters: [
        ...model.parameters,
        { id: 'ParamTail', name: 'Tail', min: -10, max: 10, default: 0 },
      ],
    };
    const tail = trailsOf(model)[1] as Trail;
    expect(feelOf(wide, tail).swing).toBeLessThan(feelOf(model, tail).swing);
  });

  it('sets softness, leaving where it hangs from alone', () => {
    const model = trailing();
    const tail = trailsOf(model)[1] as Trail;
    const soft = setFeel(model, tail, { softness: 0.75 });
    expect(feelOf(soft, tail).softness).toBeCloseTo(0.75);
    expect(soft.physics?.settings[0]?.particles[0]).toEqual(
      model.physics?.settings[0]?.particles[0],
    );
  });

  it('finds what makes a trail swing', () => {
    const model = trailing();
    expect(pushersOf(model, trailsOf(model)[0] as Trail)).toEqual(['ParamAngleX']);
  });
});

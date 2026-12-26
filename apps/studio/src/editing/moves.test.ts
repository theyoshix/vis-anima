import type { Model } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import { createCurve, createMotion } from './motion-edit.js';
import { movesOf, poseOfMove } from './moves.js';
import { testModel } from './test-fixtures.js';

/**
 * The test model with an arm and a motion of its own.
 *
 * @returns The model.
 */
function mover(): Model {
  const model = testModel();
  const curve = createCurve('parameter', 'ParamAngleX', 0, 2);
  return {
    ...model,
    parameters: [
      ...model.parameters,
      { id: 'ParamArmLA', name: 'Arm L', min: -10, max: 10, default: 0 },
    ],
    motions: [
      {
        ...createMotion('look_round'),
        curves: [
          {
            ...curve,
            segments: [
              { type: 'linear', end: { time: 1, value: 30 } },
              { type: 'linear', end: { time: 2, value: 0 } },
            ],
          },
        ],
      },
      createMotion('nod'),
    ],
  };
}

describe('Moves', () => {
  it("lists the model's own motions first, and gestures it has the parts for", () => {
    const names = movesOf(mover()).map((m) => m.name);
    expect(names.slice(0, 3)).toEqual(['look_round', 'nod', 'wave']);
    expect(names.filter((n) => n === 'nod')).toHaveLength(1);
    expect(names).not.toContain('wag');
    expect(movesOf(testModel()).map((m) => m.name)).not.toContain('wave');
  });

  it('gives plain names', () => {
    const moves = movesOf(mover());
    expect(moves[0]).toMatchObject({ label: 'Look round', own: true, seconds: 2 });
    expect(moves.find((m) => m.name === 'open_arms')?.label).toBe('Welcome');
  });

  it('pictures a move at its height', () => {
    const wave = poseOfMove(mover(), { name: 'wave', seconds: 2.4 });
    expect(wave.parameters['ParamArmLA']).toBeCloseTo(10, 0);
    expect(wave.framing).toBe('upper');
    const look = poseOfMove(mover(), { name: 'look_round', seconds: 2 });
    expect(look.parameters['ParamAngleX']).toBeGreaterThan(25);
    expect(look.framing).toBe('portrait');
  });
});

import type { Model } from '@vis-anima/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { testModel } from './editing/test-fixtures.js';
import { endRehearsal, playMove, swayThrough, tryExpression, useRehearsal } from './rehearsal.js';
import { studioStore } from './store.js';

/** The clock, in milliseconds. */
let now = 0;
/** The frame that was asked for. */
let next: ((time: number) => void) | null = null;

/**
 * Lets time pass, a frame at a time.
 *
 * @param ms - How long.
 */
function pass(ms: number): void {
  for (const end = now + ms; now < end;) {
    now += 16;
    const frame = next;
    next = null;
    frame?.(now);
  }
}

/**
 * The head's sideways angle as shown.
 *
 * @returns Degrees.
 */
const angle = () => studioStore.getState().values['ParamAngleX'] ?? NaN;

beforeEach(() => {
  now = 1000;
  next = null;
  vi.stubGlobal('requestAnimationFrame', (f: (time: number) => void) => {
    next = f;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    next = null;
  });
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const model: Model = {
    ...testModel(),
    expressions: [
      {
        name: 'aside',
        fadeIn: 0.2,
        fadeOut: 0.2,
        parameters: [{ id: 'ParamAngleX', value: 10, blend: 'add' }],
      },
    ],
  };
  studioStore.getState().open({ name: 'test', model, textures: [], meta: {}, warnings: [] });
  studioStore.getState().setDetail(false);
  studioStore.getState().setTab('motions');
});

afterEach(() => {
  endRehearsal();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Rehearsal', () => {
  it('plays a move on top of the pose, then puts the pose back', () => {
    studioStore.getState().setValue('ParamAngleX', 12);
    playMove({ name: 'shake', seconds: 1.1 });
    pass(200);
    expect(angle()).toBeLessThan(8);
    expect(useRehearsal.getState().progress).toBeGreaterThan(0.1);
    pass(3000);
    expect(angle()).toBe(12);
    expect(useRehearsal.getState().move).toBeNull();
    expect(next).toBeNull();
  });

  it('stops for a hand on the pose, and keeps what was changed', () => {
    playMove({ name: 'shake', seconds: 1.1 });
    pass(200);
    studioStore.getState().setValue('ParamAngleY', 7);
    expect(studioStore.getState().values).toMatchObject({ ParamAngleX: 0, ParamAngleY: 7 });
    expect(useRehearsal.getState().move).toBeNull();
  });

  it('keeps an expression on until it is taken off', () => {
    tryExpression('aside');
    pass(3000);
    expect(angle()).toBeCloseTo(10);
    playMove({ name: 'nod', seconds: 0.9 });
    pass(3000);
    expect(angle()).toBeCloseTo(10);
    tryExpression(null);
    pass(3000);
    expect(angle()).toBe(0);
  });

  it('takes the expression off when leaving Animate', () => {
    tryExpression('aside');
    pass(3000);
    studioStore.getState().setTab('rig');
    expect(angle()).toBe(0);
    expect(useRehearsal.getState().expression).toBeNull();
  });

  it('lets go when another character is opened', () => {
    tryExpression('aside');
    pass(300);
    studioStore
      .getState()
      .open({ name: 'other', model: testModel(), textures: [], meta: {}, warnings: [] });
    pass(500);
    expect(angle()).toBe(0);
    expect(useRehearsal.getState().expression).toBeNull();
  });

  it('pushes from side to side and back to the pose', () => {
    swayThrough(['ParamAngleX']);
    let most = 0;
    let least = 0;
    for (let i = 0; i < 100; i++) {
      pass(16);
      most = Math.max(most, angle());
      least = Math.min(least, angle());
    }
    expect(most).toBeGreaterThan(5);
    expect(least).toBeLessThan(-5);
    pass(3000);
    expect(angle()).toBe(0);
  });

  it('leaves the document alone', () => {
    const before = studioStore.getState().history?.present.state;
    playMove({ name: 'tilt', seconds: 1.8 });
    pass(4000);
    expect(studioStore.getState().history?.present.state).toBe(before);
  });
});

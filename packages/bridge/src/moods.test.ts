import { describe, expect, it } from 'vitest';
import { moodCommands, moodPlan, MOOD_INTENSITY } from './moods.js';

describe('moodPlan', () => {
  it('uses states as they are, with a resting face', () => {
    expect(moodPlan('thinking')).toEqual({
      state: 'thinking',
      expression: 'neutral',
      intensity: 1,
    });
    expect(moodPlan(' Talking ')).toEqual({
      state: 'talking',
      expression: 'neutral',
      intensity: 1,
    });
    expect(moodPlan('calm')).toEqual({ state: 'idle', expression: 'neutral', intensity: 1 });
  });

  it('shows other moods as an expression from idle, with a gesture that fits', () => {
    expect(moodPlan('happy')).toEqual({
      state: 'idle',
      expression: 'happy',
      intensity: MOOD_INTENSITY,
    });
    expect(moodPlan('curious')).toEqual({
      state: 'idle',
      expression: 'curious',
      intensity: MOOD_INTENSITY,
      gesture: 'tilt',
    });
    expect(moodPlan('focused', { intensity: 2 })).toMatchObject({
      intensity: 1,
      gesture: 'lean_in',
    });
    expect(moodPlan('shrugging').gesture).toBe('shrug');
  });

  it('reads a strength written in the mood', () => {
    expect(moodPlan('happy:0.4')).toMatchObject({ expression: 'happy', intensity: 0.4 });
    expect(moodPlan('a bit sad')).toMatchObject({ expression: 'sad', intensity: 0.4 });
    expect(moodPlan('very curious')).toMatchObject({ intensity: 1, gesture: 'tilt' });
    expect(moodPlan('happy:0.4', { intensity: 0.9 }).intensity).toBe(0.9);
    expect(moodPlan('a bit thinking').state).toBe('thinking');
  });
});

describe('moodCommands', () => {
  it('gives the commands in order', () => {
    expect(moodCommands('concerned', { intensity: 0.5 })).toEqual([
      { type: 'set_state', state: 'idle' },
      { type: 'set_expression', name: 'concerned', intensity: 0.5 },
    ]);
    expect(moodCommands('sorry')).toEqual([
      { type: 'set_state', state: 'idle' },
      { type: 'set_expression', name: 'sorry', intensity: MOOD_INTENSITY },
      { type: 'play_motion', name: 'bow' },
    ]);
    expect(moodCommands('listening')).toEqual([
      { type: 'set_state', state: 'listening' },
      { type: 'set_expression', name: 'neutral' },
    ]);
  });

  it('perks up for an alert mood, and finds the perk gesture from its verb', () => {
    expect(moodPlan('alert').gesture).toBe('perk');
    expect(moodPlan('perks up').gesture).toBe('perk');
  });
});

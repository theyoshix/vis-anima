import { describe, expect, it } from 'vitest';
import { cueCommand } from './cues.js';
import {
  EXPRESSION_SYNONYMS,
  isNeutralName,
  resolveExpressionName,
  splitIntensity,
} from './synonyms.js';

describe('resolveExpressionName', () => {
  const names = ['Happy', 'sad', 'nervous', 'surprised'];

  it('prefers the exact name, ignoring case', () => {
    expect(resolveExpressionName('HAPPY', names)).toBe('Happy');
    expect(resolveExpressionName(' sad ', names)).toBe('sad');
  });

  it('falls back to the first synonym the model has', () => {
    expect(resolveExpressionName('concerned', names)).toBe('sad');
    expect(resolveExpressionName('anxious', names)).toBe('nervous');
    expect(resolveExpressionName('shocked', names)).toBe('surprised');
    expect(resolveExpressionName('joyful', names)).toBe('Happy');
  });

  it('gives up when nothing fits', () => {
    expect(resolveExpressionName('sleepy', names)).toBeUndefined();
    expect(resolveExpressionName('blorp', names)).toBeUndefined();
  });

  it('keeps its table lower case and free of self-references', () => {
    for (const [name, alternatives] of Object.entries(EXPRESSION_SYNONYMS)) {
      expect(name).toBe(name.toLowerCase());
      for (const a of alternatives) {
        expect(a).toBe(a.toLowerCase());
        expect(a).not.toBe(name);
      }
    }
  });
});

describe('cueCommand with synonyms', () => {
  it('uses a synonym expression only when no motion or gesture has the name', () => {
    const abilities = { expressions: ['concerned', 'happy', 'surprised'], motions: ['shocked'] };
    expect(cueCommand('worried:0.5', abilities)).toEqual({
      type: 'set_expression',
      name: 'concerned',
      intensity: 0.5,
    });
    expect(cueCommand('shocked', abilities)).toEqual({ type: 'play_motion', name: 'shocked' });
    expect(cueCommand('glad', abilities)).toEqual({ type: 'set_expression', name: 'happy' });
  });
});

describe('findGesture with verb forms', () => {
  it('finds gestures written as verbs', async () => {
    const { findGesture } = await import('./commands.js');
    expect(findGesture('nod')).toBe('nod');
    expect(findGesture('nods')).toBe('nod');
    expect(findGesture('nodding')).toBe('nod');
    expect(findGesture('Shrugs')).toBe('shrug');
    expect(findGesture('shrugged')).toBe('shrug');
    expect(findGesture('shaking')).toBe('shake');
    expect(findGesture('sighs')).toBe('sigh');
    expect(findGesture('bounces')).toBe('bounce');
    expect(findGesture('leans in')).toBe('lean_in');
    expect(findGesture('leaning-in')).toBe('lean_in');
    expect(findGesture('double take')).toBe('double_take');
    expect(findGesture('bowing')).toBe('bow');
    expect(findGesture('tilts')).toBe('tilt');
    expect(findGesture('waving')).toBe('wave');
    expect(findGesture('cheers')).toBe('cheer');
    expect(findGesture('dance')).toBeUndefined();
    expect(findGesture('is')).toBeUndefined();
  });
});

describe('cue strength and neutral words', () => {
  const abilities = { expressions: ['happy', 'sad', 'Calm Smile'], motions: [] };

  it('reads a leading intensity word as the strength', () => {
    expect(cueCommand('a bit sad', abilities)).toEqual({
      type: 'set_expression',
      name: 'sad',
      intensity: 0.4,
    });
    expect(cueCommand('Very happy', abilities)).toEqual({
      type: 'set_expression',
      name: 'happy',
      intensity: 1,
    });
    expect(cueCommand('a little bit worried', { expressions: ['concerned'] })).toEqual({
      type: 'set_expression',
      name: 'concerned',
      intensity: 0.35,
    });
    // An explicit strength wins.
    expect(cueCommand('slightly happy:0.9', abilities)).toEqual({
      type: 'set_expression',
      name: 'happy',
      intensity: 0.9,
    });
    expect(cueCommand('very nods', abilities)).toBeNull();
    expect(splitIntensity('very')).toBeUndefined();
  });

  it('reads words for the resting face as neutral, unless the model has them', () => {
    expect(cueCommand('calm', abilities)).toEqual({ type: 'set_expression', name: 'neutral' });
    expect(cueCommand('reset', abilities)).toEqual({ type: 'set_expression', name: 'neutral' });
    expect(cueCommand('calm smile', abilities)).toEqual({
      type: 'set_expression',
      name: 'Calm Smile',
    });
    expect(isNeutralName(' Normal ')).toBe(true);
    expect(isNeutralName('happy')).toBe(false);
  });
});

describe('cues written as an LLM tends to write them', () => {
  const abilities = { expressions: ['happy', 'laughing', 'wink', 'embarrassed', 'sleepy'] };

  it('reads expression verbs', () => {
    const name = (cue: string) => {
      const command = cueCommand(cue, abilities);
      return command?.type === 'set_expression' ? command.name : undefined;
    };
    expect(name('smiles')).toBe('happy');
    expect(name('smiling')).toBe('happy');
    expect(name('laughs')).toBe('laughing');
    expect(name('winks')).toBe('wink');
    expect(name('blushes')).toBe('embarrassed');
    expect(name('grins')).toBe('happy');
    expect(name('yawns')).toBe('sleepy');
    expect(name('a bit blushing')).toBe('embarrassed');
  });

  it('reads looks written out', () => {
    expect(cueCommand('looks away', abilities)).toEqual({ type: 'look_at', x: 0.7, y: 0.4 });
    expect(cueCommand('glancing left', abilities)).toEqual({ type: 'look_at', x: -0.8, y: 0 });
    expect(cueCommand('looks at you', abilities)).toEqual({ type: 'look_at', x: 0, y: 0 });
    expect(cueCommand('looks up at you', abilities)).toEqual({ type: 'look_at', x: 0, y: 0.7 });
    expect(cueCommand('looking to the right', abilities)).toEqual({
      type: 'look_at',
      x: 0.8,
      y: 0,
    });
    expect(cueCommand('looks confused', abilities)).toBeNull();
    expect(cueCommand('look sideways', abilities)).toBeNull();
  });
});

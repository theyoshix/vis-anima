import { describe, expect, it } from 'vitest';
import { CueParser, cueCommand, cueInstructions, extractCues } from './cues.js';

const abilities = { expressions: ['Happy', 'smug'], motions: ['wave'] };

describe('cueCommand', () => {
  it('reads expressions, strengths, motions, gestures and looks', () => {
    expect(cueCommand('happy', abilities)).toEqual({ type: 'set_expression', name: 'Happy' });
    expect(cueCommand(' smug : 0.4 ', abilities)).toEqual({
      type: 'set_expression',
      name: 'smug',
      intensity: 0.4,
    });
    expect(cueCommand('neutral', abilities)).toEqual({ type: 'set_expression', name: 'neutral' });
    expect(cueCommand('wave', abilities)).toEqual({ type: 'play_motion', name: 'wave' });
    expect(cueCommand('nod', abilities)).toEqual({ type: 'play_motion', name: 'nod' });
    expect(cueCommand('look:left', abilities)).toEqual({ type: 'look_at', x: -0.8, y: 0 });
    expect(cueCommand('look: 2, -0.5', abilities)).toEqual({ type: 'look_at', x: 1, y: -0.5 });
  });

  it('leaves ordinary bracketed text alone', () => {
    for (const body of ['sic', '', 'happy:lots', 'nod:2', 'look', 'look:sideways', '1'])
      expect(cueCommand(body, abilities)).toBeNull();
  });
});

describe('CueParser', () => {
  it('strips cues and tidies spacing', () => {
    expect(extractCues('Hi [happy] there [sic]. Oh [nod].', abilities)).toEqual({
      text: 'Hi there [sic]. Oh.',
      cues: [
        { offset: 2, command: { type: 'set_expression', name: 'Happy' } },
        { offset: 18, command: { type: 'play_motion', name: 'nod' } },
      ],
    });
    expect(extractCues('[smug]Well, well.', abilities).text).toBe('Well, well.');
  });

  it('holds back a cue split across chunks', () => {
    const parser = new CueParser(abilities);
    const a = parser.push('Sure [ha');
    expect(a).toEqual({ text: 'Sure', cues: [] });
    const b = parser.push('ppy] thing');
    expect(b.text).toBe(' thing');
    expect(b.cues).toEqual([{ offset: 4, command: { type: 'set_expression', name: 'Happy' } }]);
    expect(parser.end()).toEqual({ text: '', cues: [] });
  });

  it('gives back an unclosed bracket at the end', () => {
    const parser = new CueParser(abilities);
    expect(parser.push('a [b').text).toBe('a');
    expect(parser.end().text).toBe(' [b');
  });

  it('does not wait forever on a long bracket', () => {
    const parser = new CueParser(abilities);
    const long = `[${'x'.repeat(60)}`;
    expect(parser.push(long).text).toBe(long);
  });
});

describe('cueInstructions', () => {
  it('lists the model cues', () => {
    const text = cueInstructions(abilities);
    expect(text).toContain('[Happy]');
    expect(text).toContain('[wave]');
    expect(text).toContain('[nod]');
    expect(text).toContain('[look:left]');
  });
});

describe('gestures offered by model', () => {
  it('leaves out ear and tail gestures for a model without ears or a tail', () => {
    const plain = cueInstructions({ ...abilities, parameters: ['ParamAngleX'] });
    expect(plain).not.toContain('[perk]');
    expect(plain).not.toContain('[wag]');
    expect(plain).toContain('[nod]');
    const animal = cueInstructions({ ...abilities, parameters: ['ParamEarL', 'ParamTailWag'] });
    expect(animal).toContain('[perk]');
    expect(animal).toContain('[wag]');
    // Unknown parameters: everything is offered.
    expect(cueInstructions(abilities)).toContain('[wag]');
  });
});

import { describe, expect, it } from 'vitest';
import { withCue } from './cues.js';

const CAN = ['wave', 'bow', 'tilt', 'nod', 'shake'];

describe('Cues for a line', () => {
  it('adds a gesture that fits', () => {
    expect(withCue('Hello there', CAN)).toBe('[wave] Hello there');
    expect(withCue('Thank you', CAN)).toBe('[bow] Thank you');
    expect(withCue('What is that?', CAN)).toBe('[tilt] What is that?');
  });

  it('leaves other lines, and lines with cues, alone', () => {
    expect(withCue('The sky is blue.', CAN)).toBe('The sky is blue.');
    expect(withCue('Hello [nod]', CAN)).toBe('Hello [nod]');
    expect(withCue('Nothing much', CAN)).toBe('Nothing much');
  });

  it('only uses moves the character can do', () => {
    expect(withCue('Hello', ['nod'])).toBe('Hello');
  });
});

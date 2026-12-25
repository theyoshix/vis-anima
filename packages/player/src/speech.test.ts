import { extractCues } from '@vis-anima/bridge';
import { describe, expect, it } from 'vitest';
import { SpeechQueue } from './speech.js';

describe('SpeechQueue', () => {
  it('fires cues when their words are reached', () => {
    const q = new SpeechQueue(100);
    const { text, cues } = extractCues('Hi [happy] there', { expressions: ['happy'] });
    q.push(text, cues, 1000);
    expect(q.update(1000).cues).toEqual([]);
    expect(q.update(1150).open).toBeGreaterThan(0); // "H"… mouth moving
    expect(q.update(1250).cues).toEqual([{ type: 'set_expression', name: 'happy' }]);
    expect(q.update(1250).cues).toEqual([]); // only once
    expect(q.end).toBe(1000 + text.length * 100);
    expect(q.update(q.end + 1)).toEqual({ open: 0, cues: [], speaking: false });
  });

  it('continues a streamed reply without closing the mouth between chunks', () => {
    const q = new SpeechQueue(100);
    q.push('aaa', [], 0);
    q.push('aaa', [{ offset: 4, command: { type: 'play_motion', name: 'nod' } }], 150);
    expect(q.end).toBe(600);
    expect(q.update(300).open).toBeCloseTo(1); // the chunk boundary
    expect(q.update(399).cues).toEqual([]);
    expect(q.update(400).cues).toEqual([{ type: 'play_motion', name: 'nod' }]);
  });

  it('starts again after a silence', () => {
    const q = new SpeechQueue(100);
    q.push('a.', [], 0);
    expect(q.end).toBe(450); // includes the sentence pause
    q.newReply();
    q.push('a', [{ offset: 0, command: { type: 'look_at', x: 0, y: 0 } }], 2000);
    expect(q.update(1000).speaking).toBe(true); // a cue is still waiting
    expect(q.update(2000).cues).toHaveLength(1);
    expect(q.update(2050).open).toBeCloseTo(1);
  });
});

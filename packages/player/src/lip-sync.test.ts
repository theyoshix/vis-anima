import { describe, expect, it } from 'vitest';
import {
  characterOpen,
  FULL_OPEN_RMS,
  loudnessToOpen,
  mouthOpenAt,
  rms,
  smoothOpen,
  textMouthTimeline,
} from './lip-sync.js';

describe('lip-sync', () => {
  it('measures loudness and maps it to mouth opening', () => {
    expect(rms([0.5, -0.5])).toBeCloseTo(0.5);
    expect(loudnessToOpen(0)).toBe(0);
    expect(loudnessToOpen(FULL_OPEN_RMS)).toBe(1);
    expect(loudnessToOpen(1)).toBe(1);
  });

  it('opens faster than it closes', () => {
    const opened = smoothOpen(0, 1, 0.05);
    const closed = 1 - smoothOpen(1, 0, 0.05);
    expect(opened).toBeGreaterThan(closed);
  });

  it('plans text with vowels open and lip consonants closed', () => {
    expect(characterOpen('a')).toBe(1);
    expect(characterOpen('m')).toBe(0);
    expect(characterOpen(' ')).toBe(0);
    const keys = textMouthTimeline('ma', 200);
    expect(keys.map((k) => k.time)).toEqual([0, 50, 150, 200]);
    expect(mouthOpenAt(keys, 150)).toBe(1);
    expect(mouthOpenAt(keys, 100)).toBeCloseTo(0.5);
    expect(mouthOpenAt(keys, 250)).toBe(0);
  });
});

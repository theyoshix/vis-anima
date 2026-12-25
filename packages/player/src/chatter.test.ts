import { describe, expect, it } from 'vitest';
import { Animator } from './animator.js';
import { Chatter } from './chatter.js';

const params = [{ id: 'ParamMouthOpenY', name: 'Mouth', min: 0, max: 1, default: 0 }];

/**
 * A repeatable random source.
 *
 * @returns Numbers from 0 to 1 in a fixed pattern.
 */
function pattern(): () => number {
  let n = 0;
  return () => (((n++ * 0.618) % 1) + 1) % 1;
}

describe('Chatter', () => {
  it('opens and closes the mouth at a speaking pace while active', () => {
    const chatter = new Chatter(pattern());
    let openings = 0;
    let wasOpen = false;
    let max = 0;
    for (let t = 0; t < 5; t += 1 / 60) {
      const open = chatter.update(t, true) > 0.3;
      max = Math.max(max, chatter.open);
      if (open && !wasOpen) openings++;
      wasOpen = open;
    }
    // A few syllables a second, not a flutter and not a held-open mouth.
    expect(openings).toBeGreaterThan(8);
    expect(openings).toBeLessThan(40);
    expect(max).toBeLessThanOrEqual(1);
  });

  it('closes the mouth when it stops', () => {
    const chatter = new Chatter(pattern());
    let t = 0;
    for (; t < 1; t += 1 / 60) chatter.update(t, true);
    for (; t < 2; t += 1 / 60) chatter.update(t, false);
    expect(chatter.open).toBe(0);
  });
});

describe('Animator chatter', () => {
  /**
   * The most the mouth opens over two seconds.
   *
   * @param a - The animator.
   * @returns The largest mouth value seen.
   */
  function widest(a: Animator): number {
    let max = 0;
    for (let t = 0; t < 2000; t += 16) {
      a.update(t);
      max = Math.max(max, a.valueOf('ParamMouthOpenY'));
    }
    return max;
  }

  it('moves the mouth while talking with nothing else driving it', () => {
    const a = new Animator(params, { idle: false, random: pattern() });
    a.setState('talking');
    expect(widest(a)).toBeGreaterThan(0.3);
  });

  it('keeps still when not talking, when turned off, or under lip-sync', () => {
    const idle = new Animator(params, { idle: false, random: pattern() });
    expect(widest(idle)).toBe(0);
    const off = new Animator(params, { idle: false, random: pattern(), chatter: false });
    off.setState('talking');
    expect(widest(off)).toBe(0);
    const synced = new Animator(params, { idle: false, random: pattern() });
    synced.setState('talking');
    synced.setLipSync(0.1);
    expect(widest(synced)).toBeCloseTo(0.1);
  });
});

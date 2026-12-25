import { describe, expect, it } from 'vitest';
import type { MotionChannel } from './gestures.js';
import { Liveliness, SPEECH_BROW } from './liveliness.js';

/**
 * Runs one frame and collects the offsets by channel.
 *
 * @param life - The liveliness layer.
 * @param time - Seconds.
 * @param voice - Mouth opening from speech.
 * @returns Offsets by channel.
 */
function frame(life: Liveliness, time: number, voice = 0): Map<MotionChannel, number> {
  const out = new Map<MotionChannel, number>();
  life.update(time, voice, (channel, amount) => out.set(channel, (out.get(channel) ?? 0) + amount));
  return out;
}

describe('Liveliness', () => {
  it('lifts the brows on a stressed syllable, not on a steady voice', () => {
    const life = new Liveliness(() => 0.5);
    let t = 0;
    for (; t < 3; t += 1 / 60) frame(life, t, 0.3);
    const steady = frame(life, t, 0.3).get('browLY') ?? 0;
    for (let i = 0; i < 6; i++) frame(life, (t += 1 / 60), 1);
    const stressed = frame(life, t + 1 / 60, 1).get('browLY') ?? 0;
    expect(steady).toBeLessThan(0.05);
    expect(stressed).toBeGreaterThan(0.05);
    expect(stressed).toBeLessThanOrEqual(SPEECH_BROW);
  });

  it('asks for a blink when the eyes jump far, as when starting to think', () => {
    const life = new Liveliness(() => 0.5);
    frame(life, 0);
    expect(life.takeBlinkCue()).toBe(false);
    life.setState('thinking');
    frame(life, 0.1);
    expect(life.takeBlinkCue()).toBe(true);
    // Taking it clears it.
    expect(life.takeBlinkCue()).toBe(false);
  });

  it('shifts weight from hip to hip when idle', () => {
    let n = 0;
    const life = new Liveliness(() => (n++ % 7) / 7);
    const tilts = new Set<number>();
    for (let t = 0; t < 20; t += 0.5)
      tilts.add(Math.round((frame(life, t).get('bodyAngleZ') ?? 0) * 1000));
    expect(tilts.size).toBeGreaterThan(3);
  });

  it('glances well away now and then when idle, but not while listening', () => {
    /**
     * The farthest the eyes go sideways over a minute.
     *
     * @param state - The state to stay in.
     * @returns The largest |eyeBallX|.
     */
    const farthest = (state: 'idle' | 'listening') => {
      let n = 0;
      const life = new Liveliness(() => (((n++ * 0.618) % 1) + 1) % 1);
      life.setState(state);
      let max = 0;
      for (let t = 0; t < 60; t += 1 / 30)
        max = Math.max(max, Math.abs(frame(life, t).get('eyeBallX') ?? 0));
      return max;
    };
    expect(farthest('idle')).toBeGreaterThan(0.5);
    expect(farthest('listening')).toBeLessThan(0.3);
  });

  it('turns the head a little after the eyes', () => {
    const life = new Liveliness(() => 0.5);
    life.setState('thinking'); // eyes up and to one side
    let out = frame(life, 0);
    for (let t = 0; t < 3; t += 1 / 60) out = frame(life, t);
    const eyes = out.get('eyeBallX') ?? 0;
    expect(eyes).toBeGreaterThan(0.4);
    // The head's share: the held pose is 0.08, the rest follows the eyes.
    expect((out.get('angleX') ?? 0) - 0.08).toBeCloseTo(eyes * 0.25, 1);
  });

  it('looks to either side while thinking, chosen each time', () => {
    /**
     * Where the eyes settle while thinking.
     *
     * @param r - The random source's value.
     * @returns Settled eyeBallX.
     */
    const settled = (r: number) => {
      const life = new Liveliness(() => r);
      life.setState('thinking');
      let x = 0;
      for (let t = 0; t < 3; t += 1 / 60) x = frame(life, t).get('eyeBallX') ?? 0;
      return x;
    };
    expect(settled(0.6)).toBeGreaterThan(0.3);
    expect(settled(0.4)).toBeLessThan(-0.3);
  });
});

import { describe, expect, it } from 'vitest';
import type { Expression, Motion, MotionCurve, PhysicsRig } from './behaviour.js';
import { blendExpressionValue, ExpressionPlayer } from './expression.js';
import { bezierValueAt, evaluateCurve, findMotion, MotionPlayback } from './motion.js';
import { PartSwitcher } from './part-switching.js';
import { PhysicsSimulation } from './physics.js';
import type { ParameterDef } from './model.js';

const curve: MotionCurve = {
  target: 'parameter',
  id: 'A',
  start: { time: 0, value: 0 },
  segments: [
    { type: 'linear', end: { time: 1, value: 10 } },
    { type: 'stepped', end: { time: 2, value: 20 } },
    { type: 'inverseStepped', end: { time: 3, value: 30 } },
    {
      type: 'bezier',
      control1: { time: 3.33, value: 30 },
      control2: { time: 3.67, value: 40 },
      end: { time: 4, value: 40 },
    },
  ],
};

describe('motion curves', () => {
  it('evaluates each segment type', () => {
    expect(evaluateCurve(curve, -1)).toBe(0);
    expect(evaluateCurve(curve, 0.5)).toBeCloseTo(5);
    expect(evaluateCurve(curve, 1.5)).toBe(10);
    expect(evaluateCurve(curve, 2)).toBe(20);
    expect(evaluateCurve(curve, 2.01)).toBe(30);
    expect(evaluateCurve(curve, 3.5)).toBeCloseTo(35, 1);
    expect(evaluateCurve(curve, 9)).toBe(40);
  });

  it('hits bezier end points and a straight-line bezier is linear', () => {
    const a = { time: 0, value: 0 };
    const b = { time: 3, value: 9 };
    const c1 = { time: 1, value: 3 };
    const c2 = { time: 2, value: 6 };
    expect(bezierValueAt(a, c1, c2, b, 0)).toBeCloseTo(0);
    expect(bezierValueAt(a, c1, c2, b, 3)).toBeCloseTo(9);
    expect(bezierValueAt(a, c1, c2, b, 1.2)).toBeCloseTo(3.6, 4);
  });
});

const motion: Motion = {
  name: 'wave',
  group: 'Tap',
  duration: 4,
  loop: false,
  fadeIn: 1,
  fadeOut: 1,
  curves: [curve],
  events: [],
};

describe('MotionPlayback', () => {
  const sample = (p: MotionPlayback, t: number) => {
    const out: number[] = [];
    p.sample(t, (_target, _id, value, weight) => out.push(value, weight));
    return out;
  };

  it('fades in and out and finishes', () => {
    const p = new MotionPlayback(motion, 10);
    expect(sample(p, 10.5)).toEqual([5, expect.closeTo(0.5)]);
    expect(sample(p, 12)[1]).toBe(1);
    expect(sample(p, 13.5)[1]).toBeCloseTo(0.5);
    expect(p.isFinished(14)).toBe(true);
    expect(sample(p, 14)).toEqual([]);
  });

  it('loops until stopped', () => {
    const p = new MotionPlayback(motion, 0, { loop: true });
    expect(sample(p, 4.5)[0]).toBeCloseTo(5);
    expect(p.isFinished(100)).toBe(false);
    p.stop(100);
    expect(sample(p, 100.5)[1]).toBeCloseTo(0.5);
    expect(p.isFinished(101)).toBe(true);
  });

  it('finds motions by name or group', () => {
    expect(findMotion([motion], 'WAVE')).toBe(motion);
    expect(findMotion([motion], 'tap')).toBe(motion);
    expect(findMotion([motion], 'nod')).toBeUndefined();
  });
});

describe('expressions', () => {
  it('blends add, multiply and overwrite', () => {
    expect(blendExpressionValue(1, 2, 'add', 0.5)).toBe(2);
    expect(blendExpressionValue(4, 0.5, 'multiply', 1)).toBe(2);
    expect(blendExpressionValue(4, 0, 'overwrite', 0.25)).toBe(3);
  });

  it('cross-fades between expressions', () => {
    const happy: Expression = {
      name: 'happy',
      fadeIn: 1,
      fadeOut: 1,
      parameters: [{ id: 'A', value: 1, blend: 'overwrite' }],
    };
    const player = new ExpressionPlayer();
    const run = (t: number) => {
      let v = 0;
      player.apply(
        t,
        () => v,
        (_id, value) => (v = value),
      );
      return v;
    };
    player.set(happy, 0);
    expect(run(0.5)).toBeCloseTo(0.5);
    expect(run(2)).toBe(1);
    player.set(null, 2);
    expect(player.current).toBeNull();
    expect(run(2.5)).toBeCloseTo(0.5);
    expect(run(3)).toBe(0);
    player.set(happy, 3, 0, 0.5);
    expect(run(3)).toBeCloseTo(0.5); // half strength
    player.set(happy, 4, 0, 7);
    expect(run(4)).toBe(1); // intensity is clamped to 1
  });
});

describe('physics', () => {
  const params: ParameterDef[] = [
    { id: 'Head', name: 'Head', min: -30, max: 30, default: 0 },
    { id: 'Hair', name: 'Hair', min: -30, max: 30, default: 0 },
  ];
  const rig: PhysicsRig = {
    gravity: [0, 1],
    wind: [0, 0],
    settings: [
      {
        id: 'S',
        name: 'Hair',
        inputs: [{ parameter: 'Head', type: 'angle', weight: 100, reflect: false }],
        outputs: [
          { parameter: 'Hair', particle: 1, type: 'angle', scale: 1, weight: 100, reflect: false },
        ],
        particles: [
          { position: [0, 0], mobility: 1, delay: 1, acceleration: 1, radius: 0 },
          { position: [0, 10], mobility: 0.9, delay: 1, acceleration: 1, radius: 10 },
        ],
        positionRange: { minimum: -10, default: 0, maximum: 10 },
        angleRange: { minimum: -10, default: 0, maximum: 10 },
      },
    ],
  };

  const run = (head: number, seconds: number, sim = new PhysicsSimulation(rig, params)) => {
    const values: Record<string, number> = { Head: head, Hair: 0 };
    for (let t = 0; t < seconds; t += 1 / 60)
      sim.update(
        1 / 60,
        (id) => values[id] ?? 0,
        (id, v) => (values[id] = v),
      );
    return values['Hair'] ?? NaN;
  };

  it('stays at rest with no input', () => {
    expect(run(0, 2)).toBeCloseTo(0, 6);
  });

  it('swings against a head tilt and settles', () => {
    // A full tilt is 10 degrees of input; the strand ends up hanging 10 degrees the other way.
    expect(run(30, 10)).toBeCloseTo(-10, 0);
  });

  it('adds an additive output to the animated value instead of replacing it', () => {
    /**
     * Runs the rig with the output animated to 12 each frame, as the player does.
     *
     * @param additive - Whether the output is additive.
     * @param head - The input.
     * @returns The output after settling.
     */
    const animated = (additive: boolean, head: number) => {
      const setting = rig.settings[0]!;
      const sim = new PhysicsSimulation(
        { ...rig, settings: [{ ...setting, outputs: [{ ...setting.outputs[0]!, additive }] }] },
        params,
      );
      const values: Record<string, number> = { Head: head, Hair: 12 };
      for (let t = 0; t < 10; t += 1 / 60) {
        values['Hair'] = 12;
        sim.update(
          1 / 60,
          (id) => values[id] ?? 0,
          (id, v) => (values[id] = v),
        );
      }
      return values['Hair'] ?? NaN;
    };
    expect(animated(false, 0)).toBeCloseTo(0, 6);
    expect(animated(true, 0)).toBeCloseTo(12, 6);
    expect(animated(true, 30)).toBeCloseTo(2, 0);
  });
});

describe('PartSwitcher', () => {
  it('cross-fades between parts in a group', () => {
    const s = new PartSwitcher({
      fadeTime: 1,
      groups: [
        {
          entries: [
            { part: 'ArmA', linked: ['HandA'] },
            { part: 'ArmB', linked: [] },
          ],
        },
      ],
    });
    expect(s.opacityOf('ArmA', 0)).toBe(1);
    expect(s.opacityOf('HandA', 0)).toBe(1);
    expect(s.opacityOf('ArmB', 0)).toBe(0);
    expect(s.show('ArmB', 10)).toBe(true);
    expect(s.opacityOf('ArmA', 10.25)).toBeCloseTo(0.75);
    expect(s.opacityOf('ArmB', 10.25)).toBeCloseTo(0.25);
    expect(s.opacityOf('HandA', 11)).toBe(0);
    expect(s.shownParts()).toEqual(['ArmB']);
    expect(s.opacityOf('Other', 0)).toBe(1);
    expect(s.show('Other', 0)).toBe(false);
  });
});

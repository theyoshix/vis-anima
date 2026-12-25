import { describe, expect, it } from 'vitest';
import { Animator, BLINK_DURATION_MS } from './animator.js';

const params = [
  { id: 'ParamAngleX', name: 'Angle X', min: -30, max: 30, default: 0 },
  { id: 'ParamEyeLOpen', name: 'Eye L', min: 0, max: 1, default: 1 },
  { id: 'ParamBreath', name: 'Breath', min: 0, max: 1, default: 0 },
  { id: 'ParamMouthOpenY', name: 'Mouth', min: 0, max: 1, default: 0 },
];

describe('Animator', () => {
  it('eases set_parameters and clamps to range', () => {
    const a = new Animator(params, { idle: false });
    a.apply({ type: 'set_parameters', values: { ParamAngleX: 100 }, durationMs: 100 });
    a.update(50);
    expect(a.valueOf('ParamAngleX')).toBeCloseTo(15);
    a.update(100);
    expect(a.valueOf('ParamAngleX')).toBe(30);
  });

  it('maps look_at and set_mouth onto standard parameters', () => {
    const a = new Animator(params, { idle: false });
    a.apply({ type: 'look_at', x: -0.5, y: 0 });
    a.apply({ type: 'set_mouth', open: 0.8 });
    a.update(10_000);
    expect(a.valueOf('ParamAngleX')).toBe(-15);
    expect(a.valueOf('ParamMouthOpenY')).toBeCloseTo(0.8);
  });

  it('waves, cheers and shrugs with the arms', () => {
    const arms = [
      ...params,
      ...[
        'ParamArmLA',
        'ParamArmRA',
        'ParamForearmL',
        'ParamForearmR',
        'ParamHandL',
        'ParamHandR',
      ].map((id) => ({ id, name: id, min: -10, max: 10, default: 0 })),
    ];
    const a = new Animator(arms, { idle: false });
    a.update(0);
    expect(a.apply({ type: 'play_motion', name: 'wave' })).toBe(true);
    const hand: number[] = [];
    for (let t = 0; t <= 2400; t += 50) {
      a.update(t);
      if (t >= 500 && t <= 1700) hand.push(a.valueOf('ParamHandL'));
      if (t === 1000) {
        // The arm up and bent; the other arm still.
        expect(a.valueOf('ParamArmLA')).toBeCloseTo(10, 0);
        expect(a.valueOf('ParamForearmL')).toBeGreaterThan(7);
        expect(a.valueOf('ParamArmRA')).toBe(0);
      }
    }
    // The hand goes back and forth.
    expect(Math.max(...hand)).toBeGreaterThan(5);
    expect(Math.min(...hand)).toBeLessThan(-2);
    a.update(2500);
    expect(a.valueOf('ParamArmLA')).toBe(0);

    a.apply({ type: 'play_motion', name: 'cheer' });
    a.update(2500 + 600);
    expect(a.valueOf('ParamArmLA')).toBeCloseTo(10, 0);
    expect(a.valueOf('ParamArmRA')).toBeCloseTo(10, 0);

    a.update(5000);
    a.apply({ type: 'play_motion', name: 'shrug' });
    a.update(5000 + 600);
    expect(a.valueOf('ParamForearmL')).toBeGreaterThan(3);
    expect(a.valueOf('ParamForearmR')).toBeGreaterThan(3);
  });

  it('reports expressions and motions the model lacks as not handled', () => {
    const a = new Animator(params);
    expect(a.apply({ type: 'set_expression', name: 'happy' })).toBe(false);
    expect(a.apply({ type: 'play_motion', name: 'dance' })).toBe(false);
    expect(a.apply({ type: 'play_motion', name: 'nod' })).toBe(true); // built in
    // Built in, but it needs arms.
    expect(a.apply({ type: 'play_motion', name: 'wave' })).toBe(false);
  });

  it('plays built-in gestures on top of the current values', () => {
    const a = new Animator(params, { idle: false });
    a.apply({ type: 'look_at', x: 0.5, y: 0 });
    a.update(10_000);
    a.apply({ type: 'play_motion', name: 'shake' });
    a.update(10_160); // first turn of the shake: 0.4 of the half-range
    expect(a.valueOf('ParamAngleX')).toBeCloseTo(15 - 0.4 * 30);
    a.update(12_000); // over
    expect(a.valueOf('ParamAngleX')).toBe(15);
  });

  it('treats words such as calm as neutral when the model has no such face', () => {
    const a = new Animator(
      {
        parameters: params,
        expressions: [
          {
            name: 'happy',
            fadeIn: 0,
            fadeOut: 0,
            parameters: [{ id: 'ParamAngleX', value: 5, blend: 'add' }],
          },
        ],
      },
      { idle: false },
    );
    a.apply({ type: 'set_expression', name: 'happy' });
    a.update(100);
    expect(a.apply({ type: 'set_expression', name: 'calm' })).toBe(true);
    a.update(200);
    expect(a.valueOf('ParamAngleX')).toBe(0);
  });

  it('shrugs the shoulders, and leaves a model without them alone', () => {
    const shoulders = { id: 'ParamShoulderY', name: 'Shoulders', min: -10, max: 10, default: 0 };
    const a = new Animator([...params, shoulders], { idle: false });
    a.update(1000);
    a.apply({ type: 'play_motion', name: 'shrug' });
    a.update(1500); // held: 0.7 of the half-range
    expect(a.valueOf('ParamShoulderY')).toBeCloseTo(7);
    a.update(3000);
    expect(a.valueOf('ParamShoulderY')).toBe(0);
    const plain = new Animator(params, { idle: false });
    expect(plain.apply({ type: 'play_motion', name: 'bow' })).toBe(true);
    plain.update(500);
  });

  it('scales expressions by intensity', () => {
    const a = new Animator(
      {
        parameters: params,
        expressions: [
          {
            name: 'turn',
            fadeIn: 0,
            fadeOut: 0,
            parameters: [{ id: 'ParamAngleX', value: 20, blend: 'add' }],
          },
        ],
      },
      { idle: false },
    );
    a.apply({ type: 'set_expression', name: 'turn', intensity: 0.25 });
    a.update(100);
    expect(a.valueOf('ParamAngleX')).toBeCloseTo(5);
  });

  it('moves differently in each state, repeatably', () => {
    let seed = 1;
    /**
     * A small repeatable random source.
     *
     * @returns A number from 0 to 1.
     */
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const run = (state: 'idle' | 'thinking') => {
      seed = 1;
      const a = new Animator(
        [...params, { id: 'ParamEyeBallY', name: 'Eye Y', min: -1, max: 1, default: 0 }],
        { random },
      );
      a.setState(state);
      const eyes: number[] = [];
      for (let t = 0; t <= 4000; t += 16) {
        a.update(t);
        eyes.push(a.valueOf('ParamEyeBallY'));
      }
      return eyes;
    };
    const thinking = run('thinking');
    expect(run('thinking')).toEqual(thinking);
    const avg = (xs: number[]) => xs.slice(-60).reduce((s, x) => s + x, 0) / 60;
    expect(avg(thinking)).toBeGreaterThan(0.3); // looking up while thinking
    expect(Math.abs(avg(run('idle')))).toBeLessThan(0.3);
  });

  it('layers motions, expressions and lip-sync over the base values', () => {
    const a = new Animator(
      {
        parameters: params,
        expressions: [
          {
            name: 'Happy',
            fadeIn: 0,
            fadeOut: 0,
            parameters: [{ id: 'ParamAngleX', value: 5, blend: 'add' }],
          },
        ],
        motions: [
          {
            name: 'wave',
            group: 'Idle',
            duration: 1,
            loop: false,
            fadeIn: 0,
            fadeOut: 0,
            curves: [
              {
                target: 'parameter',
                id: 'ParamAngleX',
                start: { time: 0, value: 0 },
                segments: [{ type: 'linear', end: { time: 1, value: 20 } }],
              },
              {
                target: 'partOpacity',
                id: 'PartArm',
                start: { time: 0, value: 0 },
                segments: [],
              },
            ],
            events: [],
          },
        ],
      },
      { idle: false },
    );
    a.update(1000);
    expect(a.apply({ type: 'play_motion', name: 'wave' })).toBe(true);
    expect(a.apply({ type: 'set_expression', name: 'happy' })).toBe(true);
    a.setLipSync(0.5);
    a.update(1500);
    expect(a.valueOf('ParamAngleX')).toBeCloseTo(15); // motion 10, then expression +5
    expect(a.partOpacity('PartArm')).toBe(0);
    expect(a.valueOf('ParamMouthOpenY')).toBeCloseTo(0.5);
    a.update(3000); // motion over
    expect(a.valueOf('ParamAngleX')).toBeCloseTo(5);
    expect(a.partOpacity('PartArm')).toBe(1);
    a.apply({ type: 'set_expression', name: 'neutral' });
    a.setLipSync(null);
    a.update(3100);
    expect(a.valueOf('ParamAngleX')).toBe(0);
    expect(a.valueOf('ParamMouthOpenY')).toBe(0);
  });

  it('falls back to a synonym expression the model has', () => {
    const a = new Animator(
      {
        parameters: params,
        expressions: [
          {
            name: 'Happy',
            fadeIn: 0,
            fadeOut: 0,
            parameters: [{ id: 'ParamAngleX', value: 5, blend: 'add' }],
          },
        ],
      },
      { idle: false },
    );
    expect(a.apply({ type: 'set_expression', name: 'joyful' })).toBe(true);
    a.update(100);
    expect(a.valueOf('ParamAngleX')).toBeCloseTo(5);
    expect(a.apply({ type: 'set_expression', name: 'furious-ish' })).toBe(false);
  });

  it('breathes and blinks when idle', () => {
    // The first draw sets the first blink at 2500 ms; the rest rule out
    // glances and early blinks.
    let first = true;
    const a = new Animator(params, {
      random: () => {
        const r = first ? 0 : 0.99;
        first = false;
        return r;
      },
    });
    a.update(1750);
    expect(a.valueOf('ParamBreath')).toBeCloseTo(1);
    a.update(2500 + BLINK_DURATION_MS / 2);
    expect(a.valueOf('ParamEyeLOpen')).toBeCloseTo(0);
    a.update(2500 + BLINK_DURATION_MS + 10);
    expect(a.valueOf('ParamEyeLOpen')).toBe(1);
  });
});

describe('Animator ear twitches', () => {
  const ears = [
    { id: 'ParamEarL', name: 'Ear L', min: 0, max: 1, default: 0 },
    { id: 'ParamEarR', name: 'Ear R', min: 0, max: 1, default: 0 },
  ];

  it('flicks an ear now and then while idle, and returns it to rest', () => {
    let n = 0;
    const a = new Animator(ears, { random: () => (n++ * 0.37) % 1 });
    let peak = 0;
    let twitches = 0;
    let up = false;
    for (let t = 0; t < 30_000; t += 16) {
      a.update(t);
      const v = Math.max(a.valueOf('ParamEarL'), a.valueOf('ParamEarR'));
      peak = Math.max(peak, v);
      if (v > 0.5 && !up) twitches++;
      up = v > 0.5;
    }
    expect(peak).toBeGreaterThan(0.9);
    expect(twitches).toBeGreaterThan(1);
    expect(twitches).toBeLessThan(15);
  });

  it('leaves ears alone when idle movement is off', () => {
    const a = new Animator(ears, { idle: false });
    for (let t = 0; t < 30_000; t += 50) a.update(t);
    expect(a.valueOf('ParamEarL')).toBe(0);
  });
});

describe('Animator tail wag', () => {
  it('wags ParamTailWag side to side, then rests', () => {
    const a = new Animator([{ id: 'ParamTailWag', name: 'Wag', min: -10, max: 10, default: 0 }], {
      idle: false,
    });
    a.update(0);
    expect(a.apply({ type: 'play_motion', name: 'wag' })).toBe(true);
    a.update(150);
    expect(a.valueOf('ParamTailWag')).toBeCloseTo(8);
    a.update(400);
    expect(a.valueOf('ParamTailWag')).toBeCloseTo(-8);
    a.update(3000);
    expect(a.valueOf('ParamTailWag')).toBe(0);
  });
});

describe('Animator contented wag', () => {
  const model = {
    parameters: [{ id: 'ParamTailWag', name: 'Wag', min: -10, max: 10, default: 0 }],
    expressions: [{ name: 'happy', fadeIn: 0, fadeOut: 0, parameters: [] }],
  };

  /**
   * The widest wag over a few seconds from a start time.
   *
   * @param a - The animator.
   * @param from - Start time in milliseconds.
   * @returns The largest absolute value of ParamTailWag.
   */
  function widest(a: Animator, from: number): number {
    let max = 0;
    for (let t = from; t < from + 3000; t += 16) {
      a.update(t);
      max = Math.max(max, Math.abs(a.valueOf('ParamTailWag')));
    }
    return max;
  }

  it('wags gently while happy, and stops after', () => {
    const a = new Animator(model);
    expect(widest(a, 0)).toBe(0);
    a.setExpression('happy');
    widest(a, 3000);
    const happy = widest(a, 6000);
    expect(happy).toBeGreaterThan(2);
    expect(happy).toBeLessThan(4);
    a.setExpression('neutral');
    widest(a, 9000);
    expect(widest(a, 12_000)).toBeLessThan(0.5);
  });
});

describe('Animator breathing and blinking by state', () => {
  const breath = [{ id: 'ParamBreath', name: 'Breath', min: 0, max: 1, default: 0 }];

  /**
   * Counts the breaths taken over a stretch of time.
   *
   * @param a - The animator.
   * @param from - Start, in milliseconds.
   * @param to - End, in milliseconds.
   * @returns Full breaths (peaks) seen.
   */
  function breaths(a: Animator, from: number, to: number): number {
    let peaks = 0;
    let prev = 0;
    let rising = false;
    for (let t = from; t < to; t += 16) {
      a.update(t);
      const v = a.valueOf('ParamBreath');
      if (rising && v < prev) peaks++;
      rising = v > prev;
      prev = v;
    }
    return peaks;
  }

  it('breathes more slowly while thinking than while talking, without jumps', () => {
    const thinking = new Animator(breath, { random: () => 0.5 });
    thinking.setState('thinking');
    breaths(thinking, 0, 10_000);
    const talking = new Animator(breath, { random: () => 0.5 });
    talking.setState('talking');
    breaths(talking, 0, 10_000);
    expect(breaths(thinking, 10_000, 55_000)).toBe(10);
    expect(breaths(talking, 10_000, 55_000)).toBe(15);

    // A change of pace carries on smoothly.
    let prev = thinking.valueOf('ParamBreath');
    thinking.setState('talking');
    for (let t = 55_000; t < 60_000; t += 16) {
      thinking.update(t);
      const v = thinking.valueOf('ParamBreath');
      expect(Math.abs(v - prev)).toBeLessThan(0.05);
      prev = v;
    }
  });
});

describe('Animator blinks with a change of face', () => {
  it('blinks soon after the expression changes', () => {
    let first = true;
    const a = new Animator(
      {
        parameters: params,
        expressions: [{ name: 'happy', fadeIn: 0, fadeOut: 0, parameters: [] }],
      },
      {
        // First blink not for 6 s; after that 0.4: below the face-blink
        // chance (0.5), above the glance chance, and eye moves stay small.
        random: () => {
          const r = first ? 0.999 : 0.4;
          first = false;
          return r;
        },
      },
    );
    a.update(1000);
    a.update(1016);
    expect(a.valueOf('ParamEyeLOpen')).toBe(1);
    a.setExpression('happy');
    a.update(1032);
    a.update(1032 + BLINK_DURATION_MS / 2);
    expect(a.valueOf('ParamEyeLOpen')).toBeLessThan(0.5);
  });
});

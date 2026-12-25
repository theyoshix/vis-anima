import { describe, expect, it } from 'vitest';
import { settlePose } from './snapshot.js';

const parameters = [
  { id: 'ParamAngleX', name: 'X', min: -30, max: 30, default: 0 },
  { id: 'ParamEyeBallY', name: 'Eye Y', min: -1, max: 1, default: 0 },
  { id: 'ParamEyeLOpen', name: 'Eye L', min: 0, max: 1, default: 1 },
  { id: 'ParamMouthOpenY', name: 'Mouth', min: 0, max: 1, default: 0 },
];
const model = {
  formatVersion: 1,
  canvas: { width: 100, height: 100, originX: 50, originY: 50, pixelsPerUnit: 100 },
  textures: [],
  parameters,
  parts: [],
  deformers: [],
  meshes: [],
  expressions: [
    {
      name: 'happy',
      fadeIn: 1,
      fadeOut: 1,
      parameters: [{ id: 'ParamAngleX', value: 20, blend: 'add' as const }],
    },
  ],
};

describe('settlePose', () => {
  it('is the same every time, without drift or blinking', () => {
    const values = (s: ReturnType<typeof settlePose>) => parameters.map((p) => s.valueOf(p.id));
    const rest = values(settlePose(model, {}));
    expect(rest).toEqual(values(settlePose(model, {})));
    expect(rest[0]).toBe(0);
    expect(rest[2]).toBe(1); // eyes open
  });

  it('takes a mood: its expression at mood strength, or a similar one', () => {
    expect(settlePose(model, { mood: 'happy' }).valueOf('ParamAngleX')).toBeCloseTo(14);
    expect(settlePose(model, { mood: 'joyful' }).valueOf('ParamAngleX')).toBeCloseTo(14);
    expect(settlePose(model, { mood: 'happy', intensity: 1 }).valueOf('ParamAngleX')).toBeCloseTo(
      20,
    );
    expect(settlePose(model, { mood: 'calm' }).valueOf('ParamAngleX')).toBe(0);
    // A state mood looks up and away to think.
    expect(settlePose(model, { mood: 'thinking' }).valueOf('ParamEyeBallY')).toBeGreaterThan(0.3);
  });

  it('applies the expression at full fade, with strength, plus state, look and mouth', () => {
    const s = settlePose(model, { expression: 'happy', intensity: 0.5, mouth: 0.4 });
    expect(s.valueOf('ParamAngleX')).toBeCloseTo(10);
    expect(s.valueOf('ParamMouthOpenY')).toBeCloseTo(0.4);
    expect(settlePose(model, { state: 'thinking' }).valueOf('ParamEyeBallY')).toBeGreaterThan(0.5);
    expect(settlePose(model, { look: { x: -1, y: 0 } }).valueOf('ParamAngleX')).toBeLessThan(-25);
  });
});

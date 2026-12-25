import { describe, expect, it } from 'vitest';
import { blendFloatArrays, computeKeyformWeights, locateBetweenKeys } from './keyform.js';
import { constrainParameterValue } from './parameter.js';

describe('locateBetweenKeys', () => {
  it('holds values outside the key range', () => {
    expect(locateBetweenKeys([-30, 0, 30], -99)).toEqual({ lower: 0, t: 0 });
    expect(locateBetweenKeys([-30, 0, 30], 99)).toEqual({ lower: 2, t: 0 });
  });
  it('interpolates between keys', () => {
    expect(locateBetweenKeys([-30, 0, 30], 15)).toEqual({ lower: 1, t: 0.5 });
  });
});

describe('computeKeyformWeights', () => {
  it('returns the single form when unbound', () => {
    expect(computeKeyformWeights({ parameters: [], keys: [] }, () => 0)).toEqual([
      { index: 0, weight: 1 },
    ]);
  });

  it('blends across two parameters with the first varying fastest', () => {
    const values: Record<string, number> = { x: 15, y: 0.25 };
    const weights = computeKeyformWeights(
      {
        parameters: ['x', 'y'],
        keys: [
          [-30, 0, 30],
          [0, 1],
        ],
      },
      (id) => values[id] ?? 0,
    );
    expect(weights).toEqual([
      { index: 1, weight: 0.375 },
      { index: 4, weight: 0.125 },
      { index: 2, weight: 0.375 },
      { index: 5, weight: 0.125 },
    ]);
    expect(weights.reduce((s, w) => s + w.weight, 0)).toBeCloseTo(1);
  });
});

describe('blendFloatArrays', () => {
  it('mixes arrays by weight', () => {
    const out = blendFloatArrays(
      [new Float32Array([0, 0]), new Float32Array([10, 20])],
      [
        { index: 0, weight: 0.5 },
        { index: 1, weight: 0.5 },
      ],
    );
    expect(Array.from(out)).toEqual([5, 10]);
  });
});

describe('constrainParameterValue', () => {
  const base = { id: 'a', name: 'A', min: -30, max: 30, default: 0 };
  it('clamps', () => expect(constrainParameterValue(base, 50)).toBe(30));
  it('wraps repeating parameters', () =>
    expect(constrainParameterValue({ ...base, min: 0, max: 360, repeat: true }, 370)).toBe(10));
});

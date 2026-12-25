import type { KeyformGrid } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import {
  activeFormIndex,
  addKey,
  formIndexFor,
  formParameterValues,
  keyIndicesOf,
  removeKey,
  sampleForm,
  setForm,
} from './grid.js';

interface Form {
  v: number;
  p: Float32Array;
}

const f = (v: number): Form => ({ v, p: new Float32Array([v, v * 2]) });

const flat: KeyformGrid<Form> = { parameters: [], keys: [], forms: [f(0)] };

describe('form indexing', () => {
  it('converts between key indices and form index, first parameter fastest', () => {
    const keys = [
      [0, 1, 2],
      [0, 1],
    ];
    expect(formIndexFor(keys, [2, 1])).toBe(5);
    expect(keyIndicesOf(keys, 5)).toEqual([2, 1]);
    expect(keyIndicesOf(keys, 1)).toEqual([1, 0]);
  });

  it('finds the active form only when every parameter sits on a key', () => {
    const grid = {
      parameters: ['a', 'b'],
      keys: [
        [-1, 0, 1],
        [0, 1],
      ],
    };
    const values: Record<string, number> = { a: 1, b: 1 };
    expect(activeFormIndex(grid, (id) => values[id] ?? 0)).toBe(5);
    values.a = 0.5;
    expect(activeFormIndex(grid, (id) => values[id] ?? 0)).toBeNull();
    expect(activeFormIndex(flat, () => 0)).toBe(0);
  });

  it('reports the parameter values of a form', () => {
    const grid = {
      parameters: ['a', 'b'],
      keys: [
        [-1, 0, 1],
        [0, 1],
      ],
    };
    expect([...formParameterValues(grid, 4)]).toEqual([
      ['a', 0],
      ['b', 1],
    ]);
  });
});

describe('addKey', () => {
  it('binds an unbound parameter without changing forms', () => {
    const g = addKey(flat, 'a', 0);
    expect(g.parameters).toEqual(['a']);
    expect(g.keys).toEqual([[0]]);
    expect(g.forms).toEqual(flat.forms);
  });

  it('interpolates new forms between neighbours and keeps old forms', () => {
    let g = addKey(flat, 'a', 0);
    g = addKey(g, 'a', 10);
    g = setForm(g, 1, f(10));
    const withMid = addKey(g, 'a', 5);
    expect(withMid.keys).toEqual([[0, 5, 10]]);
    expect(withMid.forms[0]).toBe(g.forms[0]);
    expect(withMid.forms[2]).toBe(g.forms[1]);
    expect(withMid.forms[1]?.v).toBeCloseTo(5);
    expect(Array.from(withMid.forms[1]?.p ?? [])).toEqual([5, 10]);
  });

  it('holds the end form when a key is added beyond the range', () => {
    let g = addKey(addKey(flat, 'a', 0), 'a', 10);
    g = setForm(g, 1, f(10));
    const out = addKey(g, 'a', 20);
    expect(out.forms[2]?.v).toBe(10);
  });

  it('works on two-dimensional grids', () => {
    let g = addKey(addKey(flat, 'a', 0), 'a', 1);
    g = setForm(g, 1, f(1));
    g = addKey(addKey(g, 'b', 0), 'b', 1);
    expect(g.forms).toHaveLength(4);
    g = setForm(g, 3, f(3));
    const out = addKey(g, 'b', 0.5);
    expect(out.forms).toHaveLength(6);
    // Middle row, second column: halfway between form 1 (v=1) and form 3 (v=3).
    expect(out.forms[3]?.v).toBeCloseTo(2);
  });

  it('returns the same grid for an existing key', () => {
    const g = addKey(flat, 'a', 0);
    expect(addKey(g, 'a', 0)).toBe(g);
  });
});

describe('removeKey', () => {
  it('removes one slice of forms', () => {
    let g = addKey(addKey(addKey(flat, 'a', 0), 'a', 1), 'a', 2);
    g = setForm(setForm(g, 1, f(1)), 2, f(2));
    const out = removeKey(g, 'a', 1);
    expect(out.keys).toEqual([[0, 2]]);
    expect(out.forms.map((x) => x.v)).toEqual([0, 2]);
  });

  it('unbinds the parameter when its last key goes', () => {
    const g = addKey(flat, 'a', 3);
    const out = removeKey(g, 'a', 3);
    expect(out.parameters).toEqual([]);
    expect(out.forms).toHaveLength(1);
  });
});

describe('sampleForm', () => {
  it('blends numbers, arrays and keeps flags from the heaviest form', () => {
    const grid: KeyformGrid<Form & { flag: boolean }> = {
      parameters: ['a'],
      keys: [[0, 1]],
      forms: [
        { ...f(0), flag: true },
        { ...f(4), flag: false },
      ],
    };
    const s = sampleForm(grid, () => 0.25);
    expect(s.v).toBeCloseTo(1);
    expect(s.flag).toBe(true);
  });
});

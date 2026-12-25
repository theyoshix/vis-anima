import type { ParameterDef } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import { groupLabel, groupParameters } from './parameters.js';

/**
 * A parameter in a group.
 *
 * @param id - Parameter id.
 * @param group - Group id, if any.
 * @returns The parameter.
 */
function def(id: string, group?: string): ParameterDef {
  return { id, name: id, min: 0, max: 1, default: 0, ...(group ? { group } : {}) };
}

describe('groupParameters', () => {
  it('lists ungrouped parameters first, then groups in order of appearance', () => {
    const groups = groupParameters([
      def('A', 'Head'),
      def('B'),
      def('C', 'Eyes'),
      def('D', 'Head'),
    ]);
    expect(groups.map(([g, list]) => [g, list.map((p) => p.id)])).toEqual([
      [null, ['B']],
      ['Head', ['A', 'D']],
      ['Eyes', ['C']],
    ]);
  });

  it('leaves out an empty ungrouped section', () => {
    expect(groupParameters([def('A', 'Head')]).map(([g]) => g)).toEqual(['Head']);
  });
});

describe('groupLabel', () => {
  it('reads imported group ids and plain names alike', () => {
    expect(groupLabel('ParamGroupEyes')).toBe('Eyes');
    expect(groupLabel('ParamGroupHairBack')).toBe('Hair Back');
    expect(groupLabel('Accessories')).toBe('Accessories');
  });
});

import { describe, expect, it } from 'vitest';
import { testModel } from '../editing/test-fixtures.js';
import { partOptions } from './PerformView.js';

describe('Perform helpers', () => {
  it('lists part switching options with part names', () => {
    const model = {
      ...testModel(),
      parts: [
        {
          id: 'A',
          name: 'Arm up',
          parent: null,
          keyforms: { parameters: [], keys: [], forms: [] },
        },
      ],
      partSwitching: {
        fadeTime: 0.5,
        groups: [
          {
            entries: [
              { part: 'A', linked: [] },
              { part: 'B', linked: [] },
            ],
          },
        ],
      },
    };
    expect(partOptions(model)).toEqual([
      [
        { id: 'A', label: 'Arm up' },
        { id: 'B', label: 'B' },
      ],
    ]);
  });
});

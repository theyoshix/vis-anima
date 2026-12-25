import { describe, expect, it } from 'vitest';
import { testModel } from '../editing/test-fixtures.js';
import { lookAtPointer, partOptions } from './PreviewPanel.js';

describe('Preview helpers', () => {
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

  it('maps the pointer to a look_at target', () => {
    const rect = { left: 100, top: 0, width: 200, height: 100 };
    expect(lookAtPointer(rect, 300, 0)).toEqual({ type: 'look_at', x: 1, y: 1 });
    expect(lookAtPointer(rect, 200, 50)).toEqual({ type: 'look_at', x: 0, y: 0 });
    expect(lookAtPointer(rect, 0, 500)).toEqual({ type: 'look_at', x: -1, y: -1 });
  });
});

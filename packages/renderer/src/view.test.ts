import { describe, expect, it } from 'vitest';
import { fitCanvas, viewForRegion } from './view.js';

describe('viewForRegion', () => {
  it('maps the region onto the viewport edges', () => {
    const canvas = { width: 1000, height: 2000, originX: 500, originY: 0, pixelsPerUnit: 100 };
    const region = { x: -1, y: 0.5, width: 2, height: 2 };
    const t = fitCanvas(canvas, 200, 200, viewForRegion(canvas, region, 200, 200));
    expect(-1 * t.scaleX + t.offsetX).toBeCloseTo(-1); // left edge to the left of clip space
    expect(1 * t.scaleX + t.offsetX).toBeCloseTo(1);
    expect(0.5 * t.scaleY + t.offsetY).toBeCloseTo(1); // top edge (y down) to the top
    expect(2.5 * t.scaleY + t.offsetY).toBeCloseTo(-1);
  });
});

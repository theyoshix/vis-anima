import { describe, expect, it } from 'vitest';
import { gazeTowards } from './gaze.js';

describe('gazeTowards', () => {
  const box = { left: 100, top: 100, width: 200, height: 400 };

  it('looks ahead at the eyes and towards points around them', () => {
    // Eyes at x 200, y 100 + 0.3 * 400 = 220.
    const ahead = gazeTowards(box, { x: 200, y: 220 });
    expect(ahead.x).toBeCloseTo(0);
    expect(ahead.y).toBeCloseTo(0);
    const right = gazeTowards(box, { x: 400, y: 220 });
    expect(right.x).toBeGreaterThan(0.4);
    expect(gazeTowards(box, { x: 200, y: 600 }).y).toBeLessThan(-0.6); // below: down
  });

  it('never goes past the limits, but keeps far points apart', () => {
    const far = gazeTowards(box, { x: 5000, y: -5000 });
    expect(far.x).toBeLessThanOrEqual(1);
    expect(far.y).toBeLessThanOrEqual(1);
    const a = gazeTowards(box, { x: 700, y: 220 }).x;
    const b = gazeTowards(box, { x: 900, y: 220 }).x;
    expect(b).toBeGreaterThan(a);
  });
});

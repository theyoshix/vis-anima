import { describe, expect, it } from 'vitest';
import { addMasks, meshesClippedBy, removeMask, setInvertMask, setMasks } from './masks.js';
import { squareMesh, testModel } from './test-fixtures.js';

/**
 * The test model with a third mesh, so one mesh can have two masks.
 *
 * @returns The model.
 */
function model() {
  const m = testModel();
  return { ...m, meshes: [...m.meshes, squareMesh('Blush', 0, 0, 0.5)] };
}

/**
 * A mesh's masks and inversion.
 *
 * @param m - The model.
 * @param id - Mesh id.
 * @returns Its clipping settings.
 */
const clip = (m: ReturnType<typeof model>, id: string) => {
  const mesh = m.meshes.find((x) => x.id === id);
  return { masks: mesh?.masks, invert: mesh?.invertMask };
};

describe('clipping masks', () => {
  it('adds masks without duplicates and lists what a mask clips', () => {
    let m = addMasks(model(), 'Blush', ['Face']);
    m = addMasks(m, 'Blush', ['Face', 'Body']);
    expect(clip(m, 'Blush').masks).toEqual(['Face', 'Body']);
    expect(meshesClippedBy(m, 'Face')).toEqual(['Blush']);
    expect(meshesClippedBy(m, 'Blush')).toEqual([]);
  });

  it('refuses a mesh as its own mask, and anything that is not a mesh', () => {
    expect(() => setMasks(model(), 'Face', ['Face'])).toThrow(/itself/);
    expect(() => setMasks(model(), 'Face', ['Nope'])).toThrow(/art meshes/);
  });

  it('inverts, and forgets the inversion when the last mask goes', () => {
    let m = setInvertMask(addMasks(model(), 'Blush', ['Face', 'Body']), 'Blush', true);
    expect(clip(m, 'Blush').invert).toBe(true);
    m = removeMask(m, 'Blush', 'Face');
    expect(clip(m, 'Blush')).toEqual({ masks: ['Body'], invert: true });
    m = removeMask(m, 'Blush', 'Body');
    expect(clip(m, 'Blush')).toEqual({ masks: [], invert: false });
  });
});

import { describe, expect, it } from 'vitest';
import { addGlue, deleteGlue, findGluePairs, gluesOf, repairGlue, updateGlue } from './glue.js';
import { removeVertices } from './mesh-mode.js';
import { squareMesh, testModel } from './test-fixtures.js';

// The test model's Face square sits on top of its Body square: Face's
// bottom corners (vertices 2 and 3) touch Body's top corners (0 and 1).

/**
 * Glue pairs as sorted "first-second" strings, so their order does not matter.
 *
 * @param pairs - Flat pairs.
 * @returns The pairs.
 */
function pairsOf(pairs: ArrayLike<number>): string[] {
  const out: string[] = [];
  for (let k = 0; k * 2 + 1 < pairs.length; k++) out.push(`${pairs[k * 2]}-${pairs[k * 2 + 1]}`);
  return out.sort();
}

describe('glue', () => {
  it('pairs the outline vertices that meet', () => {
    expect(pairsOf(findGluePairs(testModel(), 'Face', 'Body', 8))).toEqual(['2-0', '3-1']);
  });

  it('creates glue that holds firmly and meets halfway', () => {
    const { model, id } = addGlue(testModel(), 'Face', 'Body', 8);
    const glue = gluesOf(model, 'Body')[0]!;
    expect(glue.id).toBe(id);
    expect(glue.name).toBe('Face + Body');
    expect([...glue.weights]).toEqual([0.5, 0.5]);
    expect(glue.intensity).toBe(1);
  });

  it('refuses meshes that are apart, already glued, or the same', () => {
    const apart = { ...testModel() };
    apart.meshes = [apart.meshes[0]!, squareMesh('Body', 2, 2, 1)];
    expect(() => addGlue(apart, 'Face', 'Body', 8)).toThrow(/within 8 px/);
    const { model } = addGlue(testModel(), 'Face', 'Body', 8);
    expect(() => addGlue(model, 'Body', 'Face', 8)).toThrow(/already glued/);
    expect(() => addGlue(model, 'Face', 'Face', 8)).toThrow(/two different/);
  });

  it('changes strength and meeting point within 0 to 1, and deletes', () => {
    const { model, id } = addGlue(testModel(), 'Face', 'Body', 8);
    const changed = updateGlue(model, id, { intensity: 2, weight: 0.25 });
    expect(changed.glue![0]!.intensity).toBe(1);
    expect([...changed.glue![0]!.weights]).toEqual([0.25, 0.25]);
    expect(repairGlue(changed, id, 8).glue![0]!.weights[0]).toBe(0.25);
    expect(deleteGlue(changed, id).glue).toEqual([]);
  });

  it('follows a mesh whose vertices were renumbered by deleting one', () => {
    const { model } = addGlue(testModel(), 'Face', 'Body', 8);
    // Deleting Face's top-left corner renumbers its bottom corners to 1 and 2.
    const edited = removeVertices(model, 'Face', [0], [100, 100]);
    expect(pairsOf(edited.glue![0]!.pairs)).toEqual(['1-0', '2-1']);
    // Deleting a glued corner drops its pair.
    const fewer = removeVertices(model, 'Face', [2], [100, 100]);
    expect(pairsOf(fewer.glue![0]!.pairs)).toEqual(['2-1']);
  });
});

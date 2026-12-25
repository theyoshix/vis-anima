import type { Pose, PosedMesh } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import { blendState, planDraws } from './webgpu.js';

/** A posed mesh with just the fields draw planning reads. */
function posed(id: string, masks: string[] = [], invertMask = false): PosedMesh {
  return { mesh: { id, masks, invertMask } } as unknown as PosedMesh;
}

describe('planDraws', () => {
  it('draws masks before each masked mesh, with its own stencil value', () => {
    const mask = posed('M');
    const meshes = [mask, posed('A', ['M']), posed('B'), posed('C', ['M'], true)];
    const pose: Pose = { meshes, byId: new Map(meshes.map((m) => [m.mesh.id, m])) };
    expect(planDraws(pose).map((o) => [o.posed.mesh.id, o.stencil, o.ref])).toEqual([
      ['M', 'none', 0],
      ['M', 'write', 1],
      ['A', 'equal', 1],
      ['B', 'none', 0],
      ['M', 'write', 2],
      ['C', 'notEqual', 2],
    ]);
  });

  it('starts a new pass when the 255 stencil values run out', () => {
    const mask = posed('M');
    const masked = Array.from({ length: 256 }, (_, i) => posed(`A${i}`, ['M']));
    const pose: Pose = {
      meshes: masked,
      byId: new Map([mask, ...masked].map((m) => [m.mesh.id, m])),
    };
    const ops = planDraws(pose);
    expect(ops.filter((o) => o.newPass)).toHaveLength(1);
    const first = ops.findIndex((o) => o.newPass);
    expect(ops[first]).toMatchObject({ stencil: 'write', ref: 1 });
    expect(ops[first - 1]).toMatchObject({ stencil: 'equal', ref: 255 });
  });
});

describe('blendState', () => {
  it('matches the WebGL2 blend functions', () => {
    expect(blendState('additive').color).toEqual({ srcFactor: 'one', dstFactor: 'one' });
    expect(blendState('multiply').color).toEqual({
      srcFactor: 'dst',
      dstFactor: 'one-minus-src-alpha',
    });
    expect(blendState('normal').alpha).toEqual({
      srcFactor: 'one',
      dstFactor: 'one-minus-src-alpha',
    });
  });
});

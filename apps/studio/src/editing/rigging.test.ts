import { createPoseEvaluator, type Model, type WarpDeformer } from '@vis-anima/core';
import { describe, expect, it } from 'vitest';
import {
  createRotationDeformer,
  createWarpDeformer,
  deleteDeformer,
  HierarchyError,
  reparent,
  resizeWarpLattice,
} from './deformers.js';
import { activeFormIndex } from './grid.js';
import {
  dragPoints,
  formPoints,
  setFormPoints,
  setRotationForm,
  sweptAngle,
} from './keyform-edit.js';
import { addObjectKey, findObject, removeObjectKey } from './objects.js';
import { invertPoint, poseRig, spaceTransform } from './rig-pose.js';
import { testModel } from './test-fixtures.js';

/** Poses every mesh with the given parameter values. */
function posed(model: Model, values: Record<string, number> = {}): Map<string, number[]> {
  const pose = createPoseEvaluator(model).evaluate((id) => values[id] ?? 0);
  return new Map([...pose.byId].map(([id, m]) => [id, Array.from(m.positions)]));
}

function expectSamePose(a: Map<string, number[]>, b: Map<string, number[]>): void {
  for (const [id, pts] of a) {
    const other = b.get(id) ?? [];
    pts.forEach((v, i) => expect(other[i]).toBeCloseTo(v, 4));
  }
}

describe('createWarpDeformer', () => {
  it('wraps meshes without changing how they look', () => {
    const model = testModel();
    const before = posed(model);
    const { model: next, id } = createWarpDeformer(model, {
      children: ['Face'],
      rows: 3,
      columns: 3,
    });
    const warp = next.deformers.find((d) => d.id === id) as WarpDeformer;
    expect(warp.kind).toBe('warp');
    expect(warp.keyforms.forms[0]?.points).toHaveLength(32);
    expect(next.meshes.find((m) => m.id === 'Face')?.parentDeformer).toBe(id);
    const local = next.meshes[0]?.keyforms.forms[0]?.positions ?? [];
    for (const v of local) {
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThan(1);
    }
    expectSamePose(before, posed(next));
  });

  it('nests inside the children’s existing parent', () => {
    const outer = createWarpDeformer(testModel(), { children: ['Face', 'Body'] });
    const inner = createWarpDeformer(outer.model, { children: ['Face'] });
    expect(inner.model.deformers.find((d) => d.id === inner.id)?.parentDeformer).toBe(outer.id);
    expectSamePose(posed(outer.model), posed(inner.model));
  });

  it('rejects an empty selection', () => {
    expect(() => createWarpDeformer(testModel(), { children: [] })).toThrow(HierarchyError);
  });
});

describe('createRotationDeformer and reparent', () => {
  it('keeps the look when meshes move into a rotation deformer', () => {
    const model = testModel();
    const { model: next, id } = createRotationDeformer(model, { children: ['Face'] });
    expect(findObject(next, id)?.kind).toBe('rotation');
    expectSamePose(posed(model), posed(next));
  });

  it('keeps the look when moving between bent deformers', () => {
    const a = createWarpDeformer(testModel(), { children: ['Face'] });
    // Bend the warp's lattice so the conversion is not a plain scale.
    const warp = a.model.deformers.find((d) => d.id === a.id) as WarpDeformer;
    const pts = warp.keyforms.forms[0]?.points.slice() as Float32Array;
    pts[14] = (pts[14] as number) + 0.1;
    pts[15] = (pts[15] as number) - 0.05;
    const bent = setFormPoints(a.model, a.id, 0, pts);
    const before = posed(bent);
    const moved = reparent(bent, 'Body', a.id);
    expectSamePose(before, posed(moved));
    const back = reparent(moved, 'Body', null);
    expectSamePose(before, posed(back));
  });

  it('keeps a rotation deformer’s angle when it moves', () => {
    const r = createRotationDeformer(testModel(), { children: ['Face'] });
    const turned = setRotationForm(r.model, r.id, 0, { angle: 20 });
    const w = createWarpDeformer(turned, { children: ['Body'] });
    const before = posed(w.model);
    const moved = reparent(w.model, r.id, w.id);
    expectSamePose(before, posed(moved));
  });

  it('keeps the look for rotations nested in rotations, and in rotations inside warps', () => {
    for (const outer of ['rotation', 'warp'] as const) {
      const base = testModel();
      const o =
        outer === 'rotation'
          ? createRotationDeformer(base, { children: ['Face', 'Body'], origin: [0.3, 0.8] })
          : createWarpDeformer(base, { children: ['Face', 'Body'] });
      // Turn and scale the outer deformer so nesting is not a no-op.
      const turned =
        outer === 'rotation' ? setRotationForm(o.model, o.id, 0, { angle: 25, scale: 2 }) : o.model;
      const before = posed(turned);
      const mid = createRotationDeformer(turned, { children: ['Face'] });
      expectSamePose(before, posed(mid.model));
      const inner = createRotationDeformer(mid.model, { children: ['Face'], origin: [0.1, -0.2] });
      expectSamePose(before, posed(inner.model));
      // And out again, through every level.
      expectSamePose(before, posed(reparent(inner.model, 'Face', null)));
    }
  });

  it('carries an outer rotation’s scale and angle to nested rotations', () => {
    const outer = createRotationDeformer(testModel(), { children: ['Face'], origin: [0, 0] });
    const inner = createRotationDeformer(outer.model, { children: ['Face'], origin: [0, 0] });
    const at = (scale: number, angle: number, innerAngle: number) => {
      let m = setRotationForm(inner.model, outer.id, 0, { scale, angle });
      m = setRotationForm(m, inner.id, 0, { angle: innerAngle });
      return posed(m).get('Face') as number[];
    };
    const rest = at(1, 0, 0);
    // Doubling the outer scale doubles the nested mesh around the shared pivot.
    at(2, 0, 0).forEach((v, i) => expect(v).toBeCloseTo((rest[i] as number) * 2, 4));
    // 30 degrees outside plus 60 inside is a quarter turn: (x, y) -> (-y, x) on a y-down canvas.
    const quarter = at(1, 30, 60);
    for (let i = 0; i < rest.length; i += 2) {
      expect(quarter[i]).toBeCloseTo(-(rest[i + 1] as number), 4);
      expect(quarter[i + 1]).toBeCloseTo(rest[i] as number, 4);
    }
  });

  it('refuses to put a deformer inside itself', () => {
    const outer = createWarpDeformer(testModel(), { children: ['Face'] });
    const inner = createWarpDeformer(outer.model, { children: ['Face'] });
    expect(() => reparent(inner.model, outer.id, inner.id)).toThrow(HierarchyError);
  });

  it('deleting a deformer hands its children to its parent', () => {
    const model = testModel();
    const w = createWarpDeformer(model, { children: ['Face', 'Body'] });
    const out = deleteDeformer(w.model, w.id);
    expect(out.deformers).toHaveLength(0);
    expect(out.meshes.every((m) => m.parentDeformer === null)).toBe(true);
    expectSamePose(posed(model), posed(out));
  });

  it('resizes a lattice keeping a regular grid intact', () => {
    const w = createWarpDeformer(testModel(), { children: ['Face'], rows: 2, columns: 2 });
    const before = posed(w.model);
    const out = resizeWarpLattice(w.model, w.id, 4, 3);
    const d = out.deformers[0] as WarpDeformer;
    expect([d.rows, d.columns]).toEqual([4, 3]);
    expectSamePose(before, posed(out));
  });
});

describe('rigging a head turn', () => {
  it('adds keys, edits one keyform and interpolates between them', () => {
    const w = createWarpDeformer(testModel(), { children: ['Face'], rows: 2, columns: 2 });
    let model = addObjectKey(w.model, w.id, 'ParamAngleX', -30);
    model = addObjectKey(model, w.id, 'ParamAngleX', 0);
    model = addObjectKey(model, w.id, 'ParamAngleX', 30);
    const warp = findObject(model, w.id);
    if (!warp) throw new Error('missing');
    const values: Record<string, number> = { ParamAngleX: 30 };
    const valueOf = (id: string) => values[id] ?? 0;
    const formIndex = activeFormIndex(warp.object.keyforms, valueOf);
    expect(formIndex).toBe(2);

    // Drag every lattice point 0.2 units right on the canvas.
    const pose = poseRig(model, valueOf);
    const pts = formPoints(warp, 2);
    const drag = {
      indices: [...Array(pts.length / 2).keys()],
      startLocal: pts,
      startCanvas: pose.lattices.get(w.id) as Float32Array,
      parent: spaceTransform(pose, null),
    };
    model = setFormPoints(model, w.id, 2, dragPoints(drag, 0.2, 0));

    const rest = posed(model, { ParamAngleX: 0 }).get('Face') ?? [];
    const right = posed(model, { ParamAngleX: 30 }).get('Face') ?? [];
    const half = posed(model, { ParamAngleX: 15 }).get('Face') ?? [];
    expect((right[0] ?? 0) - (rest[0] ?? 0)).toBeCloseTo(0.2, 4);
    expect((half[0] ?? 0) - (rest[0] ?? 0)).toBeCloseTo(0.1, 4);

    model = removeObjectKey(model, w.id, 'ParamAngleX', 30);
    expect(findObject(model, w.id)?.object.keyforms.keys).toEqual([[-30, 0]]);
  });

  it('follows the pointer exactly inside a bent parent', () => {
    const w = createWarpDeformer(testModel(), { children: ['Face'], rows: 2, columns: 2 });
    const warp = w.model.deformers[0] as WarpDeformer;
    const pts = warp.keyforms.forms[0]?.points.slice() as Float32Array;
    pts[8] = (pts[8] as number) + 0.3; // centre point
    const model = setFormPoints(w.model, w.id, 0, pts);
    const pose = poseRig(model, () => 0);
    const parent = spaceTransform(pose, w.id);
    const mesh = findObject(model, 'Face');
    if (!mesh) throw new Error('missing');
    const start = formPoints(mesh, 0);
    const out = dragPoints(
      {
        indices: [0],
        startLocal: start,
        startCanvas: pose.meshes.get('Face') as Float32Array,
        parent,
      },
      0.05,
      0.07,
    );
    const [x, y] = parent(out[0] as number, out[1] as number);
    const canvas = pose.meshes.get('Face') as Float32Array;
    expect(x).toBeCloseTo((canvas[0] as number) + 0.05, 5);
    expect(y).toBeCloseTo((canvas[1] as number) + 0.07, 5);
  });
});

describe('helpers', () => {
  it('measures swept angles on a y-down canvas', () => {
    expect(sweptAngle([0, 0], [1, 0], [0, 1])).toBeCloseTo(90);
    expect(sweptAngle([0, 0], [0, 1], [1, 0])).toBeCloseTo(-90);
  });

  it('inverts a rotation exactly', () => {
    const r = createRotationDeformer(testModel(), { children: ['Face'], origin: [0, 0] });
    const model = setRotationForm(r.model, r.id, 0, { angle: 30, scale: 2 });
    const t = spaceTransform(
      poseRig(model, () => 0),
      r.id,
    );
    const [x, y] = invertPoint(t, t(0.3, -0.4), [0, 0]);
    expect(x).toBeCloseTo(0.3, 6);
    expect(y).toBeCloseTo(-0.4, 6);
  });
});

import { describe, expect, it } from 'vitest';
import type {
  ArtMesh,
  Model,
  RotationDeformer,
  RotationDeformerForm,
  WarpDeformer,
} from './model.js';
import {
  createPoseEvaluator,
  createWarpTransform,
  posePartOpacities,
  sortDeformersParentsFirst,
} from './pose.js';

const single = <T>(form: T) => ({ parameters: [], keys: [], forms: [form] });

/** A 1x1 warp whose lattice is the square (0,0)-(2,2), offset by ParamX. */
function warp(quadTransform: boolean): WarpDeformer {
  return {
    id: 'W',
    name: 'W',
    part: null,
    parentDeformer: null,
    kind: 'warp',
    rows: 1,
    columns: 1,
    quadTransform,
    keyforms: {
      parameters: ['ParamX'],
      keys: [[0, 1]],
      forms: [
        { points: new Float32Array([0, 0, 2, 0, 0, 2, 2, 2]), opacity: 1 },
        { points: new Float32Array([1, 0, 3, 0, 1, 2, 3, 2]), opacity: 0.5 },
      ],
    },
  };
}

function mesh(id: string, parent: string | null, drawOrder: number, positions: number[]): ArtMesh {
  return {
    id,
    name: id,
    part: null,
    parentDeformer: parent,
    texture: 0,
    uvs: new Float32Array(positions.length),
    indices: new Uint16Array([0, 1, 2]),
    blendMode: 'normal',
    masks: [],
    invertMask: false,
    culling: false,
    keyforms: single({ positions: new Float32Array(positions), opacity: 1, drawOrder }),
  };
}

function model(): Model {
  return {
    formatVersion: 1,
    canvas: { width: 100, height: 100, originX: 50, originY: 50, pixelsPerUnit: 100 },
    textures: [],
    parameters: [{ id: 'ParamX', name: 'X', min: 0, max: 1, default: 0 }],
    parts: [],
    deformers: [warp(true)],
    meshes: [
      mesh('Back', 'W', 500, [0.5, 0.5, 1, 0.5, 0.5, 1]),
      mesh('Front', null, 500, [0, 0, 1, 0, 0, 1]),
      mesh('Top', null, 400, [0, 0, 1, 0, 0, 1]),
    ],
  };
}

describe('createWarpTransform', () => {
  const points = new Float32Array([0, 0, 2, 0, 0, 4, 2, 4]);
  it('maps the unit square onto the lattice', () => {
    const t = createWarpTransform({ rows: 1, columns: 1, quadTransform: true }, points);
    expect(t(0.5, 0.5)).toEqual([1, 2]);
    expect(t(1, 1)).toEqual([2, 4]);
  });
  it('extrapolates outside the lattice', () => {
    const t = createWarpTransform({ rows: 1, columns: 1 }, points);
    expect(t(1.5, 0)).toEqual([3, 0]);
  });
});

describe('createPoseEvaluator', () => {
  it('moves warp children with the lattice and blends opacity', () => {
    const pose = createPoseEvaluator(model()).evaluate((id) => (id === 'ParamX' ? 0.5 : 0));
    const back = pose.byId.get('Back')!;
    expect(Array.from(back.positions)).toEqual([1.5, 1, 2.5, 1, 1.5, 2]);
    expect(back.opacity).toBeCloseTo(0.75);
  });

  it('sorts by draw order and keeps model order for ties', () => {
    const pose = createPoseEvaluator(model()).evaluate(() => 0);
    expect(pose.meshes.map((m) => m.mesh.id)).toEqual(['Top', 'Back', 'Front']);
  });
});

describe('sortDeformersParentsFirst', () => {
  it('puts parents before children', () => {
    const child = { ...warp(true), id: 'C', parentDeformer: 'W' };
    expect(sortDeformersParentsFirst([child, warp(true)]).map((d) => d.id)).toEqual(['W', 'C']);
  });
});

describe('draw order stability', () => {
  it('keeps equal draw orders equal while blending, so stacking never flips', () => {
    const m = model();
    m.meshes[1] = {
      ...m.meshes[1]!,
      keyforms: {
        parameters: ['ParamX'],
        keys: [[0, 1]],
        forms: [0, 1].map(() => ({ positions: new Float32Array(6), opacity: 1, drawOrder: 500 })),
      },
    };
    const evaluator = createPoseEvaluator(m);
    for (let i = 0; i <= 1000; i++) {
      const pose = evaluator.evaluate((id) => (id === 'ParamX' ? i / 1000 : 0));
      expect(pose.byId.get('Front')!.drawOrder).toBe(500);
      expect(pose.meshes.map((x) => x.mesh.id)).toEqual(['Top', 'Back', 'Front']);
    }
  });
});

describe('part opacity', () => {
  it('multiplies part keyform opacity, overrides and parent parts', () => {
    const part = (id: string, parent: string | null, opacity: number) => ({
      id,
      name: id,
      parent,
      keyforms: { parameters: [], keys: [], forms: [{ opacity, drawOrder: 500 }] },
    });
    const result = posePartOpacities(
      [part('Child', 'Root', 0.5), part('Root', null, 0.8)],
      () => 0,
      (id) => (id === 'Root' ? 0.5 : 1),
    );
    expect(result.get('Root')).toBeCloseTo(0.4);
    expect(result.get('Child')).toBeCloseTo(0.2);
  });
});

describe('rotation deformers', () => {
  /** A rotation deformer with one keyform. */
  function rotation(
    id: string,
    parent: string | null,
    form: Partial<RotationDeformerForm>,
    baseAngle = 0,
  ): RotationDeformer {
    return {
      id,
      name: id,
      part: null,
      parentDeformer: parent,
      kind: 'rotation',
      baseAngle,
      keyforms: single({
        originX: 0,
        originY: 0,
        angle: 0,
        scale: 1,
        opacity: 1,
        flipX: false,
        flipY: false,
        ...form,
      }),
    };
  }

  /** A 1x1 warp whose square lattice (side 2, top-left at x, y) is turned by `turn` degrees about its centre. */
  function turnedWarp(x: number, y: number, turn: number): WarpDeformer {
    const t = (turn * Math.PI) / 180;
    const cx = x + 1;
    const cy = y + 1;
    const corner = (dx: number, dy: number) => [
      cx + dx * Math.cos(t) - dy * Math.sin(t),
      cy + dx * Math.sin(t) + dy * Math.cos(t),
    ];
    return {
      id: 'W',
      name: 'W',
      part: null,
      parentDeformer: null,
      kind: 'warp',
      rows: 1,
      columns: 1,
      quadTransform: true,
      keyforms: single({
        points: new Float32Array([
          ...corner(-1, -1),
          ...corner(1, -1),
          ...corner(-1, 1),
          ...corner(1, 1),
        ]),
        opacity: 1,
      }),
    };
  }

  function poseOf(deformers: Model['deformers'], meshParent: string): number[] {
    const model: Model = {
      formatVersion: 1,
      canvas: { width: 100, height: 100, originX: 50, originY: 50, pixelsPerUnit: 100 },
      textures: [],
      parameters: [],
      parts: [],
      deformers,
      meshes: [mesh('M', meshParent, 500, [1, 0, 0, 1, 0, 0])],
    };
    return Array.from(
      createPoseEvaluator(model)
        .evaluate(() => 0)
        .byId.get('M')!.positions,
    );
  }

  it('rotates, scales and mirrors about the pivot on the canvas', () => {
    const p = poseOf(
      [rotation('R', null, { originX: 1, originY: 1, angle: 90, scale: 2, flipX: true })],
      'R',
    );
    // (1, 0) mirrored to (-1, 0), doubled to (-2, 0), turned a quarter (y down) to (0, -2), moved to the pivot.
    expect(p[0]).toBeCloseTo(1);
    expect(p[1]).toBeCloseTo(-1);
  });

  it('keeps children rigid inside a warp, following its position and turn', () => {
    // Pivot at the warp's centre (0.5, 0.5); baseAngle 0 = the warp's angle when unturned.
    const flat = poseOf(
      [turnedWarp(3, 4, 0), rotation('R', 'W', { originX: 0.5, originY: 0.5 })],
      'R',
    );
    expect(flat.slice(0, 2).map((v) => +v.toFixed(4))).toEqual([5, 5]); // (1, 0) from the centre (4, 5)
    const turned = poseOf(
      [turnedWarp(3, 4, 90), rotation('R', 'W', { originX: 0.5, originY: 0.5 })],
      'R',
    );
    // The warp turned a quarter, so the rigid child turns with it: (1, 0) -> (0, 1).
    expect(turned[0]).toBeCloseTo(4);
    expect(turned[1]).toBeCloseTo(6);
    // Rigid: the child's size is in its own units, not stretched to the lattice.
    expect(Math.hypot(turned[0]! - turned[2]!, turned[1]! - turned[3]!)).toBeCloseTo(Math.SQRT2);
  });

  it('subtracts the base angle inside a parent', () => {
    // Authored while the parent was turned 90 degrees: at that angle the child is unrotated.
    const p = poseOf([rotation('P', null, { angle: 90 }), rotation('R', 'P', {}, 90)], 'R');
    expect(p[0]).toBeCloseTo(1);
    expect(p[1]).toBeCloseTo(0);
  });
});

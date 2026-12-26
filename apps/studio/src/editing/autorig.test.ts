import {
  blendExpressionValue,
  createPoseEvaluator,
  PhysicsSimulation,
  type Id,
  type Model,
} from '@vis-anima/core';
import { meshIslands } from '@vis-anima/authoring';
import { Animator } from '@vis-anima/player';
import { describe, expect, it } from 'vitest';
import type { ArtMesh } from '@vis-anima/core';
import {
  autoRig,
  AutoRigError,
  boundsOf,
  breathMove,
  raisingAngle,
  closedEyeOpacity,
  cutPaintedArms,
  cutWholeArms,
  EXPRESSIONS,
  eyeballOpacity,
  isAutoExpression,
  guessRoles,
  isForearm,
  isHand,
  isHighlight,
  isPaintedOpenMouth,
  mouthInsideKind,
  rigParameterGroup,
  splitPairedMeshes,
  strandGroups,
  turnPoint,
  LAYER_DEPTH,
  NECK_TURN_FOLLOW,
  type RigRole,
} from './autorig.js';
import { squareMesh } from './test-fixtures.js';

/**
 * A rectangular mesh.
 *
 * @param id - Mesh id and name.
 * @param x - Left edge.
 * @param y - Top edge.
 * @param w - Width.
 * @param h - Height.
 * @returns The mesh.
 */
function rect(id: string, x: number, y: number, w: number, h: number) {
  const mesh = squareMesh(id);
  const form = mesh.keyforms.forms[0];
  if (form) form.positions = new Float32Array([x, y, x + w, y, x, y + h, x + w, y + h]);
  return mesh;
}

/**
 * A simple character, drawn back to front, in canvas units with y down.
 *
 * @returns The model.
 */
function character(): Model {
  return {
    formatVersion: 1,
    canvas: { width: 1000, height: 1000, originX: 500, originY: 500, pixelsPerUnit: 1 },
    textures: ['t.png'],
    parameters: [],
    parts: [],
    deformers: [],
    meshes: [
      rect('back hair', -130, -230, 260, 330),
      rect('body', -150, 80, 300, 300),
      rect('face', -100, -200, 200, 260),
      rect('eye white L', -70, -90, 50, 30),
      rect('iris L', -55, -90, 20, 30),
      rect('lashes L', -72, -95, 54, 10),
      rect('eye white R', 20, -90, 50, 30),
      rect('iris R', 35, -90, 20, 30),
      rect('lashes R', 18, -95, 54, 10),
      rect('brow L', -70, -130, 50, 10),
      rect('brow R', 20, -130, 50, 10),
      rect('mouth inside', -20, 0, 40, 10),
      rect('mouth', -25, 0, 50, 6),
      rect('bangs', -110, -215, 220, 90),
    ],
  };
}

/**
 * Poses a model.
 *
 * @param model - The model.
 * @param values - Parameter values; others at their defaults.
 * @returns Positions and opacity by mesh id.
 */
function pose(model: Model, values: Record<Id, number> = {}) {
  const defaults = new Map(model.parameters.map((p) => [p.id, p.default]));
  const posed = createPoseEvaluator(model).evaluate((id) => values[id] ?? defaults.get(id) ?? 0);
  const positions = new Map<Id, Float32Array>();
  const opacity = new Map<Id, number>();
  for (const m of posed.meshes) {
    positions.set(m.mesh.id, Float32Array.from(m.positions));
    opacity.set(m.mesh.id, m.opacity);
  }
  return { positions, opacity };
}

/**
 * Size and centre of one mesh in a pose.
 *
 * @param p - The pose.
 * @param id - Mesh id.
 * @returns Centre x, centre y, width and height.
 */
function box(p: ReturnType<typeof pose>, id: Id) {
  const b = boundsOf(p.positions, [id]);
  return {
    x: (b.minX + b.maxX) / 2,
    y: (b.minY + b.maxY) / 2,
    w: b.maxX - b.minX,
    h: b.maxY - b.minY,
  };
}

describe('guessRoles', () => {
  it('reads roles from names, and sides are left to the rig', () => {
    const roles = guessRoles(character());
    expect(Object.fromEntries(roles)).toEqual({
      'back hair': 'hairBack',
      body: 'body',
      face: 'face',
      'eye white L': 'eyeWhite',
      'iris L': 'iris',
      'lashes L': 'eyelid',
      'eye white R': 'eyeWhite',
      'iris R': 'iris',
      'lashes R': 'eyelid',
      'brow L': 'brow',
      'brow R': 'brow',
      'mouth inside': 'mouthInner',
      mouth: 'mouth',
      bangs: 'hairFront',
    });
  });

  it('guesses the face and the rest by position when names say nothing', () => {
    const model = character();
    model.meshes = model.meshes.map((m, i) => ({ ...m, name: `Layer ${i}`, id: `L${i}` }));
    const roles = guessRoles(model);
    expect(roles.get('L2')).toBe('face'); // the face, not the larger back hair behind it
    expect([...roles.values()].filter((r) => r === 'face')).toHaveLength(1);
  });
});

describe('autoRig', () => {
  const source = character();
  const { model, warnings } = autoRig(source, { roles: guessRoles(source) });
  const rest = pose(model);

  it('leaves the model looking exactly as drawn at rest', () => {
    for (const mesh of source.meshes) {
      const before = mesh.keyforms.forms[0]?.positions ?? new Float32Array();
      const after = rest.positions.get(mesh.id);
      // The inside of the closed mouth is invisible, so not posed.
      if (!after) {
        expect(mesh.id).toBe('mouth inside');
        continue;
      }
      for (let i = 0; i < before.length; i++) expect(after[i]).toBeCloseTo(before[i] as number, 3);
    }
    expect(rest.opacity.get('mouth inside') ?? 0).toBe(0);
    expect(warnings).toEqual([]);
  });

  it('creates the standard parameters, blink and lip-sync sets, physics and expressions', () => {
    const ids = model.parameters.map((p) => p.id);
    for (const id of [
      'ParamAngleX',
      'ParamEyeLOpen',
      'ParamMouthOpenY',
      'ParamHairBack',
      'ParamBreath',
    ])
      expect(ids).toContain(id);
    expect(model.parameterSets).toEqual([
      { name: 'EyeBlink', ids: ['ParamEyeLOpen', 'ParamEyeROpen'] },
      { name: 'LipSync', ids: ['ParamMouthOpenY'] },
    ]);
    expect(model.physics?.settings.map((s) => s.outputs[0]?.parameter)).toEqual([
      'ParamHairFront',
      'ParamHairBack',
    ]);
    expect(model.expressions?.map((e) => e.name)).toEqual([
      'happy',
      'sad',
      'angry',
      'surprised',
      'smug',
      'embarrassed',
      'confused',
      'sleepy',
      'excited',
      'wink',
      'laughing',
      'pout',
      'determined',
      'nervous',
      'concerned',
      'curious',
      'focused',
      'scared',
      'bored',
    ]);
  });

  it('winks with the screen-right eye only', () => {
    const wink = model.expressions?.find((e) => e.name === 'wink');
    const values: Record<Id, number> = {};
    for (const p of model.parameters) values[p.id] = p.default;
    for (const { id, value, blend } of wink?.parameters ?? [])
      values[id] = blendExpressionValue(values[id] ?? 0, value, blend, 1);
    const p = pose(model, values);
    expect(p.opacity.get('iris R') ?? 0).toBe(0);
    expect(p.opacity.get('iris L')).toBe(1);
    expect(box(p, 'eye white L').h).toBeCloseTo(box(rest, 'eye white L').h, 3);
  });

  it('drops the chin a little as the mouth opens', () => {
    const before = boundsOf(rest.positions, ['face']);
    const open = boundsOf(pose(model, { ParamMouthOpenY: 1 }).positions, ['face']);
    // Up to 3.5% of the face's 260 units at the chin (a little less through
    // the lattice); the forehead stays.
    expect(open.maxY - before.maxY).toBeGreaterThan(4);
    expect(open.maxY - before.maxY).toBeLessThan(12);
    expect(open.minY).toBeCloseTo(before.minY, 1);
    expect(open.minX).toBeCloseTo(before.minX, 1);
    expect(model.deformers.find((d) => d.name === 'Jaw')?.parentDeformer).toBe(
      model.deformers.find((d) => d.name === 'Face')?.id,
    );
  });

  it('dips each brow a little as its eye closes', () => {
    const shut = pose(model, { ParamEyeLOpen: 0 });
    expect(box(shut, 'brow L').y).toBeGreaterThan(box(rest, 'brow L').y + 2);
    expect(box(shut, 'brow R').y).toBeCloseTo(box(rest, 'brow R').y, 3);
    // Opening wide does not lift it further.
    expect(box(pose(model, { ParamEyeLOpen: 2 }), 'brow L').y).toBeCloseTo(
      box(rest, 'brow L').y,
      3,
    );
  });

  it('lowers the upper lid when looking down and lifts it looking up', () => {
    const down = pose(model, { ParamEyeBallY: -1 });
    const up = pose(model, { ParamEyeBallY: 1 });
    expect(box(down, 'lashes L').y).toBeGreaterThan(box(rest, 'lashes L').y + 1);
    expect(box(up, 'lashes L').y).toBeLessThan(box(rest, 'lashes L').y - 1);
  });

  it('widens the mouth a little with a smile', () => {
    expect(box(pose(model, { ParamMouthForm: 1 }), 'mouth').w).toBeGreaterThan(
      box(rest, 'mouth').w + 2,
    );
    expect(box(pose(model, { ParamMouthForm: -1 }), 'mouth').w).toBeCloseTo(
      box(rest, 'mouth').w,
      0,
    );
  });

  it('closes one eye at a time, iris and all', () => {
    const p = pose(model, { ParamEyeLOpen: 0 });
    // The eyeball fades out as the lids meet, leaving the lash line.
    expect(p.opacity.get('eye white L') ?? 0).toBe(0);
    expect(p.opacity.get('iris L') ?? 0).toBe(0);
    expect(box(p, 'lashes L').h).toBeLessThan(box(rest, 'lashes L').h * 0.5);
    expect(pose(model, { ParamEyeLOpen: 0.5 }).opacity.get('eye white L')).toBe(1);
    expect(box(p, 'eye white R').h).toBeCloseTo(box(rest, 'eye white R').h, 3);
  });

  it('opens the eyes wide above 1, without stretching the iris', () => {
    expect(model.parameters.find((p) => p.id === 'ParamEyeLOpen')).toMatchObject({
      min: 0,
      max: 2,
      default: 1,
    });
    const p = pose(model, { ParamEyeLOpen: 2 });
    // The upper lid lifts and more white shows.
    expect(box(p, 'lashes L').y).toBeLessThan(box(rest, 'lashes L').y - 3);
    expect(box(p, 'eye white L').h).toBeGreaterThan(box(rest, 'eye white L').h * 1.1);
    // The iris stays about where it was and gets a little smaller.
    expect(box(p, 'iris L').h).toBeLessThan(box(rest, 'iris L').h);
    expect(box(p, 'iris L').h).toBeGreaterThan(box(rest, 'iris L').h * 0.8);
    expect(Math.abs(box(p, 'iris L').y - box(rest, 'iris L').y)).toBeLessThan(2);
    // Gaze still works while wide open.
    const look = pose(model, { ParamEyeLOpen: 2, ParamEyeBallX: 1 });
    expect(box(look, 'iris L').x).toBeGreaterThan(box(p, 'iris L').x + 5);
    // The other eye is untouched.
    expect(box(p, 'eye white R').h).toBeCloseTo(box(rest, 'eye white R').h, 3);
  });

  it('clips each iris to its own eye white, keeping masks the art already has', () => {
    const masks = (m: Model, id: Id) => m.meshes.find((x) => x.id === id)?.masks;
    expect(masks(model, 'iris L')).toEqual(['eye white L']);
    expect(masks(model, 'iris R')).toEqual(['eye white R']);
    expect(masks(model, 'lashes L')).toEqual([]);
    const clipped = character();
    const iris = clipped.meshes.find((m) => m.id === 'iris L');
    if (iris) iris.masks = ['face'];
    const again = autoRig(clipped, { roles: guessRoles(clipped) }).model;
    expect(masks(again, 'iris L')).toEqual(['face']);
  });

  it('narrows the iris looking to the side, as on a sphere', () => {
    const side = pose(model, { ParamEyeBallX: 1 });
    expect(box(side, 'iris L').w).toBeLessThan(box(rest, 'iris L').w * 0.95);
    expect(box(side, 'iris L').h).toBeCloseTo(box(rest, 'iris L').h, 1);
  });

  it('laughs with the eyes shut in arcs', () => {
    const laughing = model.expressions?.find((e) => e.name === 'laughing');
    const values: Record<Id, number> = {};
    for (const p of model.parameters) values[p.id] = p.default;
    for (const { id, value, blend } of laughing?.parameters ?? [])
      values[id] = blendExpressionValue(values[id] ?? 0, value, blend, 1);
    const p = pose(model, values);
    expect(p.opacity.get('iris L') ?? 0).toBe(0);
    expect(p.opacity.get('mouth inside')).toBe(1);
  });

  it('moves the irises with the gaze, inside the eyes', () => {
    const p = pose(model, { ParamEyeBallX: 1, ParamEyeBallY: 1 });
    expect(box(p, 'iris L').x).toBeGreaterThan(box(rest, 'iris L').x + 5);
    expect(box(p, 'iris R').y).toBeLessThan(box(rest, 'iris R').y - 3);
    expect(box(p, 'eye white L').x).toBeCloseTo(box(rest, 'eye white L').x, 3);
  });

  it('turns the head with parallax: features most, back hair the other way', () => {
    const p = pose(model, { ParamAngleX: 30 });
    const shift = (id: Id) => box(p, id).x - box(rest, id).x;
    expect(shift('iris L')).toBeGreaterThan(shift('face'));
    expect(shift('face')).toBeGreaterThan(0);
    expect(shift('back hair')).toBeLessThan(0);
    expect(shift('body')).toBeCloseTo(0, 3);
    const up = pose(model, { ParamAngleY: 30 });
    expect(box(up, 'mouth').y).toBeLessThan(box(rest, 'mouth').y);
  });

  it('opens the mouth by showing the inside below the lips', () => {
    const p = pose(model, { ParamMouthOpenY: 1 });
    expect(p.opacity.get('mouth inside')).toBe(1);
    expect(box(p, 'mouth').h).toBeCloseTo(box(rest, 'mouth').h, 3);
    const inside = boundsOf(p.positions, ['mouth inside']);
    expect(inside.maxY - inside.minY).toBeCloseTo(10, 3);
    expect(inside.minY).toBeLessThan(box(rest, 'mouth').y);
  });

  it('pulls the lower lip down when there is no inside layer', () => {
    const roles = guessRoles(source);
    roles.set('mouth inside', 'ignore');
    const rigged = autoRig(source, { roles }).model;
    const open = pose(rigged, { ParamMouthOpenY: 1 });
    expect(box(open, 'mouth').h).toBeGreaterThan(box(rest, 'mouth').h * 2);
  });

  it('smiles and frowns', () => {
    const smile = pose(model, { ParamMouthForm: 1 }).positions.get('mouth') ?? new Float32Array();
    const restMouth = rest.positions.get('mouth') ?? new Float32Array();
    // The top-left corner rises when smiling.
    expect(smile[1]).toBeLessThan(restMouth[1] as number);
  });

  it('tilts the head about the chin and the body about the hips', () => {
    const tilt = pose(model, { ParamAngleZ: 30 });
    expect(Math.abs(box(tilt, 'brow L').x - box(rest, 'brow L').x)).toBeGreaterThan(5);
    expect(box(tilt, 'body').x).toBeCloseTo(box(rest, 'body').x, 3);
    const lean = pose(model, { ParamBodyAngleZ: 10 });
    expect(Math.abs(box(lean, 'face').x - box(rest, 'face').x)).toBeGreaterThan(3);
    // Breathing moves the chest only, never the head.
    const breath = pose(model, { ParamBreath: 1 });
    expect(box(breath, 'face').y).toBeCloseTo(box(rest, 'face').y, 6);
  });

  it('shrugs: the shoulders and head rise, the hips stay put', () => {
    const up = pose(model, { ParamShoulderY: 10 });
    const down = pose(model, { ParamShoulderY: -10 });
    expect(box(up, 'face').y).toBeLessThan(box(rest, 'face').y - 1);
    expect(box(down, 'face').y).toBeGreaterThan(box(rest, 'face').y + 1);
    const bottom = (p: ReturnType<typeof pose>) => boundsOf(p.positions, ['body']).maxY;
    expect(bottom(up)).toBeCloseTo(bottom(rest), 3);
    expect(rigParameterGroup('ParamShoulderY')).toBe('Body');
    const confused = model.expressions?.find((e) => e.name === 'confused');
    expect(confused?.parameters).toContainEqual({ id: 'ParamShoulderY', value: 5, blend: 'add' });
  });

  it('rebuilds untouched built-in expressions on a re-run, and keeps edited ones', () => {
    const happy = model.expressions?.find((e) => e.name === 'happy');
    const sad = model.expressions?.find((e) => e.name === 'sad');
    if (!happy || !sad) throw new Error('missing expressions');
    // An older rig's sad, before shrugs; and a happy the user made their own.
    const older: Model = {
      ...model,
      expressions: (model.expressions ?? []).map((e) =>
        e === sad
          ? { ...e, parameters: e.parameters.filter((p) => p.id !== 'ParamShoulderY') }
          : e === happy
            ? { ...e, parameters: [{ id: 'ParamMouthForm', value: 0.3, blend: 'add' as const }] }
            : e,
      ),
    };
    const again = autoRig(older, { roles: guessRoles(older) }).model;
    const find = (name: string) => again.expressions?.find((e) => e.name === name);
    expect(find('sad')?.parameters).toContainEqual({
      id: 'ParamShoulderY',
      value: -3,
      blend: 'add',
    });
    expect(find('happy')?.parameters).toEqual([{ id: 'ParamMouthForm', value: 0.3, blend: 'add' }]);
    expect(again.expressions?.map((e) => e.name)).toEqual(model.expressions?.map((e) => e.name));
    const values = EXPRESSIONS.find(([name]) => name === 'happy')?.[1] ?? [];
    expect(isAutoExpression(happy, values)).toBe(true);
    expect(isAutoExpression({ ...happy, fadeIn: 1 }, values)).toBe(false);
  });

  it('knits brows towards the middle, arches them, and grows or shrinks the iris', () => {
    const knit = pose(model, { ParamBrowLX: 1, ParamBrowRX: 1 });
    expect(box(knit, 'brow L').x).toBeGreaterThan(box(rest, 'brow L').x + 3);
    expect(box(knit, 'brow R').x).toBeLessThan(box(rest, 'brow R').x - 3);
    // A dot in the middle of the brow shows the arch; the ends rise much less.
    const dotted: Model = {
      ...source,
      meshes: [...source.meshes, rect('brow L dot', -46, -126, 2, 2)],
    };
    const arched = autoRig(dotted, { roles: guessRoles(dotted) }).model;
    const archedRest = pose(arched);
    const up = pose(arched, { ParamBrowLForm: 1 });
    expect(box(up, 'brow L dot').y).toBeLessThan(box(archedRest, 'brow L dot').y - 3);
    const middleRise = box(archedRest, 'brow L dot').y - box(up, 'brow L dot').y;
    const endRise = box(archedRest, 'brow L').y - box(up, 'brow L').y;
    expect(endRise).toBeLessThan(middleRise / 2);
    const big = pose(model, { ParamEyeBallForm: 1 });
    const small = pose(model, { ParamEyeBallForm: -1 });
    expect(box(big, 'iris L').h).toBeGreaterThan(box(rest, 'iris L').h * 1.1);
    expect(box(small, 'iris L').h).toBeLessThan(box(rest, 'iris L').h * 0.9);
    expect(box(big, 'iris L').x).toBeCloseTo(box(rest, 'iris L').x, 3);
    const angry = model.expressions?.find((e) => e.name === 'angry');
    expect(angry?.parameters).toContainEqual({ id: 'ParamBrowLX', value: 0.6, blend: 'add' });
  });

  it('moves brows up and tilts their inner ends', () => {
    const up = pose(model, { ParamBrowLY: 1 });
    expect(box(up, 'brow L').y).toBeLessThan(box(rest, 'brow L').y - 5);
    const worried =
      pose(model, { ParamBrowLAngle: 1 }).positions.get('brow L') ?? new Float32Array();
    const restBrow = rest.positions.get('brow L') ?? new Float32Array();
    // Vertex 1 is the top-right corner, the inner end of the left brow.
    expect(worried[3]).toBeLessThan((restBrow[3] as number) - 2);
    expect(worried[1]).toBeGreaterThan(restBrow[1] as number);
  });

  it('can run again over its own rig, replacing it', () => {
    const again = autoRig(model, { roles: guessRoles(model) });
    expect(again.warnings[0]).toMatch(/Replaced the existing rig of 14 meshes/);
    expect(again.model.deformers.length).toBe(model.deformers.length);
    const p = pose(again.model);
    expect(box(p, 'face').x).toBeCloseTo(box(rest, 'face').x, 3);
  });

  it('lists its parameters in groups, keeping groups the model already has', () => {
    const group = (m: Model, id: Id) => m.parameters.find((p) => p.id === id)?.group;
    expect(group(model, 'ParamAngleX')).toBe('Head');
    expect(group(model, 'ParamEyeLOpen')).toBe('Eyes');
    expect(group(model, 'ParamMouthForm')).toBe('Mouth');
    expect(group(model, 'ParamHairFront')).toBe('Hair');
    expect(rigParameterGroup('ParamTail')).toBe('Accessories');
    expect(rigParameterGroup('ParamCheek')).toBe('Effects');
    expect(rigParameterGroup('ParamHandL')).toBe('Arms');
    const imported: Model = {
      ...source,
      parameters: [
        {
          id: 'ParamAngleX',
          name: 'Angle X',
          min: -30,
          max: 30,
          default: 0,
          group: 'ParamGroupFace',
        },
      ],
    };
    expect(group(autoRig(imported, { roles: guessRoles(imported) }).model, 'ParamAngleX')).toBe(
      'ParamGroupFace',
    );
  });

  it('rebuilds its own pendulums on a re-run, and drops what it no longer uses', () => {
    const physics = model.physics ?? { gravity: [0, 1], wind: [0, 0], settings: [] };
    const template = physics.settings[0];
    if (!template) throw new Error('no physics');
    /**
     * A pendulum like the auto-rig's, with another id and output.
     *
     * @param id - Setting id.
     * @param output - Output parameter.
     * @param radius - Pendulum length.
     * @returns The setting.
     */
    const pendulum = (id: string, output: Id, radius: number) => ({
      ...template,
      id,
      outputs: template.outputs.map((o) => ({ ...o, parameter: output })),
      particles: template.particles.map((p, i) => (i === 1 ? { ...p, radius } : p)),
    });
    // An older rig: an outdated length, a pendulum for an id no longer made,
    // and a pendulum of your own.
    const old: Model = {
      ...model,
      parameters: [
        ...model.parameters,
        { id: 'ParamArmLB', name: 'Hand L', min: -10, max: 10, default: 0 },
        { id: 'ParamCustom', name: 'Custom', min: -1, max: 1, default: 0 },
      ],
      physics: {
        ...physics,
        settings: [
          pendulum(template.id, template.outputs[0]?.parameter ?? '', 99),
          ...physics.settings.slice(1),
          pendulum('PhysicsArmLB', 'ParamArmLB', 16),
          pendulum('Mine', 'ParamCustom', 5),
        ],
      },
    };
    const again = autoRig(old, { roles: guessRoles(old) }).model;
    const ids = again.parameters.map((p) => p.id);
    expect(ids).not.toContain('ParamArmLB');
    expect(ids).toContain('ParamCustom');
    const settings = again.physics?.settings ?? [];
    expect(settings.map((s) => s.id)).not.toContain('PhysicsArmLB');
    expect(settings.find((s) => s.id === 'Mine')).toBeDefined();
    // Rebuilt at the art's length, not the outdated 99.
    expect(settings.find((s) => s.id === template.id)?.particles[1]?.radius).toBeCloseTo(
      template.particles[1]?.radius ?? 0,
      4,
    );
    expect(settings.length).toBe(physics.settings.length + 1);
  });

  it('needs a face', () => {
    const roles = new Map<Id, RigRole>([['body', 'body']]);
    expect(() => autoRig(source, { roles })).toThrow(AutoRigError);
  });
});

describe('autoRig with arms', () => {
  const source = character();
  source.meshes.splice(2, 0, rect('arm L', -190, 90, 40, 200), rect('arm R', 150, 90, 40, 200));
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });

  it('swings each arm outwards from its shoulder', () => {
    expect(roles.get('arm L')).toBe('arm');
    const rest = box(pose(model), 'arm L');
    expect(rest).toMatchObject({ x: expect.closeTo(-170, 3), y: expect.closeTo(190, 3) });
    const out = pose(model, { ParamArmLA: 5, ParamArmRA: 5 });
    // The hands move out, away from the body; the shoulders barely move.
    expect(box(out, 'arm L').x).toBeLessThan(-180);
    expect(box(out, 'arm R').x).toBeGreaterThan(180);
    const top = boundsOf(out.positions, ['arm L']).minY;
    expect(top).toBeGreaterThan(80);
    // The upper half of the range raises the arm out to the side, past level.
    const raised = pose(model, { ParamArmLA: 10, ParamArmRA: 10 });
    const hand = boundsOf(raised.positions, ['arm L']);
    expect(hand.minX).toBeLessThan(rest.x - 150);
    expect(box(raised, 'arm L').y).toBeLessThan(110);
    expect(box(raised, 'arm R').x).toBeGreaterThan(-rest.x + 60);
  });

  it('lets the arms lag behind the body, like the hair', () => {
    const sim = new PhysicsSimulation(
      model.physics ?? { gravity: [0, 1], wind: [0, 0], settings: [] },
      model.parameters,
    );
    const values = new Map<Id, number>([['ParamBodyAngleX', 0]]);
    /**
     * Reads a value.
     *
     * @param id - Parameter id.
     * @returns The value.
     */
    const get = (id: Id) => values.get(id) ?? 0;
    /**
     * Writes a value.
     *
     * @param id - Parameter id.
     * @param v - The value.
     */
    const set = (id: Id, v: number) => values.set(id, v);
    for (let i = 0; i < 5; i++) sim.update(1 / 60, get, set);
    values.set('ParamBodyAngleX', 10);
    for (let i = 0; i < 8; i++) sim.update(1 / 60, get, set);
    const hair = get('ParamHairBack');
    expect(Math.abs(hair)).toBeGreaterThan(0.01);
    // Hair swings right for positive values, a left arm out to the left: on
    // screen, everything swings the same way.
    expect(Math.sign(-get('ParamArmLA'))).toBe(Math.sign(hair));
    expect(Math.sign(get('ParamArmRA'))).toBe(Math.sign(hair));
  });

  it('keeps the arms near the body when the body drifts a little', () => {
    const sim = new PhysicsSimulation(
      model.physics ?? { gravity: [0, 1], wind: [0, 0], settings: [] },
      model.parameters,
    );
    const values = new Map<Id, number>();
    /**
     * Reads a value.
     *
     * @param id - Parameter id.
     * @returns The value.
     */
    const get = (id: Id) => values.get(id) ?? 0;
    /**
     * Writes a value.
     *
     * @param id - Parameter id.
     * @param v - The value.
     */
    const set = (id: Id, v: number) => values.set(id, v);
    let arm = 0;
    let hair = 0;
    // A talking avatar's body drifts by a degree or two, back and forth.
    // As in the player, every value starts each frame from its animated
    // pose (here the default); additive arm outputs sway on top of it.
    const outputs = (model.physics?.settings ?? []).flatMap((st) =>
      st.outputs.map((o) => o.parameter),
    );
    for (let i = 0; i < 600; i++) {
      const drift = 1.6 * Math.sin(i / 40);
      for (const id of outputs) values.set(id, 0);
      values.set('ParamBodyAngleX', drift);
      values.set('ParamBodyAngleZ', -drift);
      sim.update(1 / 60, get, set);
      arm = Math.max(arm, Math.abs(get('ParamArmLA')));
      hair = Math.max(hair, Math.abs(get('ParamHairBack')));
    }
    // Two degrees of swing per unit: the arm moves a couple of degrees at most.
    expect(arm).toBeGreaterThan(0.05);
    expect(arm).toBeLessThan(1.5);
    // Against their ranges (10 and 1), the hair moves more.
    expect(hair).toBeGreaterThan(arm / 10);
  });
});

describe('autoRig with hands', () => {
  const source = character();
  source.meshes.splice(
    2,
    0,
    rect('arm L', -190, 90, 40, 160),
    rect('hand L', -192, 250, 44, 40),
    rect('arm R', 150, 90, 40, 160),
    rect('hand R', 148, 250, 44, 40),
  );
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });
  const rest = pose(model);

  it('bends each hand at the wrist, inside its arm', () => {
    expect(isHand(source, 'hand L')).toBe(true);
    expect(isHand(source, 'arm L')).toBe(false);
    const hand = model.deformers.find((d) => d.name === 'Hand L');
    const arm = model.deformers.find((d) => d.name === 'Arm L');
    expect(hand?.parentDeformer).toBe(arm?.id);
    const p = pose(model, { ParamHandL: 10, ParamHandR: 10 });
    // The hands swing out; the arms and the wrists stay put.
    expect(box(p, 'hand L').x).toBeLessThan(box(rest, 'hand L').x - 5);
    expect(box(p, 'hand R').x).toBeGreaterThan(box(rest, 'hand R').x + 5);
    expect(box(p, 'arm L').x).toBeCloseTo(box(rest, 'arm L').x, 3);
    // Turning about the wrist lifts one top corner by at most half its width.
    expect(boundsOf(p.positions, ['hand L']).minY).toBeGreaterThan(
      250 - 22 * Math.sin(Math.PI / 6) - 1,
    );
  });

  it('carries the hands with the arms', () => {
    const p = pose(model, { ParamArmLA: 10 });
    expect(box(p, 'hand L').x).toBeLessThan(box(rest, 'hand L').x - 10);
  });

  it('gives the hands a longer pendulum than the arms', () => {
    const length = (id: Id) =>
      model.physics?.settings
        .find((s) => s.outputs.some((o) => o.parameter === id))
        ?.particles.at(-1)?.position[1];
    expect(length('ParamHandL')).toBeGreaterThan(length('ParamArmLA') ?? Infinity);
  });
});

describe('autoRig with forearms', () => {
  const source = character();
  source.meshes.splice(
    2,
    0,
    rect('upper arm L', -190, 90, 40, 80),
    rect('forearm L', -190, 170, 40, 80),
    rect('hand L', -192, 250, 44, 40),
    rect('upper arm R', 150, 90, 40, 80),
    rect('forearm R', 150, 170, 40, 80),
    rect('hand R', 148, 250, 44, 40),
  );
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });
  const rest = pose(model);
  const deformer = (name: string) => model.deformers.find((d) => d.name === name);

  it('bends each forearm at the elbow, carrying the hand', () => {
    expect(isForearm(source, 'forearm L')).toBe(true);
    expect(isForearm(source, 'upper arm L')).toBe(false);
    expect(deformer('Forearm L')?.parentDeformer).toBe(deformer('Arm L')?.id);
    expect(deformer('Hand L')?.parentDeformer).toBe(deformer('Forearm L')?.id);
    const p = pose(model, { ParamForearmL: 10, ParamForearmR: 10 });
    expect(box(p, 'forearm L').x).toBeLessThan(box(rest, 'forearm L').x - 5);
    expect(box(p, 'forearm R').x).toBeGreaterThan(box(rest, 'forearm R').x + 5);
    expect(box(p, 'hand L').x).toBeLessThan(box(rest, 'hand L').x - 10);
    expect(box(p, 'upper arm L').x).toBeCloseTo(box(rest, 'upper arm L').x, 3);
    expect(rigParameterGroup('ParamForearmL')).toBe('Arms');
  });

  it('lets the forearms trail the arms, and the hands trail the forearms', () => {
    const length = (id: Id) =>
      model.physics?.settings
        .find((s) => s.outputs.some((o) => o.parameter === id))
        ?.particles.at(-1)?.position[1] ?? NaN;
    expect(length('ParamForearmL')).toBeGreaterThan(length('ParamArmLA'));
    expect(length('ParamHandL')).toBeGreaterThan(length('ParamForearmL'));
  });

  it('treats an arm drawn in one piece as before', () => {
    const plain = character();
    plain.meshes.splice(2, 0, rect('arm L', -190, 90, 40, 160));
    const rigged = autoRig(plain, { roles: guessRoles(plain) }).model;
    expect(rigged.deformers.some((d) => d.name.startsWith('Forearm'))).toBe(false);
  });
});

describe('autoRig with legs', () => {
  const source = character();
  // The body ends at the hips (y 380); the legs stand below.
  source.meshes.splice(
    1,
    0,
    rect('leg L', -100, 360, 70, 300),
    rect('leg R', 30, 360, 70, 300),
    rect('shoes', -110, 640, 220, 40),
  );
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });
  const rest = pose(model);

  it('recognises legs and feet by name', () => {
    expect(roles.get('leg L')).toBe('legs');
    expect(roles.get('shoes')).toBe('legs');
    const named = (name: string) => guessRoles({ ...source, meshes: [rect(name, 0, 0, 1, 1)] });
    for (const name of ['thigh', 'Boots', 'socks', 'stockings', 'trousers', '靴', 'left foot'])
      expect(named(name).get(name)).toBe('legs');
    for (const name of ['shoulder', 'shine', 'boothe'])
      expect(named(name).get(name)).not.toBe('legs');
  });

  it('keeps the legs planted while the body turns, leans and tilts from the hips', () => {
    for (const values of [
      { ParamBodyAngleX: 10 },
      { ParamBodyAngleY: 10 },
      { ParamBodyAngleZ: 10 },
      { ParamBreath: 1 },
    ]) {
      const p = pose(model, values);
      const still = 'ParamBodyAngleZ' in values ? ['shoes'] : ['leg L', 'leg R', 'shoes'];
      for (const id of still) {
        expect(box(p, id).x).toBeCloseTo(box(rest, id).x, 3);
        expect(box(p, id).y).toBeCloseTo(box(rest, id).y, 3);
      }
    }
    // The body pivots at the middle of the hips, not the feet: its bottom
    // corners only rock about that point (4 degrees, 150 out).
    const tilt = pose(model, { ParamBodyAngleZ: 10 });
    expect(Math.abs(box(tilt, 'face').x - box(rest, 'face').x)).toBeGreaterThan(3);
    const rock = 150 * Math.sin((4 * Math.PI) / 180);
    // The tops of the legs follow the hips; the feet stay exactly put.
    const legTop = (p: ReturnType<typeof pose>) => p.positions.get('leg L')?.[1] ?? 0;
    const bodyCorner = (p: ReturnType<typeof pose>) => p.positions.get('body')?.[5] ?? 0;
    expect(Math.sign(legTop(tilt) - legTop(rest))).toBe(
      Math.sign(bodyCorner(tilt) - bodyCorner(rest)),
    );
    expect(Math.abs(legTop(tilt) - legTop(rest))).toBeGreaterThan(2);
    expect(box(tilt, 'shoes').y).toBeCloseTo(box(rest, 'shoes').y, 3);
    expect(boundsOf(tilt.positions, ['body']).maxY).toBeLessThan(380 + rock + 0.5);
  });
});

describe('autoRig without legs', () => {
  const source = character();
  const { model } = autoRig(source, { roles: guessRoles(source) });

  it('keeps the bottom of the body on the frame while the torso tilts above it', () => {
    const rest = pose(model);
    const tilt = pose(model, { ParamBodyAngleZ: 10 });
    /**
     * The body's bottom corners.
     *
     * @param p - The pose.
     * @returns Their coordinates.
     */
    const bottom = (p: ReturnType<typeof pose>) =>
      Array.from(p.positions.get('body') ?? []).slice(4);
    // Within a pixel (lattice interpolation), where a rigid tilt would move them 10.
    for (const [i, v] of bottom(tilt).entries())
      expect(Math.abs(v - (bottom(rest)[i] ?? 0))).toBeLessThan(1);
    expect(Math.abs(box(tilt, 'face').x - box(rest, 'face').x)).toBeGreaterThan(3);
  });
});

describe('autoRig with accessories', () => {
  const source = character();
  source.meshes.splice(2, 0, rect('skirt', -160, 300, 320, 120));
  source.meshes.push(rect('ribbon', 60, -230, 60, 40), rect('ponytail', 100, -150, 60, 200));
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });

  it('recognises accessories, but a ponytail is hair', () => {
    expect(roles.get('skirt')).toBe('bodySway');
    expect(roles.get('ribbon')).toBe('headSway');
    expect(roles.get('ponytail')).toBe('hairFront');
  });

  it('swings them from the top, with physics', () => {
    const rest = boundsOf(pose(model).positions, ['skirt']);
    const swung = boundsOf(pose(model, { ParamBodySway: 1 }).positions, ['skirt']);
    expect(Math.abs(swung.minX - rest.minX)).toBeLessThan(0.01); // the waist stays put
    expect(swung.maxX).toBeGreaterThan(rest.maxX + 10); // the hem swings
    const ribbon = box(pose(model, { ParamHeadSway: 1 }), 'ribbon');
    expect(ribbon.x).toBeGreaterThan(box(pose(model), 'ribbon').x);
    const outputs = model.physics?.settings.flatMap((s) => s.outputs.map((o) => o.parameter));
    expect(outputs).toEqual(expect.arrayContaining(['ParamHeadSway', 'ParamBodySway']));
  });
});

describe('autoRig with a nose and ears', () => {
  const source = character();
  source.meshes.splice(2, 0, rect('ear L', -112, -100, 14, 40), rect('ear R', 98, -100, 14, 40));
  source.meshes.push(rect('nose', -4, -50, 8, 12), rect('hat', -90, -260, 180, 60));
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });

  it('guesses noses and ears, but not words that merely contain "ear"', () => {
    expect(roles.get('nose')).toBe('nose');
    expect(roles.get('ear L')).toBe('ear');
    expect(roles.get('hat')).toBe('head');
    const other = character();
    other.meshes.push(rect('pearl', 0, -250, 10, 10), rect('teddy bear', 0, 200, 40, 40));
    const guessed = guessRoles(other);
    expect(guessed.get('pearl')).not.toBe('ear');
    expect(guessed.get('teddy bear')).not.toBe('ear');
  });

  it('turns the nose most and the ears with the face outline', () => {
    const rest = pose(model);
    const turned = pose(model, { ParamAngleX: 30 });
    const shift = (id: Id) => box(turned, id).x - box(rest, id).x;
    expect(shift('nose')).toBeGreaterThan(box(turned, 'mouth').x - box(rest, 'mouth').x);
    expect(shift('ear R')).toBeLessThan(shift('hat'));
    expect(shift('ear R')).toBeGreaterThan(0);
  });
});

describe('autoRig with highlights and shadows', () => {
  const source = character();
  const at = source.meshes.findIndex((m) => m.id === 'lashes L');
  source.meshes.splice(at, 0, rect('highlight L', -50, -85, 6, 6));
  source.meshes.splice(
    source.meshes.findIndex((m) => m.id === 'face') + 1,
    0,
    rect('neck shadow', -40, 55, 80, 15),
  );
  source.meshes.push(rect('hair shadow', -100, -130, 200, 15));
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });
  const rest = pose(model);

  it('moves a highlight only part of the way with the gaze', () => {
    expect(isHighlight(source, 'highlight L')).toBe(true);
    expect(isHighlight(source, 'iris L')).toBe(false);
    const look = pose(model, { ParamEyeBallX: 1 });
    const iris = box(look, 'iris L').x - box(rest, 'iris L').x;
    const shine = box(look, 'highlight L').x - box(rest, 'highlight L').x;
    expect(shine).toBeGreaterThan(iris * 0.4);
    expect(shine).toBeLessThan(iris * 0.8);
    expect(model.meshes.find((m) => m.id === 'highlight L')?.masks).toEqual(['eye white L']);
  });

  it('turns the hair shadow with the bangs, without swinging', () => {
    expect(roles.get('hair shadow')).toBe('hairShadow');
    // Clipped to the face, so it cannot slide off it in a turn.
    expect(model.meshes.find((m) => m.id === 'hair shadow')?.masks).toEqual(['face']);
    const turned = pose(model, { ParamAngleX: 30 });
    const shift = (p: typeof rest, id: Id) => box(p, id).x - box(rest, id).x;
    // Close to the bangs; a little more, being narrower and so nearer the
    // middle of the turning cylinder.
    expect(Math.abs(shift(turned, 'hair shadow') - shift(turned, 'bangs'))).toBeLessThan(4);
    expect(shift(pose(model, { ParamHairFront: 1 }), 'hair shadow')).toBeCloseTo(0, 3);
  });

  it('moves the chin shadow with the jaw', () => {
    expect(roles.get('neck shadow')).toBe('chinShadow');
    const open = pose(model, { ParamMouthOpenY: 1 });
    expect(box(open, 'neck shadow').y).toBeGreaterThan(box(rest, 'neck shadow').y + 2);
  });
});

describe('autoRig with glasses', () => {
  const source = character();
  source.meshes.push(rect('eyeglasses', -80, -100, 160, 45));
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });

  it('turns the glasses with the eyes, not the face outline', () => {
    expect(roles.get('eyeglasses')).toBe('glasses');
    expect(guessRoles(character()).get('lashes L')).toBe('eyelid');
    const rest = pose(model);
    const turned = pose(model, { ParamAngleX: 30 });
    const shift = (id: Id) => box(turned, id).x - box(rest, id).x;
    expect(shift('eyeglasses')).toBeGreaterThan(shift('face') + 2);
    // The left lens moves with the left eye (a little less, being further out
    // on the turning cylinder).
    const lens = boundsOf(turned.positions, ['eyeglasses']).minX - -80;
    const eye = boundsOf(turned.positions, ['eye white L']).minX - -70;
    expect(Math.abs(lens - eye)).toBeLessThan(3);
  });
});

describe('autoRig with effects', () => {
  const source = character();
  source.meshes.push(
    rect('tear_L', -60, -60, 8, 40),
    rect('sweat drop', 90, -170, 14, 24),
    rect('anger mark', -90, -190, 30, 30),
  );
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });
  const rest = pose(model);

  it('recognises tears, sweat and anger marks, but not crystals', () => {
    expect(roles.get('tear_L')).toBe('tears');
    expect(roles.get('sweat drop')).toBe('sweat');
    expect(roles.get('anger mark')).toBe('angerMark');
    const other = character();
    other.meshes.push(rect('crystal', 0, -250, 10, 10));
    expect(guessRoles(other).get('crystal')).not.toBe('tears');
  });

  it('hides each effect until its parameter brings it in', () => {
    for (const [id, parameter] of [
      ['tear_L', 'ParamTear'],
      ['sweat drop', 'ParamSweat'],
      ['anger mark', 'ParamAnger'],
    ] as const) {
      expect(rest.opacity.get(id) ?? 0).toBe(0);
      const shown = pose(model, { [parameter]: 1 });
      expect(shown.opacity.get(id)).toBeCloseTo(1, 6);
      expect(box(shown, id).h).toBeGreaterThan(box(rest, id).h);
    }
    // Tears run down from where they start.
    const tear = boundsOf(pose(model, { ParamTear: 1 }).positions, ['tear_L']);
    expect(tear.minY).toBeCloseTo(-60, 0);
    expect(tear.maxY).toBeCloseTo(-20, 0);
  });

  it('adds the effects to expressions, and crying only with tears', () => {
    const find = (m: Model, name: string) => m.expressions?.find((e) => e.name === name);
    expect(find(model, 'angry')?.parameters).toContainEqual({
      id: 'ParamAnger',
      value: 1,
      blend: 'add',
    });
    expect(find(model, 'nervous')?.parameters.map((p) => p.id)).toContain('ParamSweat');
    expect(find(model, 'crying')).toBeDefined();
    const plain = autoRig(character(), { roles: guessRoles(character()) }).model;
    expect(find(plain, 'crying')).toBeUndefined();
    expect(find(plain, 'angry')?.parameters.map((p) => p.id)).not.toContain('ParamAnger');
  });
});

describe('autoRig with animal ears and an ahoge', () => {
  const source = character();
  source.meshes.unshift(rect('cat ear L', -100, -270, 50, 70), rect('cat ear R', 50, -270, 50, 70));
  source.meshes.push(rect('ahoge', -5, -290, 10, 70));
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });

  it('recognises ears and ahoge, but not plain ears or earrings', () => {
    expect(roles.get('cat ear L')).toBe('headUpright');
    expect(roles.get('ahoge')).toBe('headUpright');
    const plain = character();
    plain.meshes.push(rect('ear L', -110, -90, 10, 30), rect('earring R', 100, -60, 6, 20));
    const plainRoles = guessRoles(plain);
    expect(plainRoles.get('ear L')).toBe('ear');
    expect(plainRoles.get('earring R')).toBe('headSway');
  });

  it('does not take a clip or a tulip for lips', () => {
    const named = (name: string) =>
      guessRoles({ ...source, meshes: [rect(name, 0, 0, 1, 1)] }).get(name);
    expect(named('Hair clip')).toBe('headSway');
    expect(named('tulip brooch')).not.toBe('mouth');
    expect(named('Lips')).toBe('mouth');
    expect(named('upper lip')).toBe('mouth');
  });

  it('sways each one from its own base, with physics', () => {
    const rest = pose(model);
    const swung = pose(model, { ParamHeadUpright: 1 });
    for (const id of ['cat ear L', 'cat ear R', 'ahoge']) {
      const before = rest.positions.get(id) ?? new Float32Array();
      const after = swung.positions.get(id) ?? new Float32Array();
      // Vertices: top left, top right, bottom left, bottom right.
      expect((after[0] as number) - (before[0] as number)).toBeGreaterThan(1.5);
      expect(Math.abs((after[4] as number) - (before[4] as number))).toBeLessThan(1);
    }
    const outputs = model.physics?.settings.flatMap((s) => s.outputs.map((o) => o.parameter));
    expect(outputs).toContain('ParamHeadUpright');
  });

  it('droops the ears when sad and pricks them up when curious', () => {
    /**
     * The left ear's vertices in a pose.
     *
     * @param values - Parameter values.
     * @returns Its positions.
     */
    const at = (values: Record<string, number>) =>
      pose(model, values).positions.get('cat ear L') ?? new Float32Array();
    const rest = at({});
    const droop = at({ ParamEarForm: -1 });
    const prick = at({ ParamEarForm: 1 });
    // The tip (top left vertex) falls outwards and down, or rises; the base stays.
    expect((droop[0] as number) - (rest[0] as number)).toBeLessThan(-10);
    expect((droop[1] as number) - (rest[1] as number)).toBeGreaterThan(10);
    expect((prick[1] as number) - (rest[1] as number)).toBeLessThan(-3);
    expect(Math.abs((droop[5] as number) - (rest[5] as number))).toBeLessThan(0.5);
    const sad = model.expressions?.find((e) => e.name === 'sad');
    expect(sad?.parameters.find((p) => p.id === 'ParamEarForm')?.value).toBeLessThan(0);
  });

  it('twitches each animal ear outwards on its own, but not the ahoge', () => {
    const rest = pose(model);
    const left = pose(model, { ParamEarL: 1 });
    const right = pose(model, { ParamEarR: 1 });
    /**
     * How far a vertex moved sideways from rest.
     *
     * @param p - The pose.
     * @param id - Mesh id.
     * @param i - Coordinate index.
     * @returns The change in x.
     */
    const dx = (p: ReturnType<typeof pose>, id: string, i: number) =>
      ((p.positions.get(id) ?? new Float32Array())[i] as number) -
      ((rest.positions.get(id) ?? new Float32Array())[i] as number);
    // Tips move outwards; bases (bottom vertices) stay.
    expect(dx(left, 'cat ear L', 0)).toBeLessThan(-5);
    expect(Math.abs(dx(left, 'cat ear L', 4))).toBeLessThan(0.5);
    expect(dx(right, 'cat ear R', 0)).toBeGreaterThan(5);
    expect(Math.abs(dx(left, 'cat ear R', 0))).toBeLessThan(0.01);
    expect(Math.abs(dx(left, 'ahoge', 0))).toBeLessThan(0.01);
    expect(model.parameters.map((p) => p.id)).toEqual(
      expect.arrayContaining(['ParamEarL', 'ParamEarR']),
    );
  });
});

describe('autoRig with a tail and clothing accessories', () => {
  const source = character();
  source.meshes.splice(
    1,
    0,
    rect('tail', 150, 300, 120, 30),
    rect('chest ribbon', -20, 120, 40, 20),
    rect('necklace', -40, 90, 80, 30),
  );
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });
  const rest = pose(model);

  it('sorts tails, ties and accessories below the chin', () => {
    expect(roles.get('tail')).toBe('tail');
    expect(roles.get('chest ribbon')).toBe('bodySway');
    expect(roles.get('necklace')).toBe('bodySway');
    const names = character();
    names.meshes.push(
      rect('coat tail', -100, 300, 60, 80),
      rect('ponytail', 100, -150, 60, 200),
      rect('neck tie', -10, 90, 20, 60),
      rect('hair tie', 60, -200, 20, 10),
    );
    const guessed = guessRoles(names);
    expect(guessed.get('coat tail')).toBe('bodySway');
    expect(guessed.get('ponytail')).toBe('hairFront');
    expect(guessed.get('neck tie')).toBe('bodySway');
    expect(guessed.get('hair tie')).toBe('headSway');
  });

  it('swings the tail about the end nearest the body', () => {
    const swung = pose(model, { ParamTail: 1 }).positions.get('tail') ?? new Float32Array();
    const before = rest.positions.get('tail') ?? new Float32Array();
    // Vertices: top left (the base, nearest the body), top right (the tip)…
    expect(Math.abs((swung[0] as number) - (before[0] as number))).toBeLessThan(1);
    expect(Math.abs((swung[1] as number) - (before[1] as number))).toBeLessThan(1);
    expect(Math.abs((swung[3] as number) - (before[3] as number))).toBeGreaterThan(20);
    const outputs = model.physics?.settings.flatMap((s) => s.outputs.map((o) => o.parameter));
    expect(outputs).toContain('ParamTail');
    const wag = model.physics?.settings.find((s) => s.outputs[0]?.parameter === 'ParamTail');
    expect(wag?.inputs.map((i) => i.parameter)).toContain('ParamTailWag');
    expect(model.parameters.map((p) => p.id)).toContain('ParamTailWag');
    const tail = model.deformers.find((d) => d.name === 'Tail');
    expect(tail?.parentDeformer).toBe(model.deformers.find((d) => d.name === 'Body')?.id);
  });

  it.each([
    ['talking', { type: 'set_state', state: 'talking' }],
    ['happy, wagging', { type: 'set_expression', name: 'happy' }],
  ] as const)('swings freely while %s, without sticking at the limit', (_, command) => {
    let seed = 7;
    const animator = new Animator(model, {
      random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    });
    animator.update(0);
    animator.apply(command);
    const ids = ['ParamHairFront', 'ParamHairBack', 'ParamBodySway', 'ParamTail'];
    const furthest = new Map(ids.map((id) => [id, 0]));
    const stuck = new Map(ids.map((id) => [id, 0]));
    const frames = 1800;
    for (let i = 1; i <= frames; i++) {
      animator.update((i * 1000) / 60);
      for (const id of ids) {
        const v = Math.abs(animator.valueOf(id));
        furthest.set(id, Math.max(furthest.get(id) ?? 0, v));
        if (v > 0.98) stuck.set(id, (stuck.get(id) ?? 0) + 1);
      }
    }
    for (const id of ids) {
      expect(furthest.get(id), id).toBeGreaterThan(0.1);
      expect((stuck.get(id) ?? 0) / frames, id).toBeLessThan(0.05);
    }
  });
});

describe('side warnings', () => {
  it('warns about a layer across both eyes, and a brow on one side only', () => {
    const source = character();
    source.meshes = source.meshes.filter(
      (m) => !['eye white L', 'eye white R', 'brow R'].includes(m.id),
    );
    source.meshes.push(rect('eye whites', -70, -90, 140, 30));
    const { warnings } = autoRig(source, { roles: guessRoles(source) });
    expect(warnings).toContainEqual(expect.stringMatching(/eye whites spans both eye whites/));
    expect(warnings).toContainEqual(expect.stringMatching(/Only found brows on the left/));
  });

  it('says nothing for a well-layered face', () => {
    const { warnings } = autoRig(character(), { roles: guessRoles(character()) });
    expect(warnings.filter((w) => /spans|Only found/.test(w))).toEqual([]);
  });
});

describe('pendulum lengths', () => {
  /**
   * The body-accessory pendulum's length for a skirt of a given height.
   *
   * @param height - The skirt's height.
   * @returns The pendulum length.
   */
  const skirtPendulum = (height: number) => {
    const source = character();
    source.meshes.splice(2, 0, rect('skirt', -160, 300, 320, height));
    const { model } = autoRig(source, { roles: guessRoles(source) });
    const setting = model.physics?.settings.find((s) =>
      s.outputs.some((o) => o.parameter === 'ParamBodySway'),
    );
    return setting?.particles[1]?.radius ?? 0;
  };

  it('hangs longer art on a longer pendulum, within limits', () => {
    const short = skirtPendulum(60);
    const long = skirtPendulum(400);
    expect(long).toBeGreaterThan(short * 1.5);
    expect(short).toBeGreaterThanOrEqual(14 * 0.7 - 1e-9);
    expect(long).toBeLessThanOrEqual(14 * 1.6 + 1e-9);
  });
});

describe('autoRig with several hair strands', () => {
  const source = character();
  source.meshes = source.meshes.filter((m) => m.id !== 'bangs');
  for (let i = 0; i < 4; i++) source.meshes.push(rect(`bangs ${i}`, -110 + i * 55, -215, 55, 90));
  const { model } = autoRig(source, { roles: guessRoles(source) });

  it('splits strands into groups from left to right', () => {
    const rest = new Map(
      source.meshes.map((m) => [m.id, m.keyforms.forms[0]?.positions ?? new Float32Array()]),
    );
    expect(strandGroups(rest, ['bangs 3', 'bangs 0', 'bangs 2', 'bangs 1'])).toEqual([
      ['bangs 0'],
      ['bangs 1', 'bangs 2'],
      ['bangs 3'],
    ]);
    expect(strandGroups(rest, [])).toEqual([]);
  });

  it('swings each group on its own pendulum', () => {
    const ids = model.parameters.map((p) => p.id);
    expect(ids).toEqual(
      expect.arrayContaining(['ParamHairFront', 'ParamHairFront2', 'ParamHairFront3']),
    );
    expect(ids).not.toContain('ParamHairBack2');
    const lengths = (model.physics?.settings ?? [])
      .filter((s) => s.outputs[0]?.parameter.startsWith('ParamHairFront'))
      .map((s) => s.particles[1]?.radius);
    // Each group hangs a quarter longer than the one before (the art's
    // height scales all three alike here).
    const [a = 0, b = 0, c = 0] = lengths as number[];
    expect(b / a).toBeCloseTo(1.25, 6);
    expect(c / a).toBeCloseTo(1.5, 6);
    // Only the left strand moves with the first parameter.
    const p = pose(model, { ParamHairFront: 1 });
    expect(box(p, 'bangs 0').x).toBeGreaterThan(box(pose(model), 'bangs 0').x + 1);
    expect(box(p, 'bangs 3').x).toBeCloseTo(box(pose(model), 'bangs 3').x, 3);
  });
});

describe('autoRig with a neck', () => {
  const source = character();
  source.meshes.splice(2, 0, rect('neck', -30, 20, 60, 80));
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });

  it('moves the top of the neck with the chin and keeps its base', () => {
    expect(roles.get('neck')).toBe('neck');
    /**
     * The neck's top and bottom edges' centres.
     *
     * @param values - Parameter values.
     * @returns Top x, bottom x.
     */
    const ends = (values: Record<Id, number>): [number, number] => {
      const p = pose(model, values).positions.get('neck') ?? new Float32Array();
      return [((p[0] ?? 0) + (p[2] ?? 0)) / 2, ((p[4] ?? 0) + (p[6] ?? 0)) / 2];
    };
    const [top, bottom] = ends({ ParamAngleX: 30 });
    const chin = boundsOf(pose(model, { ParamAngleX: 30 }).positions, ['face']);
    const chinRest = boundsOf(pose(model).positions, ['face']);
    expect(top).toBeGreaterThan(1);
    // Roughly as far as the face's lower half moved.
    expect(top).toBeLessThan(
      ((chin.minX + chin.maxX) / 2 - (chinRest.minX + chinRest.maxX) / 2) * 3 + 1,
    );
    expect(Math.abs(bottom)).toBeLessThan(0.01); // the base stays with the body
    expect(ends({})).toEqual([expect.closeTo(0, 3), expect.closeTo(0, 3)]);
  });

  it('leans less than the chin moves in a turn, and bends with a tilt', () => {
    /**
     * Centre of the top edge of a mesh's rectangle.
     *
     * @param id - Mesh id.
     * @param values - Parameter values.
     * @param bottom - The bottom edge instead.
     * @returns Its x.
     */
    const edge = (id: string, values: Record<Id, number>, bottom = false) => {
      const p = pose(model, values).positions.get(id) ?? new Float32Array();
      const i = bottom ? 4 : 0;
      return ((p[i] ?? 0) + (p[i + 2] ?? 0)) / 2;
    };
    // The chin point (5% up from the bottom of the face) and how far it moves.
    const face = { minX: -100, minY: -200, maxX: 100, maxY: 60 };
    const [chinX] = turnPoint(0, 47, face, 1, 0, LAYER_DEPTH.face);
    expect(chinX).toBeGreaterThan(2);
    expect(edge('neck', { ParamAngleX: 30 })).toBeCloseTo(chinX * NECK_TURN_FOLLOW, 0);
    // In a tilt the head turns about the chin. The neck's top, like the top
    // of the face, is above that point, so both swing the same way.
    const tilt = { ParamAngleZ: 30 };
    const head = edge('face', tilt) - edge('face', {});
    const neckTop = edge('neck', tilt) - edge('neck', {});
    expect(Math.abs(neckTop)).toBeGreaterThan(0.5);
    expect(Math.sign(neckTop)).toBe(Math.sign(head));
    expect(Math.abs(edge('neck', tilt, true) - edge('neck', {}, true))).toBeLessThan(0.01);
  });
});

describe('autoRig with teeth and a tongue', () => {
  const source = character();
  const at = source.meshes.findIndex((m) => m.id === 'mouth');
  source.meshes.splice(at, 0, rect('upper teeth', -15, 0, 30, 3), rect('tongue', -10, 6, 20, 4));
  const { model } = autoRig(source, { roles: guessRoles(source) });
  const rest = pose(model);

  it('tells teeth, tongue and cavity apart, and clips them to the cavity', () => {
    expect(mouthInsideKind(source, 'upper teeth')).toBe('upper');
    expect(mouthInsideKind(source, 'tongue')).toBe('lower');
    expect(mouthInsideKind(source, 'mouth inside')).toBe('cavity');
    const masks = (id: Id) => model.meshes.find((m) => m.id === id)?.masks;
    expect(masks('upper teeth')).toEqual(['mouth inside']);
    expect(masks('tongue')).toEqual(['mouth inside']);
    expect(masks('mouth inside')).toEqual([]);
  });

  it('hangs the teeth from the lip and puts the tongue at the bottom', () => {
    const half = pose(model, { ParamMouthOpenY: 0.5 });
    const open = pose(model, { ParamMouthOpenY: 1 });
    // The teeth keep their size; the cavity grows.
    expect(box(half, 'upper teeth').h).toBeCloseTo(box(open, 'upper teeth').h, 1);
    expect(box(half, 'mouth inside').h).toBeLessThan(box(open, 'mouth inside').h * 0.7);
    // The teeth stay at the top of the opening, the tongue at its bottom.
    const cavity = (p: typeof open) => boundsOf(p.positions, ['mouth inside']);
    for (const p of [half, open]) {
      expect(boundsOf(p.positions, ['upper teeth']).minY).toBeCloseTo(cavity(p).minY, 0);
      expect(boundsOf(p.positions, ['tongue']).maxY).toBeCloseTo(cavity(p).maxY, 0);
    }
    expect(rest.opacity.get('tongue') ?? 0).toBe(0);
  });
});

describe('autoRig with blush', () => {
  const source = character();
  source.meshes.push(rect('blush', -80, -50, 160, 20));
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles, physics: false });

  it('hides the blush until ParamCheek or an expression brings it in', () => {
    expect(roles.get('blush')).toBe('blush');
    expect(model.meshes.find((m) => m.id === 'blush')?.masks).toEqual(['face']);
    expect(pose(model).opacity.get('blush') ?? 0).toBe(0);
    expect(pose(model, { ParamCheek: 1 }).opacity.get('blush')).toBeCloseTo(1, 6);
    expect(box(pose(model, { ParamCheek: 1 }), 'blush').w).toBeCloseTo(160, 3);
    // A smile lifts it a little.
    const smiling = pose(model, { ParamCheek: 1, ParamMouthForm: 1 });
    expect(box(smiling, 'blush').y).toBeLessThan(
      box(pose(model, { ParamCheek: 1 }), 'blush').y - 2,
    );
    const embarrassed = model.expressions?.find((e) => e.name === 'embarrassed');
    expect(embarrassed?.parameters).toContainEqual({ id: 'ParamCheek', value: 1, blend: 'add' });
  });
});

describe('autoRig with drawn closed eyes and an open mouth', () => {
  const source = character();
  source.meshes = source.meshes.filter((m) => m.id !== 'mouth inside');
  source.meshes.push(
    rect('eye L closed', -72, -70, 54, 8),
    rect('eye R closed', 18, -70, 54, 8),
    rect('mouth open', -22, -4, 44, 24),
  );
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles, physics: false, expressions: false });

  it('turns the drawn closed eye over when smiling, for a happy ^', () => {
    /**
     * The closed eye's top-left and bottom-left y with the eye shut.
     *
     * @param values - More parameter values.
     * @returns The two y values.
     */
    const y = (values: Record<Id, number>): [number, number] => {
      const p = pose(model, { ParamEyeLOpen: 0, ...values }).positions.get('eye L closed');
      // Vertices: top left, top right, bottom left, bottom right.
      return [p?.[1] ?? 0, p?.[5] ?? 0];
    };
    const [top, bottom] = y({});
    expect(top).toBeLessThan(bottom);
    const [smileTop, smileBottom] = y({ ParamEyeLSmile: 1 });
    expect(smileTop).toBeCloseTo(bottom, 3);
    expect(smileBottom).toBeCloseTo(top, 3);
  });

  it('recognises the drawn layers by name', () => {
    expect(roles.get('eye L closed')).toBe('eyeClosed');
    expect(roles.get('mouth open')).toBe('mouthOpen');
  });

  it('hides them at rest and leaves everything else as drawn', () => {
    const rest = pose(model);
    expect(rest.opacity.get('eye L closed') ?? 0).toBe(0);
    expect(rest.opacity.get('mouth open') ?? 0).toBe(0);
    expect(rest.opacity.get('lashes L')).toBe(1);
    expect(box(rest, 'mouth').y).toBeCloseTo(3, 3);
  });

  it('swaps the open eye for the drawn closed eye on blink, one side at a time', () => {
    const shut = pose(model, { ParamEyeLOpen: 0 });
    expect(shut.opacity.get('eye L closed')).toBeCloseTo(1, 6);
    expect(shut.opacity.get('lashes L') ?? 0).toBe(0);
    expect(shut.opacity.get('eye R closed') ?? 0).toBe(0);
    expect(shut.opacity.get('lashes R')).toBe(1);
    // Where it was drawn.
    expect(box(shut, 'eye L closed')).toMatchObject({
      x: expect.closeTo(-45, 3),
      w: expect.closeTo(54, 3),
    });
  });

  it('never shows both eyes half see-through mid-blink', () => {
    const closed = closedEyeOpacity('open');
    const ball = eyeballOpacity('open');
    for (let open = 0; open <= 0.4; open += 0.01) {
      const v = () => open;
      expect(Math.max(closed(v), ball(v))).toBeCloseTo(1, 6);
      const p = pose(model, { ParamEyeLOpen: open });
      const shown = Math.max(p.opacity.get('eye L closed') ?? 0, p.opacity.get('lashes L') ?? 0);
      expect(shown).toBeCloseTo(1, 4);
    }
  });

  it('swaps the closed mouth for the open one, which grows to its drawn size', () => {
    const half = pose(model, { ParamMouthOpenY: 0.5 });
    const open = pose(model, { ParamMouthOpenY: 1 });
    expect(open.opacity.get('mouth') ?? 0).toBe(0);
    expect(open.opacity.get('mouth open')).toBeCloseTo(1, 6);
    expect(box(open, 'mouth open').h).toBeCloseTo(24, 3);
    expect(box(open, 'mouth open').y).toBeCloseTo(8, 3);
    expect(box(half, 'mouth open').h).toBeLessThan(24);
    expect(box(half, 'mouth open').y).toBeLessThan(8);
  });
});

describe('turnPoint', () => {
  const face = { minX: -1, minY: -1, maxX: 1, maxY: 1 };
  it('leaves points alone with no turn', () => {
    expect(turnPoint(0.3, -0.4, face, 0, 0, 1)).toEqual([
      expect.closeTo(0.3, 9),
      expect.closeTo(-0.4, 9),
    ]);
  });
  it('moves the middle more than the near edge', () => {
    const [mid] = turnPoint(0, 0, face, 1, 0, 1);
    const [edge] = turnPoint(1, 0, face, 1, 0, 1);
    expect(mid).toBeGreaterThan(edge - 1);
  });
});

/**
 * A mesh from points and triangles, with texture coordinates that put each
 * point's canvas spot on a 1000-unit page.
 *
 * @param id - Mesh id and name.
 * @param points - x, y pairs in canvas units.
 * @param indices - Triangles.
 * @returns The mesh.
 */
function polygonMesh(id: string, points: number[], indices: number[]): ArtMesh {
  const mesh = squareMesh(id);
  mesh.uvs = Float32Array.from(points, (p) => p / 1000 + 0.5);
  mesh.indices = Uint16Array.from(indices);
  mesh.keyforms.forms[0]!.positions = Float32Array.from(points);
  return mesh;
}

describe('autoRig with paired features on one layer', () => {
  const source = character();
  // Both eye whites on one layer: two separate shapes.
  const whites = polygonMesh(
    'eye whites',
    [-70, -90, -20, -90, -70, -60, -20, -60, 20, -90, 70, -90, 20, -60, 70, -60],
    [0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6],
  );
  source.meshes.splice(3, 1, whites);
  source.meshes.splice(
    source.meshes.findIndex((m) => m.id === 'eye white R'),
    1,
  );
  const roles = guessRoles(source);
  roles.set('eye whites', 'eyeWhite');

  it('splits a two-sided mesh into a left and a right one', () => {
    const { model, roles: split } = splitPairedMeshes(source, roles);
    const left = model.meshes.find((m) => m.id === 'eye whites_L');
    const right = model.meshes.find((m) => m.id === 'eye whites_R');
    expect(left?.name).toBe('eye whites L');
    expect(right?.name).toBe('eye whites R');
    expect(model.meshes.some((m) => m.id === 'eye whites')).toBe(false);
    expect(split.get('eye whites_L')).toBe('eyeWhite');
    expect(boundsOf(new Map([['l', left!.keyforms.forms[0]!.positions]]), ['l']).maxX).toBe(-20);
    // Irises clipped to the split eye whites are clipped to both halves.
    const masked = splitPairedMeshes(
      {
        ...source,
        meshes: source.meshes.map((m) => (m.id === 'iris L' ? { ...m, masks: ['eye whites'] } : m)),
      },
      roles,
    ).model.meshes.find((m) => m.id === 'iris L');
    expect(masked?.masks).toEqual(['eye whites_L', 'eye whites_R']);
  });

  it('then winks one eye at a time', () => {
    const { model } = autoRig(source, { roles });
    const rest = pose(model);
    const wink = pose(model, { ParamEyeROpen: 0 });
    expect(box(wink, 'eye whites_R').h).toBeLessThan(box(rest, 'eye whites_R').h - 10);
    expect(box(wink, 'eye whites_L').h).toBeCloseTo(box(rest, 'eye whites_L').h, 3);
  });
});

describe('autoRig with arms painted into the body', () => {
  const source = character();
  // A robe with long sleeves hanging from the shoulders, a gap below each
  // armpit, and the hands drawn on their own layer.
  const body = polygonMesh(
    'body',
    [
      // Torso: top corners, armpits, bottom corners, centre.
      -100, 80, -100, 130, -100, 380, 100, 380, 100, 130, 100, 80, 0, 230,
      // Sleeve ends, left then right.
      -280, 590, -330, 560, 280, 590, 330, 560,
    ],
    [
      // Torso, as a fan about its centre.
      6, 0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0,
      // Sleeves.
      0, 8, 7, 0, 7, 1, 5, 4, 9, 5, 9, 10,
    ],
  );
  source.meshes.splice(
    source.meshes.findIndex((m) => m.id === 'body'),
    1,
    body,
  );
  source.meshes.push(rect('hand L', -350, 590, 60, 50), rect('hand R', 290, 590, 60, 50));
  const roles = guessRoles(source);
  const { model, warnings } = autoRig(source, { roles });
  const rest = pose(model);

  it('cuts each sleeve out of the body and hangs it from a shoulder', () => {
    expect(roles.get('hand L')).toBe('arm');
    const found = cutPaintedArms(source, roles).arms;
    expect([...found.keys()]).toEqual(['L', 'R']);
    for (const s of ['L', 'R']) {
      expect(model.meshes.some((m) => m.id === `body_Arm${s}`)).toBe(true);
      expect(model.meshes.some((m) => m.id === `body_Forearm${s}`)).toBe(true);
    }
    const names = model.deformers.map((d) => d.name);
    expect(names).toEqual(expect.arrayContaining(['Arm L', 'Forearm L', 'Hand L', 'Arm R']));
    expect(model.glue?.length).toBeGreaterThanOrEqual(4);
    expect(warnings.join(' ')).not.toMatch(/arm/i);
  });

  it('looks exactly as drawn at rest', () => {
    const all = boundsOf(rest.positions, [
      'body',
      'body_ArmL',
      'body_ForearmL',
      'body_ArmR',
      'body_ForearmR',
    ]);
    expect(all).toEqual({
      minX: expect.closeTo(-330, 3),
      maxX: expect.closeTo(330, 3),
      minY: expect.closeTo(80, 3),
      maxY: expect.closeTo(590, 3),
    });
    expect(box(rest, 'hand L')).toMatchObject({
      x: expect.closeTo(-320, 3),
      y: expect.closeTo(615, 3),
    });
  });

  it('swings the sleeve and hand together, with the shoulder seam closed', () => {
    const out = pose(model, { ParamArmLA: 10 });
    expect(box(out, 'hand L').x).toBeLessThan(box(rest, 'hand L').x - 40);
    expect(box(out, 'body_ForearmL').x).toBeLessThan(box(rest, 'body_ForearmL').x - 40);
    // The other side and the torso's far side stay put.
    expect(box(out, 'hand R').x).toBeCloseTo(box(rest, 'hand R').x, 3);
    expect(boundsOf(out.positions, ['body']).maxX).toBeCloseTo(
      boundsOf(rest.positions, ['body']).maxX,
      3,
    );
    // Every glued pair sits together.
    for (const g of model.glue ?? []) {
      const a = out.positions.get(g.meshes[0])!;
      const b = out.positions.get(g.meshes[1])!;
      for (let k = 0; k < g.pairs.length; k += 2)
        expect(
          Math.hypot(
            a[g.pairs[k]! * 2]! - b[g.pairs[k + 1]! * 2]!,
            a[g.pairs[k]! * 2 + 1]! - b[g.pairs[k + 1]! * 2 + 1]!,
          ),
        ).toBeLessThan(1e-3);
    }
  });

  it('bends the sleeve at the elbow, carrying the hand', () => {
    const bent = pose(model, { ParamForearmL: 5 });
    expect(box(bent, 'hand L').x).toBeLessThan(box(rest, 'hand L').x - 10);
    // The upper arm stays, but for its end, which the glue keeps on the forearm.
    expect(Math.abs(box(bent, 'body_ArmL').x - box(rest, 'body_ArmL').x)).toBeLessThan(5);
    // The upper half of the range brings the hand up.
    const up = pose(model, { ParamForearmL: 10 });
    expect(box(up, 'hand L').y).toBeLessThan(box(rest, 'hand L').y - 30);
  });

  it('leaves a flared skirt and stray paint behind when the arm lifts', () => {
    const flared = structuredClone(source);
    // The skirt flares past the straight cut, towards the sleeve.
    const [skirt] = flared.meshes.splice(
      flared.meshes.findIndex((m) => m.id === 'body'),
      1,
    );
    const p = [...skirt!.keyforms.forms[0]!.positions, -210, 480, -100, 480];
    flared.meshes.push(polygonMesh('body', p, [...skirt!.indices, 2, 11, 12, 2, 12, 3]));
    // A fleck of paint by the chest, on the hand's layer.
    flared.meshes.splice(
      flared.meshes.findIndex((m) => m.id === 'hand L'),
      1,
      polygonMesh(
        'hand L',
        [-350, 590, -290, 590, -290, 640, -350, 640, -60, 200, -56, 200, -56, 206],
        [0, 1, 2, 0, 2, 3, 4, 5, 6],
      ),
    );
    const rig = autoRig(flared, { roles: guessRoles(flared) }).model;
    const still = pose(rig);
    const lifted = pose(rig, { ParamArmLA: 10 });
    // The flare's tip is still the skirt's, and stays.
    expect(boundsOf(still.positions, ['body']).minX).toBeCloseTo(-210, 3);
    expect(boundsOf(lifted.positions, ['body']).minX).toBeCloseTo(-210, 3);
    // The arm's pieces are each in one piece.
    for (const id of ['body_ArmL', 'body_ForearmL', 'hand L']) {
      const mesh = rig.meshes.find((m) => m.id === id)!;
      expect(meshIslands(mesh.indices, mesh.uvs.length / 2), id).toHaveLength(1);
    }
    // The fleck stays by the chest; the hand goes up.
    expect(box(lifted, 'hand L_BodyL').y).toBeCloseTo(box(still, 'hand L_BodyL').y, -2);
    expect(box(lifted, 'hand L').y).toBeLessThan(box(still, 'hand L').y - 100);
  });

  it('leaves arms drawn on their own as they are', () => {
    const own = character();
    own.meshes.splice(2, 0, rect('arm L', -190, 90, 40, 200), rect('arm R', 150, 90, 40, 200));
    expect(cutPaintedArms(own, guessRoles(own)).arms.size).toBe(0);
  });
});

describe('raisingAngle', () => {
  it('is gentle up to half the range, then lifts far', () => {
    expect(raisingAngle(-10, 2, 95)).toBe(-20);
    expect(raisingAngle(2.5, 2, 95)).toBe(5);
    expect(raisingAngle(5, 2, 95)).toBe(10);
    expect(raisingAngle(10, 2, 95)).toBe(95);
    expect(raisingAngle(10, -2, -95)).toBe(-95);
    expect(raisingAngle(10, 3)).toBe(30);
  });
});

describe('breathing', () => {
  it('swells the chest, leaving the neck, shoulders and waist alone', () => {
    // Shoulder line at 0, chest half-width 100, faces 100 tall.
    const swell = breathMove(0, 0, 100, 100);
    const [cx, cy] = swell(30, 80, 1);
    expect(cy).toBeLessThan(80 - 5);
    expect(cx).toBeGreaterThan(30);
    for (const [x, y] of [
      [0, -30], // the neck
      [120, 80], // past the shoulder, where the arm hangs
      [0, 180], // the waist
    ] as const)
      expect(swell(x, y, 1)).toEqual([x, y]);
    expect(swell(30, 80, 0)).toEqual([30, 80]);
  });

  it("keys the body mesh's own vertices; the head stays still", () => {
    const source = character();
    // A body dense enough to bend: a 7 by 7 grid of points.
    const points: number[] = [];
    const indices: number[] = [];
    const n = 7;
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) points.push(-150 + (300 * c) / (n - 1), 80 + (300 * r) / (n - 1));
    for (let r = 0; r + 1 < n; r++)
      for (let c = 0; c + 1 < n; c++) {
        const i = r * n + c;
        indices.push(i, i + 1, i + n, i + 1, i + n + 1, i + n);
      }
    source.meshes.splice(
      source.meshes.findIndex((m) => m.id === 'body'),
      1,
      polygonMesh('body', points, indices),
    );
    const rigged = autoRig(source, { roles: guessRoles(source) }).model;
    const rest = pose(rigged);
    const breath = pose(rigged, { ParamBreath: 1 });
    const before = rest.positions.get('body')!;
    const after = breath.positions.get('body')!;
    const lift = (i: number) => before[i * 2 + 1]! - after[i * 2 + 1]!;
    // A point on the chest rises; the top row, at the neck, stays (this body
    // is short, all of it chest below that).
    expect(Math.max(...Array.from({ length: n * n }, (_, i) => lift(i)))).toBeGreaterThan(5);
    for (let c = 0; c < n; c++) expect(lift(c)).toBeCloseTo(0, 6);
    expect(box(breath, 'face').y).toBeCloseTo(box(rest, 'face').y, 6);
    const body = rigged.meshes.find((m) => m.id === 'body')!;
    expect(body.keyforms.parameters).toContain('ParamBreath');
  });
});

describe('autoRig with each eye painted whole on one layer', () => {
  const source = character();
  // No white or iris of their own: each eye is one layer, taken for its lids.
  source.meshes = source.meshes
    .filter((m) => !/^(eye white|iris|lashes)/.test(m.id))
    .concat([rect('left eye', -72, -95, 54, 35), rect('right eye', 18, -95, 54, 35)]);
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });

  it('closes each eye on blink and carries it with the head', () => {
    expect(roles.get('left eye')).toBe('eyelid');
    const rest = pose(model);
    const shut = pose(model, { ParamEyeLOpen: 0, ParamEyeROpen: 0 });
    for (const id of ['left eye', 'right eye']) {
      expect(model.meshes.find((m) => m.id === id)?.parentDeformer).not.toBeNull();
      expect(box(shut, id).h).toBeLessThan(box(rest, id).h * 0.3);
    }
    const turned = pose(model, { ParamAngleX: 30 });
    expect(Math.abs(box(turned, 'left eye').x - box(rest, 'left eye').x)).toBeGreaterThan(3);
  });
});

describe('guessRoles and backdrops', () => {
  it('leaves a background layer alone, by name or because it fills the canvas', () => {
    const source = character();
    source.meshes.unshift(
      rect('Background', -400, -400, 300, 300),
      rect('Layer 1', -500, -500, 1000, 1000),
    );
    const roles = guessRoles(source);
    expect(roles.get('Background')).toBe('ignore');
    expect(roles.get('Layer 1')).toBe('ignore');
    expect(roles.get('body')).toBe('body');
    for (const name of ['bg', 'BG sky', '背景', 'backdrop'])
      expect(guessRoles({ ...source, meshes: [rect(name, 0, 0, 1, 1)] }).get(name)).toBe('ignore');
  });
});

describe('autoRig with a mouth painted open', () => {
  const source = character();
  // An open outline, 50 wide and 30 tall, around its inside.
  source.meshes = source.meshes
    .filter((m) => m.id !== 'mouth' && m.id !== 'mouth inside')
    .concat([rect('mouth inside', -20, 4, 40, 22), rect('mouth', -25, 0, 50, 30)]);
  const { model } = autoRig(source, { roles: guessRoles(source) });

  it('tells an open outline from a lip line', () => {
    const lips = { minX: -25, maxX: 25, minY: 0, maxY: 30 };
    const inside = { minX: -20, maxX: 20, minY: 4, maxY: 26 };
    expect(isPaintedOpenMouth(lips, inside, true)).toBe(true);
    expect(isPaintedOpenMouth(lips, inside, false)).toBe(false);
    // A flat lip line, with the inside drawn bigger below it.
    const line = { minX: -25, maxX: 25, minY: 0, maxY: 6 };
    expect(isPaintedOpenMouth(line, { ...inside, maxY: 40 }, true)).toBe(false);
  });

  it('is closed to its upper lip at rest and as painted when open', () => {
    const rest = pose(model);
    const open = pose(model, { ParamMouthOpenY: 1 });
    expect(box(rest, 'mouth').h).toBeLessThan(30 * 0.25);
    // The upper lip stays where it was painted.
    expect(boundsOf(rest.positions, ['mouth']).minY).toBeCloseTo(0, 3);
    expect(box(open, 'mouth').h).toBeCloseTo(30, 3);
    expect(rest.opacity.get('mouth inside') ?? 0).toBe(0);
    expect(open.opacity.get('mouth inside')).toBe(1);
  });

  it('keeps the painted mouth when rigged again', () => {
    const again = autoRig(model, { roles: guessRoles(model) }).model;
    for (const values of [
      {},
      { ParamMouthOpenY: 1 },
      { ParamMouthOpenY: 0.5, ParamMouthForm: 1 },
    ]) {
      const once = pose(model, values);
      const twice = pose(again, values);
      for (const id of ['mouth', 'mouth inside']) {
        // An invisible mesh (the inside, closed) is left out of a pose.
        const a = once.positions.get(id);
        const b = twice.positions.get(id);
        expect(b === undefined).toBe(a === undefined);
        if (!a || !b) continue;
        for (let i = 0; i < a.length; i++) expect(b[i]).toBeCloseTo(a[i]!, 3);
      }
    }
  });
});

describe('autoRig with an arm drawn in one piece', () => {
  const source = character();
  // A sleeve with the hand, 40 wide and 450 long, as a 2 by 18 grid.
  const points: number[] = [];
  const indices: number[] = [];
  const rows = 18;
  for (let r = 0; r <= rows; r++)
    points.push(-200, 70 + (450 * r) / rows, -160, 70 + (450 * r) / rows);
  for (let r = 0; r < rows; r++) {
    const i = r * 2;
    indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }
  source.meshes.push(polygonMesh('Left Sleeve & Hand', points, indices));
  const roles = guessRoles(source);
  const { model } = autoRig(source, { roles });

  it('cuts it at the elbow and the wrist, and glues the seams', () => {
    expect(roles.get('Left Sleeve & Hand')).toBe('arm');
    const names = model.meshes.map((m) => m.name);
    expect(names).toContain('Left Sleeve & Hand upper arm');
    expect(names).toContain('Left Sleeve & Hand forearm');
    expect(names).toContain('Left Sleeve & Hand hand');
    for (const d of ['Arm L', 'Forearm L', 'Hand L'])
      expect(model.deformers.map((x) => x.name)).toContain(d);
    expect(model.glue?.filter((g) => g.name.startsWith('Left Sleeve')).length).toBe(2);
  });

  it('bends at the elbow: the upper arm stays, the seam holds', () => {
    const rest = pose(model);
    const bent = pose(model, { ParamForearmL: 10 });
    const id = (name: string) => model.meshes.find((m) => m.name === name)!.id;
    const upper = id('Left Sleeve & Hand upper arm');
    const hand = id('Left Sleeve & Hand hand');
    expect(box(bent, upper).x).toBeCloseTo(box(rest, upper).x, 3);
    expect(Math.abs(box(bent, hand).x - box(rest, hand).x)).toBeGreaterThan(10);
    for (const g of model.glue ?? []) {
      const [a, b] = g.meshes.map((m) => bent.positions.get(m)!);
      for (let k = 0; k * 2 + 1 < g.pairs.length; k++) {
        const i = g.pairs[k * 2]!;
        const j = g.pairs[k * 2 + 1]!;
        expect(Math.hypot(a![i * 2]! - b![j * 2]!, a![i * 2 + 1]! - b![j * 2 + 1]!)).toBeLessThan(
          1,
        );
      }
    }
  });

  it('still bends after rigging again', () => {
    const again = autoRig(model, { roles: guessRoles(model) }).model;
    for (const d of ['Arm L', 'Forearm L', 'Hand L'])
      expect(again.deformers.map((x) => x.name)).toContain(d);
  });

  it('leaves a hand alone, and arms drawn in pieces', () => {
    const short = character();
    short.meshes.push(rect('hand L', -200, 70, 40, 120));
    expect(cutWholeArms(short, guessRoles(short)).arms.size).toBe(0);
    const pieces = character();
    pieces.meshes.push(rect('arm L', -200, 70, 40, 250), rect('forearm L', -200, 320, 40, 200));
    expect(cutWholeArms(pieces, guessRoles(pieces)).arms.size).toBe(0);
  });
});

describe('isHand', () => {
  it('does not take a forearm or upper arm cut from a sleeve-and-hand layer for the hand', () => {
    const named = (name: string) => {
      const m = character();
      m.meshes = [rect(name, 0, 0, 1, 1)];
      return isHand(m, name);
    };
    expect(named('Sleeve & Hand')).toBe(true);
    expect(named('Sleeve & Hand hand')).toBe(true);
    expect(named('Sleeve & Hand forearm')).toBe(false);
    expect(named('Sleeve & Hand upper arm')).toBe(false);
  });
});

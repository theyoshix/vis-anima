/**
 * Changing the deformer hierarchy: creating warp and rotation deformers
 * around objects, moving objects to another deformer, and deleting
 * deformers. Every operation keeps the model looking the same: children's
 * keyforms are converted into their new parent's space.
 *
 * @module
 */
import {
  createDefaultParameterValues,
  type Deformer,
  type Id,
  type Model,
  type PointTransform,
  type RotationDeformer,
  type WarpDeformer,
} from '@vis-anima/core';
import { formParameterValues, setForm } from './grid.js';
import { formPoints, parentDeformerOf } from './keyform-edit.js';
import { findObject, gridOf, uniqueId, updateDeformer, updateMesh } from './objects.js';
import { invertPoint, measureSpaceAngle, poseDeformers, spaceTransform } from './rig-pose.js';

/** Raised when a hierarchy change is not allowed. */
export class HierarchyError extends Error {
  /**
   * Creates the error.
   *
   * @param message - What went wrong.
   */
  constructor(message: string) {
    super(message);
    this.name = 'HierarchyError';
  }
}

/** Result of creating an object. */
export interface Created {
  /** The new model. */
  model: Model;
  /** Id of the new object. */
  id: Id;
}

/**
 * Checks whether one deformer is inside another (directly or further down).
 *
 * @param model - The model.
 * @param id - The possible descendant.
 * @param ancestor - The possible ancestor deformer.
 * @returns True when `ancestor` is a parent, grandparent and so on of `id`.
 */
export function isInside(model: Model, id: Id, ancestor: Id): boolean {
  const byId = new Map(model.deformers.map((d) => [d.id, d]));
  const start = findObject(model, id);
  let current = start ? parentDeformerOf(start) : null;
  for (let guard = 0; current && guard <= model.deformers.length; guard++) {
    if (current === ancestor) return true;
    current = byId.get(current)?.parentDeformer ?? null;
  }
  return false;
}

/**
 * Lists the meshes and deformers directly inside a deformer.
 *
 * @param model - The model.
 * @param deformer - Deformer id, or null for canvas space.
 * @returns Child ids, deformers first.
 */
export function childrenOf(model: Model, deformer: Id | null): Id[] {
  return [
    ...model.deformers.filter((d) => d.parentDeformer === deformer).map((d) => d.id),
    ...model.meshes.filter((m) => m.parentDeformer === deformer).map((m) => m.id),
  ];
}

/**
 * Parameter values at which a form sits: the defaults, overridden by the
 * form's own keys. Used to pose parents consistently with each form.
 *
 * @param model - The model.
 * @param id - Object id.
 * @param formIndex - The form.
 * @returns A value lookup.
 */
function formValues(model: Model, id: Id, formIndex: number): (p: Id) => number {
  const defaults = createDefaultParameterValues(model);
  const found = findObject(model, id);
  const own = found ? formParameterValues(gridOf(found), formIndex) : new Map<Id, number>();
  return (p) => own.get(p) ?? defaults.get(p) ?? 0;
}

/**
 * Finds a starting point for inverting a transform: the best of a coarse
 * sample of local points. Warp spaces run 0 to 1, so the sample covers a
 * little more than that; other spaces start from the target itself.
 *
 * @param transform - Local space to canvas.
 * @param target - The canvas point.
 * @param isWarp - True when the space is a warp lattice.
 * @returns A local point near the answer.
 */
function initialGuess(
  transform: PointTransform,
  target: readonly [number, number],
  isWarp: boolean,
): [number, number] {
  if (!isWarp) return [0, 0];
  let best: [number, number] = [0.5, 0.5];
  let bestDist = Infinity;
  for (let i = 0; i <= 12; i++) {
    for (let j = 0; j <= 12; j++) {
      const u = -0.5 + (i / 12) * 2;
      const v = -0.5 + (j / 12) * 2;
      const [x, y] = transform(u, v);
      const dist = (x - target[0]) ** 2 + (y - target[1]) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = [u, v];
      }
    }
  }
  return best;
}

/**
 * Moves a mesh or deformer into another deformer (or onto the canvas),
 * converting every keyform so it looks the same. Each keyform is converted
 * with the deformers posed at that keyform's own parameter values.
 *
 * Moving rotation deformers keeps their on-canvas angle. Changes of scale
 * between old and new parent rotation deformers are not compensated.
 *
 * @param model - The model.
 * @param id - The mesh or deformer to move.
 * @param parent - New parent deformer id, or null for the canvas.
 * @returns The new model.
 * @throws HierarchyError when the object does not exist, the parent is not a
 *   deformer, or a deformer would end up inside itself.
 */
export function reparent(model: Model, id: Id, parent: Id | null): Model {
  const found = findObject(model, id);
  if (!found || found.kind === 'part') throw new HierarchyError(`No mesh or deformer "${id}".`);
  if (parent !== null && !model.deformers.some((d) => d.id === parent))
    throw new HierarchyError(`No deformer "${parent}".`);
  if (parent === id || (parent !== null && isInside(model, parent, id)))
    throw new HierarchyError('A deformer cannot be moved inside itself.');
  const oldParent = parentDeformerOf(found);
  if (oldParent === parent) return model;
  const parentIsWarp = model.deformers.some((d) => d.id === parent && d.kind === 'warp');

  if (found.kind === 'rotation') {
    const d = found.object;
    let baseAngle = d.baseAngle;
    const forms = d.keyforms.forms.map((form, i) => {
      const posed = poseDeformers(model, formValues(model, id, i));
      const from = spaceTransform(posed, oldParent);
      const to = spaceTransform(posed, parent);
      const canvas = from(form.originX, form.originY);
      const [originX, originY] = invertPoint(to, canvas, initialGuess(to, canvas, parentIsWarp));
      const oldParentAngle =
        oldParent === null ? 0 : measureSpaceAngle(from, form.originX, form.originY) - d.baseAngle;
      const newMeasured = measureSpaceAngle(to, originX, originY);
      if (i === 0 && parent !== null) baseAngle = newMeasured - oldParentAngle;
      const newParentAngle = parent === null ? 0 : newMeasured - baseAngle;
      return { ...form, originX, originY, angle: form.angle + oldParentAngle - newParentAngle };
    });
    return updateDeformer(model, id, () => ({
      ...d,
      parentDeformer: parent,
      baseAngle,
      keyforms: { ...d.keyforms, forms },
    }));
  }

  /**
   * Converts one form's points from the old parent's space to the new one's.
   *
   * @param points - Points in the old parent's space.
   * @param formIndex - The form, for its parameter values.
   * @returns Points in the new parent's space.
   */
  const convert = (points: Float32Array, formIndex: number): Float32Array => {
    const posed = poseDeformers(model, formValues(model, id, formIndex));
    const from = spaceTransform(posed, oldParent);
    const to = spaceTransform(posed, parent);
    const out = new Float32Array(points.length);
    let guess: [number, number] | null = null;
    for (let i = 0; i + 1 < points.length; i += 2) {
      const canvas = from(points[i] as number, points[i + 1] as number);
      // Neighbouring points are usually close, so the last answer is a good start.
      const start = guess ?? initialGuess(to, canvas, parentIsWarp);
      let local = invertPoint(to, canvas, start);
      const [cx, cy] = to(local[0], local[1]);
      if (Math.hypot(cx - canvas[0], cy - canvas[1]) > 1e-5)
        local = invertPoint(to, canvas, initialGuess(to, canvas, parentIsWarp));
      out[i] = local[0];
      out[i + 1] = local[1];
      guess = local;
    }
    return out;
  };

  if (found.kind === 'mesh') {
    return updateMesh(model, id, (m) => ({
      ...m,
      parentDeformer: parent,
      keyforms: {
        ...m.keyforms,
        forms: m.keyforms.forms.map((f, i) => ({ ...f, positions: convert(f.positions, i) })),
      },
    }));
  }
  return updateDeformer(model, id, (d) =>
    d.kind === 'warp'
      ? {
          ...d,
          parentDeformer: parent,
          keyforms: {
            ...d.keyforms,
            forms: d.keyforms.forms.map((f, i) => ({ ...f, points: convert(f.points, i) })),
          },
        }
      : d,
  );
}

/**
 * Drops objects whose ancestor deformer is also in the list (they move with it).
 *
 * @param model - The model.
 * @param ids - Object ids.
 * @returns The outermost objects, in their original order.
 */
function outermost(model: Model, ids: readonly Id[]): Id[] {
  const unique = [...new Set(ids)];
  return unique.filter((id) => !unique.some((other) => other !== id && isInside(model, id, other)));
}

/** Result of gathering children under one parent. */
interface GatheredChildren {
  /** The updated model. */
  model: Model;
  /** The shared parent deformer, or null for the canvas. */
  parent: Id | null;
  /** The children, outermost only. */
  children: Id[];
}

/**
 * Puts children under one common parent (the first child's) so a new
 * deformer can be inserted between them and that parent.
 *
 * @param model - The model.
 * @param children - Mesh and deformer ids.
 * @returns The model with the children under one parent, and that parent.
 * @throws HierarchyError when a child is missing or is a part.
 */
function gatherChildren(model: Model, children: readonly Id[]): GatheredChildren {
  const ids = outermost(model, children);
  if (ids.length === 0) throw new HierarchyError('Select at least one mesh or deformer.');
  const first = findObject(model, ids[0] as Id);
  if (!first || first.kind === 'part') throw new HierarchyError(`No mesh or deformer "${ids[0]}".`);
  const parent = parentDeformerOf(first);
  let next = model;
  for (const id of ids) {
    const o = findObject(next, id);
    if (!o || o.kind === 'part') throw new HierarchyError(`No mesh or deformer "${id}".`);
    if (parentDeformerOf(o) !== parent) next = reparent(next, id, parent);
  }
  return { model: next, parent, children: ids };
}

/**
 * The part shared by all children, or the first child's part.
 *
 * @param model - The model.
 * @param ids - Child ids.
 * @returns A part id, or null.
 */
function commonPart(model: Model, ids: readonly Id[]): Id | null {
  const parts = ids.map((id) => {
    const o = findObject(model, id);
    return o && o.kind !== 'part' ? o.object.part : null;
  });
  return parts[0] ?? null;
}

/** An axis-aligned box. */
export interface Bounds {
  /** Smallest x. */
  minX: number;
  /** Smallest y. */
  minY: number;
  /** Largest x. */
  maxX: number;
  /** Largest y. */
  maxY: number;
}

/**
 * Bounding box of all keyform points of some objects, in their shared parent's space.
 *
 * @param model - The model.
 * @param ids - Object ids.
 * @returns Minimum and maximum x and y.
 */
export function boundsInParentSpace(model: Model, ids: readonly Id[]): Bounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const id of ids) {
    const o = findObject(model, id);
    if (!o) continue;
    const count = gridOf(o).forms.length;
    for (let f = 0; f < count; f++) {
      const pts = formPoints(o, f);
      for (let i = 0; i + 1 < pts.length; i += 2) {
        const x = pts[i] as number;
        const y = pts[i + 1] as number;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  return { minX, minY, maxX, maxY };
}

/** Options for {@link createWarpDeformer}. */
export interface CreateWarpOptions {
  /** Meshes and deformers to put inside the new deformer. */
  children: readonly Id[];
  /** Display name; defaults to the new id. */
  name?: string;
  /** Lattice rows. Defaults to 5. */
  rows?: number;
  /** Lattice columns. Defaults to 5. */
  columns?: number;
  /** Extra room around the children, as a fraction of their size. Defaults to 0.1. */
  margin?: number;
}

/**
 * Creates a warp deformer whose lattice covers some objects, and moves them
 * into it. The new deformer takes the place of the children's parent, so
 * the conversion is exact: the lattice is a regular grid in that parent's
 * space.
 *
 * @param model - The model.
 * @param options - Children, name and lattice size.
 * @returns The new model and the deformer's id.
 * @throws HierarchyError when no valid children are given.
 */
export function createWarpDeformer(model: Model, options: CreateWarpOptions): Created {
  const rows = Math.max(1, Math.round(options.rows ?? 5));
  const columns = Math.max(1, Math.round(options.columns ?? 5));
  const gathered = gatherChildren(model, options.children);
  let next = gathered.model;
  const { parent, children } = gathered;
  const box = boundsInParentSpace(next, children);
  const margin = options.margin ?? 0.1;
  const size = Math.max(box.maxX - box.minX, box.maxY - box.minY, 1e-3);
  const w = Math.max(box.maxX - box.minX, size * 0.05);
  const h = Math.max(box.maxY - box.minY, size * 0.05);
  const minX = box.minX - w * margin;
  const minY = box.minY - h * margin;
  const width = w * (1 + 2 * margin);
  const height = h * (1 + 2 * margin);

  const points = new Float32Array((rows + 1) * (columns + 1) * 2);
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= columns; c++) {
      const i = (r * (columns + 1) + c) * 2;
      points[i] = minX + (c / columns) * width;
      points[i + 1] = minY + (r / rows) * height;
    }
  }
  const id = uniqueId(next, 'Warp');
  const warp: WarpDeformer = {
    id,
    name: options.name ?? id,
    kind: 'warp',
    part: commonPart(next, children),
    parentDeformer: parent,
    rows,
    columns,
    keyforms: { parameters: [], keys: [], forms: [{ points, opacity: 1 }] },
  };
  next = { ...next, deformers: [...next.deformers, warp] };

  /**
   * Maps points from the parent's space into the new lattice's 0 to 1 space.
   *
   * @param src - Points in the parent's space.
   * @returns Points in lattice space.
   */
  const toLattice = (src: Float32Array): Float32Array => {
    const out = new Float32Array(src.length);
    for (let i = 0; i + 1 < src.length; i += 2) {
      out[i] = ((src[i] as number) - minX) / width;
      out[i + 1] = ((src[i + 1] as number) - minY) / height;
    }
    return out;
  };

  for (const childId of children) {
    const o = findObject(next, childId);
    if (!o) continue;
    if (o.kind === 'mesh') {
      next = updateMesh(next, childId, (m) => ({
        ...m,
        parentDeformer: id,
        keyforms: {
          ...m.keyforms,
          forms: m.keyforms.forms.map((f) => ({ ...f, positions: toLattice(f.positions) })),
        },
      }));
    } else if (o.kind === 'warp') {
      next = updateDeformer(next, childId, (d) =>
        d.kind === 'warp'
          ? {
              ...d,
              parentDeformer: id,
              keyforms: {
                ...d.keyforms,
                forms: d.keyforms.forms.map((f) => ({ ...f, points: toLattice(f.points) })),
              },
            }
          : d,
      );
    } else if (o.kind === 'rotation') {
      next = reparent(next, childId, id);
    }
  }
  return { model: next, id };
}

/** Options for {@link createRotationDeformer}. */
export interface CreateRotationOptions {
  /** Meshes and deformers to put inside the new deformer. */
  children: readonly Id[];
  /** Display name; defaults to the new id. */
  name?: string;
  /** Pivot in the children's parent space. Defaults to the centre of the children. */
  origin?: readonly [number, number];
}

/**
 * Creates a rotation deformer with its pivot at the children's centre (or a
 * given point), and moves the children into it.
 *
 * @param model - The model.
 * @param options - Children, name and pivot.
 * @returns The new model and the deformer's id.
 * @throws HierarchyError when no valid children are given.
 */
export function createRotationDeformer(model: Model, options: CreateRotationOptions): Created {
  const gathered = gatherChildren(model, options.children);
  let next = gathered.model;
  const { parent, children } = gathered;
  const box = boundsInParentSpace(next, children);
  const origin = options.origin ?? [(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2];
  const defaults = createDefaultParameterValues(next);
  const posed = poseDeformers(next, (p) => defaults.get(p) ?? 0);
  const id = uniqueId(next, 'Rotation');
  const rotation: RotationDeformer = {
    id,
    name: options.name ?? id,
    kind: 'rotation',
    part: commonPart(next, children),
    parentDeformer: parent,
    baseAngle: measureSpaceAngle(spaceTransform(posed, parent), origin[0], origin[1]),
    keyforms: {
      parameters: [],
      keys: [],
      forms: [
        {
          originX: origin[0],
          originY: origin[1],
          angle: 0,
          scale: 1,
          opacity: 1,
          flipX: false,
          flipY: false,
        },
      ],
    },
  };
  next = { ...next, deformers: [...next.deformers, rotation] };
  for (const childId of children) next = reparent(next, childId, id);
  return { model: next, id };
}

/**
 * Deletes a deformer. Its children move to its parent, keeping their look
 * at each of their keyforms.
 *
 * @param model - The model.
 * @param id - Deformer id.
 * @returns The new model.
 * @throws HierarchyError when there is no such deformer.
 */
export function deleteDeformer(model: Model, id: Id): Model {
  const d = model.deformers.find((x) => x.id === id);
  if (!d) throw new HierarchyError(`No deformer "${id}".`);
  let next = model;
  for (const child of childrenOf(model, id)) next = reparent(next, child, d.parentDeformer);
  return { ...next, deformers: next.deformers.filter((x) => x.id !== id) };
}

/**
 * Changes a warp deformer's lattice size, resampling every keyform so the
 * lattice keeps its shape.
 *
 * @param model - The model.
 * @param id - Warp deformer id.
 * @param rows - New row count.
 * @param columns - New column count.
 * @returns The new model.
 */
export function resizeWarpLattice(model: Model, id: Id, rows: number, columns: number): Model {
  return updateDeformer(model, id, (d): Deformer => {
    if (d.kind !== 'warp') return d;
    const r2 = Math.max(1, Math.round(rows));
    const c2 = Math.max(1, Math.round(columns));
    if (r2 === d.rows && c2 === d.columns) return d;
    let grid = d.keyforms;
    grid.forms.forEach((form, i) => {
      const points = new Float32Array((r2 + 1) * (c2 + 1) * 2);
      const stride = d.columns + 1;
      for (let r = 0; r <= r2; r++) {
        for (let c = 0; c <= c2; c++) {
          // Bilinear sample of the old lattice at this point.
          const gx = (c / c2) * d.columns;
          const gy = (r / r2) * d.rows;
          const c0 = Math.min(d.columns - 1, Math.floor(gx));
          const r0 = Math.min(d.rows - 1, Math.floor(gy));
          const fx = gx - c0;
          const fy = gy - r0;
          for (let axis = 0; axis < 2; axis++) {
            /**
             * Reads one old lattice coordinate.
             *
             * @param rr - Row.
             * @param cc - Column.
             * @returns The coordinate.
             */
            const p = (rr: number, cc: number): number =>
              form.points[(rr * stride + cc) * 2 + axis] ?? 0;
            points[(r * (c2 + 1) + c) * 2 + axis] =
              p(r0, c0) * (1 - fx) * (1 - fy) +
              p(r0, c0 + 1) * fx * (1 - fy) +
              p(r0 + 1, c0) * (1 - fx) * fy +
              p(r0 + 1, c0 + 1) * fx * fy;
          }
        }
      }
      grid = setForm(grid, i, { ...form, points });
    });
    return { ...d, rows: r2, columns: c2, keyforms: grid };
  });
}

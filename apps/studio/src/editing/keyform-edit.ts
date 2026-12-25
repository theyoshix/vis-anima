/**
 * Editing the shape of one keyform: moving mesh vertices, warp lattice
 * points and rotation pivots, and turning rotation deformers.
 *
 * Points are handled uniformly as x, y pairs in the object's parent space:
 * a mesh's vertices, a warp's lattice points, or a rotation deformer's pivot
 * (one point).
 *
 * @module
 */
import type { Id, Model, PointTransform, RotationDeformerForm } from '@vis-anima/core';
import { setForm } from './grid.js';
import { findObject, updateDeformer, updateMesh, type RigObject } from './objects.js';
import { transformPoints } from './point-transform.js';

/**
 * The deformer an object sits in.
 *
 * @param object - The object.
 * @returns Parent deformer id, or null for canvas space (and for parts).
 */
export function parentDeformerOf(object: RigObject): Id | null {
  return object.kind === 'part' ? null : object.object.parentDeformer;
}

/**
 * The editable points of one form, in the object's parent space.
 *
 * @param object - The object.
 * @param formIndex - The form.
 * @returns A copy of the points; empty for parts or a missing form.
 */
export function formPoints(object: RigObject, formIndex: number): Float32Array {
  switch (object.kind) {
    case 'mesh': {
      const form = object.object.keyforms.forms[formIndex];
      return form ? form.positions.slice() : new Float32Array();
    }
    case 'warp': {
      const form = object.object.keyforms.forms[formIndex];
      return form ? form.points.slice() : new Float32Array();
    }
    case 'rotation': {
      const form = object.object.keyforms.forms[formIndex];
      return form ? new Float32Array([form.originX, form.originY]) : new Float32Array();
    }
    case 'part':
      return new Float32Array();
  }
}

/**
 * Replaces the editable points of one form.
 *
 * @param model - The model.
 * @param id - Object id.
 * @param formIndex - The form.
 * @param points - New points in parent space, as returned by {@link formPoints}.
 * @returns The new model; unchanged when the object or form does not exist.
 */
export function setFormPoints(
  model: Model,
  id: Id,
  formIndex: number,
  points: Float32Array,
): Model {
  const found = findObject(model, id);
  if (!found) return model;
  switch (found.kind) {
    case 'mesh':
      return updateMesh(model, id, (m) => {
        const form = m.keyforms.forms[formIndex];
        if (!form || points.length !== form.positions.length) return m;
        return { ...m, keyforms: setForm(m.keyforms, formIndex, { ...form, positions: points }) };
      });
    case 'warp':
      return updateDeformer(model, id, (d) => {
        if (d.kind !== 'warp') return d;
        const form = d.keyforms.forms[formIndex];
        if (!form || points.length !== form.points.length) return d;
        return { ...d, keyforms: setForm(d.keyforms, formIndex, { ...form, points }) };
      });
    case 'rotation':
      return setRotationForm(model, id, formIndex, {
        originX: points[0] ?? 0,
        originY: points[1] ?? 0,
      });
    case 'part':
      return model;
  }
}

/**
 * Changes fields of one rotation deformer form.
 *
 * @param model - The model.
 * @param id - Rotation deformer id.
 * @param formIndex - The form.
 * @param patch - Fields to change.
 * @returns The new model.
 */
export function setRotationForm(
  model: Model,
  id: Id,
  formIndex: number,
  patch: Partial<RotationDeformerForm>,
): Model {
  return updateDeformer(model, id, (d) => {
    if (d.kind !== 'rotation') return d;
    const form = d.keyforms.forms[formIndex];
    if (!form) return d;
    return { ...d, keyforms: setForm(d.keyforms, formIndex, { ...form, ...patch }) };
  });
}

/** What a point drag starts from. */
export interface PointDrag {
  /** Indices of the points being moved. */
  indices: readonly number[];
  /** All of the form's points in parent space when the drag began. */
  startLocal: Float32Array;
  /** The same points on the canvas when the drag began. */
  startCanvas: Float32Array;
  /** The parent space's transform to the canvas at the edited pose. */
  parent: PointTransform;
  /**
   * How much each point follows, from 0 to 1, for soft selection. Omitted
   * means the points in `indices` follow fully and no others move.
   */
  weights?: Float32Array;
}

/**
 * Moves points by a canvas offset and maps them back into parent space, so a
 * point follows the mouse exactly even inside a bent warp lattice.
 *
 * @param drag - The drag's starting state.
 * @param dx - Canvas x offset since the drag began.
 * @param dy - Canvas y offset since the drag began.
 * @returns New points for the whole form.
 */
export function dragPoints(drag: PointDrag, dx: number, dy: number): Float32Array {
  return transformPoints(drag, { kind: 'move', dx, dy });
}

/**
 * The signed angle swept from one point to another around a pivot, on the
 * canvas (y down), in degrees. Positive values match a positive rotation
 * deformer angle.
 *
 * @param origin - Pivot.
 * @param from - Where the drag started.
 * @param to - Where the pointer is now.
 * @returns Degrees from -180 to 180.
 */
export function sweptAngle(
  origin: readonly [number, number],
  from: readonly [number, number],
  to: readonly [number, number],
): number {
  const a = Math.atan2(from[1] - origin[1], from[0] - origin[0]);
  const b = Math.atan2(to[1] - origin[1], to[0] - origin[0]);
  let d = ((b - a) * 180) / Math.PI;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/**
 * Copies one form's shape onto another form of the same object, such as
 * resetting a key to the rest shape.
 *
 * @param model - The model.
 * @param id - Object id.
 * @param from - Source form index.
 * @param to - Destination form index.
 * @returns The new model.
 */
export function copyForm(model: Model, id: Id, from: number, to: number): Model {
  const found = findObject(model, id);
  if (!found || from === to) return model;
  if (found.kind === 'rotation') {
    const src = found.object.keyforms.forms[from];
    return src ? setRotationForm(model, id, to, { ...src }) : model;
  }
  const points = formPoints(found, from);
  return points.length ? setFormPoints(model, id, to, points) : model;
}

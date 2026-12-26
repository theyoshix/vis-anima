/**
 * The editor viewport: draws the posed model with WebGL, draws meshes,
 * lattices and handles on an overlay, and turns pointer input into
 * selection, pan, zoom and keyform edits.
 *
 * @module
 */
import { mapPoint } from '@vis-anima/authoring';
import { createPoseEvaluator, type Id, type Model, type PoseEvaluator } from '@vis-anima/core';
import { decodeImage } from '@vis-anima/player';
import { createRenderer, type WebGL2Renderer } from '@vis-anima/renderer';
import { useEffect, useRef, type PointerEvent, type RefObject, type WheelEvent } from 'react';
import { activeFormIndex } from '../editing/grid.js';
import {
  hitMesh,
  hitPoint,
  hitRotationHandle,
  pointsInRect,
  rotationHandleTip,
} from '../editing/hit-test.js';
import {
  dragPoints,
  formPoints,
  parentDeformerOf,
  setFormPoints,
  setRotationForm,
  sweptAngle,
  type PointDrag,
} from '../editing/keyform-edit.js';
import {
  artSizeOf,
  canvasToUv,
  distanceToMesh,
  moveVertices,
  addVertex,
} from '../editing/mesh-mode.js';
import { focusBounds } from '../editing/focus.js';
import { findObject, gridOf, type RigObject } from '../editing/objects.js';
import {
  boxHandlePositions,
  BOX_HANDLES,
  falloffWeights,
  handleOp,
  hitBoxHandle,
  nearestNeighbours,
  selectionBounds,
  transformPoints,
  type BoxHandle,
} from '../editing/point-transform.js';
import type { Bounds } from '../editing/deformers.js';
import { poseRig, spaceTransform, type RigPose } from '../editing/rig-pose.js';
import {
  panBy,
  screenMapping,
  toCanvas,
  toScreen,
  viewInside,
  viewOf,
  zoomAt,
  type ScreenMapping,
} from '../editing/viewport.js';
import type { PointerPosition } from './pointer.js';
import { isFinished, partsOf } from '../editing/parts.js';
import { createLight, type Light } from '../light.js';
import { placeRings, PoseRings, showsRings } from './PoseRings.js';
import {
  currentModel,
  editsPoints,
  studioStore,
  useStudio,
  valueLookup,
  type Studio,
} from '../store.js';

/** Pointer distance, in screen pixels, that counts as hitting a point. */
const HIT_RADIUS_PX = 8;
/** Length of a rotation deformer's angle arm, in screen pixels. */
const HANDLE_LENGTH_PX = 70;
/** Distance of the selection box's rotate knob above the box, in screen pixels. */
const ROTATE_KNOB_PX = 26;
/** In mesh mode, a click this close to the mesh (in screen pixels) adds a vertex. */
const ADD_VERTEX_REACH_PX = 60;

/** Colours of the overlay, from the theme in styles.css. */
const COLORS = {
  /** Outlines of what is pointed at, and wireframes. */
  light: '#a4ecff',
  /** What is being edited. */
  spark: '#ff9a55',
  /** Points and handles that are not selected. */
  point: '#ecfbff',
  /** The edge around points and the inside of handles. */
  ground: '#06283a',
  /** Warp lattices and glue. */
  warp: '#7df0b2',
  /** Rotation deformers. */
  rotation: '#ff9aa5',
  /** Clipping masks. */
  mask: '#ffdc7d',
} as const;

/** Width of the line around a part, in screen pixels. */
const OUTLINE_PX = 2;

/** How long a part takes to turn from light to paint, roughly, in milliseconds. */
const PAINT_MS = 260;

/** How painted each mesh is drawn, while that changes. */
interface PaintLevels {
  /** The document they are for. */
  revision: number;
  /** When they were last worked out, in milliseconds. */
  time: number;
  /** 0 for light to 1 for paint, by mesh. */
  levels: Map<Id, number>;
}

/** A pose evaluator kept for one model. */
interface CachedEvaluator {
  /** The model it was made for. */
  model: Model;
  /** The evaluator. */
  evaluator: PoseEvaluator;
}

/** A rig pose kept for one model and set of values. */
interface CachedRigPose {
  /** The model. */
  model: Model;
  /** The parameter values. */
  values: Record<Id, number>;
  /** The pose. */
  pose: RigPose;
}

/** What a pointer drag is doing. */
type DragState =
  | {
      /** Discriminator. */
      kind: 'pan';
      /** Last pointer x. */
      x: number;
      /** Last pointer y. */
      y: number;
    }
  | {
      /** Discriminator. */
      kind: 'points';
      /** Object being edited. */
      id: Id;
      /** Form being edited. */
      formIndex: number;
      /** Starting state. */
      drag: PointDrag;
      /** Pointer canvas position when the drag began. */
      start: [number, number];
    }
  | {
      /** Discriminator. */
      kind: 'transform';
      /** Object being edited. */
      id: Id;
      /** Form being edited. */
      formIndex: number;
      /** Starting state. */
      drag: PointDrag;
      /** The handle being dragged. */
      handle: BoxHandle;
      /** The selection box when the drag began. */
      box: Bounds;
      /** Pointer canvas position when the drag began. */
      start: [number, number];
    }
  | {
      /** Discriminator. */
      kind: 'rotate';
      /** Rotation deformer being edited. */
      id: Id;
      /** Form being edited. */
      formIndex: number;
      /** Pivot on the canvas. */
      origin: [number, number];
      /** Pointer canvas position when the drag began. */
      from: [number, number];
      /** Form angle when the drag began. */
      startAngle: number;
    }
  | {
      /** Discriminator. */
      kind: 'meshMove';
      /** Mesh being edited. */
      id: Id;
      /** Vertices being moved. */
      indices: number[];
      /** The mesh's vertices on the canvas when the drag began. */
      startCanvas: Float32Array;
      /** Its texture coordinates when the drag began. */
      startUvs: Float32Array;
      /** Its triangles when the drag began. */
      triangles: Uint16Array;
      /** The texture's size. */
      size: readonly [number, number];
      /** Pointer canvas position when the drag began. */
      start: [number, number];
    }
  | {
      /** Discriminator. */
      kind: 'marquee';
      /** Start screen x. */
      x0: number;
      /** Start screen y. */
      y0: number;
      /** Current screen x. */
      x1: number;
      /** Current screen y. */
      y1: number;
      /** Whether to add to the current point selection. */
      add: boolean;
      /** In mesh mode: a click without dragging adds a vertex here. */
      addVertex?: boolean;
    };

/**
 * The on-canvas points of an object that can be dragged.
 *
 * @param object - The object.
 * @param pose - The rig pose.
 * @returns Points on the canvas, or null when the object has none.
 */
function canvasPointsOf(object: RigObject, pose: RigPose): Float32Array | null {
  if (object.kind === 'mesh') return pose.meshes.get(object.object.id) ?? null;
  if (object.kind === 'warp') return pose.lattices.get(object.object.id) ?? null;
  if (object.kind === 'rotation') {
    const h = pose.rotations.get(object.object.id);
    return h ? new Float32Array(h.origin) : null;
  }
  return null;
}

/**
 * The bounding box of some points, padded slightly.
 *
 * @param pts - Canvas points.
 * @returns Min x, min y, max x, max y.
 */
function latticeBounds(pts: Float32Array): [number, number, number, number] {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i + 1 < pts.length; i += 2) {
    x0 = Math.min(x0, pts[i] as number);
    x1 = Math.max(x1, pts[i] as number);
    y0 = Math.min(y0, pts[i + 1] as number);
    y1 = Math.max(y1, pts[i + 1] as number);
  }
  return [x0, y0, x1, y1];
}

/**
 * Soft selection weights for an object's points.
 *
 * @param state - Store state, for the radius.
 * @param model - The model, for its pixel size.
 * @param pts - The object's points on the canvas.
 * @param selected - Selected point indices.
 * @returns One weight per point.
 */
function softWeights(
  state: Studio,
  model: Model,
  pts: Float32Array,
  selected: readonly number[],
): Float32Array {
  return falloffWeights(pts, selected, state.softSelection / model.canvas.pixelsPerUnit);
}

/** A selection box and the points it was measured from. */
interface SelectionBox {
  /** The box on the canvas. */
  box: Bounds;
  /** All of the object's points on the canvas. */
  pts: Float32Array;
}

/**
 * The selection box of the primary object's selected points, when it has
 * one: a mesh or warp with at least two points selected.
 *
 * @param object - The primary object, if any.
 * @param pose - The rig pose.
 * @param selected - Selected point indices.
 * @returns The box and the object's points, or null.
 */
function selectionBox(
  object: RigObject | undefined,
  pose: RigPose,
  selected: readonly number[],
): SelectionBox | null {
  if (!object || (object.kind !== 'mesh' && object.kind !== 'warp') || selected.length < 2)
    return null;
  const pts = canvasPointsOf(object, pose);
  return pts ? { box: selectionBounds(pts, selected), pts } : null;
}

/**
 * Explains why an object's shape cannot be edited at the current values.
 *
 * @param model - The model.
 * @param object - The object.
 * @returns A status message.
 */
function notOnKeyMessage(model: Model, object: RigObject): string {
  const grid = gridOf(object);
  const keys = grid.parameters
    .map((p, d) => {
      const name = model.parameters.find((x) => x.id === p)?.name ?? p;
      return `${name}: ${(grid.keys[d] ?? []).join(', ')}`;
    })
    .join('; ');
  return `${object.object.name} is between keys. Move the parameters onto a key to edit it (${keys}).`;
}

/** Two scratch canvases for drawing outlines, kept between frames. */
interface OutlineCanvases {
  /** The filled silhouette. */
  shape: CanvasRenderingContext2D;
  /** The line around it. */
  line: CanvasRenderingContext2D;
}

/**
 * Makes the scratch canvases for outlines.
 *
 * @returns The canvases, or null when 2D drawing is unavailable.
 */
function createOutlineCanvases(): OutlineCanvases | null {
  const shape = document.createElement('canvas').getContext('2d');
  const line = document.createElement('canvas').getContext('2d');
  return shape && line ? { shape, line } : null;
}

/** Props for {@link Viewport}. */
export interface ViewportProps {
  /** The space between the panels, which the model is fitted into. */
  frame: RefObject<HTMLElement | null>;
}

/**
 * The viewport component.
 *
 * @param props - Where to fit the model.
 * @returns The viewport.
 */
export function Viewport({ frame: space }: ViewportProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<WebGL2Renderer | null>(null);
  const light = useRef<Light | null>(null);
  const paint = useRef<PaintLevels | null>(null);
  const rings = useRef<HTMLDivElement>(null);
  const evaluator = useRef<CachedEvaluator | null>(null);
  const loadedRevision = useRef<number | null>(null);
  const rigPose = useRef<CachedRigPose | null>(null);
  const drag = useRef<DragState | null>(null);
  const outlines = useRef<OutlineCanvases | null>(null);
  const size = useRef({ width: 1, height: 1 });
  const frame = useRef(0);
  const zoomRequest = useRef(studioStore.getState().zoomRequest);
  const revision = useStudio((s) => s.doc?.revision ?? null);

  /**
   * Returns the rig pose for the current model and values, cached.
   *
   * @param state - Store state.
   * @returns The pose, or null when nothing is open.
   */
  const getRigPose = (state: Studio): RigPose | null => {
    const model = currentModel(state);
    if (!model) return null;
    const cached = rigPose.current;
    if (cached && cached.model === model && cached.values === state.values) return cached.pose;
    const pose = poseRig(model, valueLookup(model, state.values));
    rigPose.current = { model, values: state.values, pose };
    return pose;
  };

  /**
   * Returns the canvas-to-screen mapping.
   *
   * @param state - Store state.
   * @returns The mapping, or null when nothing is open.
   */
  const getMapping = (state: Studio): ScreenMapping | null => {
    const model = currentModel(state);
    if (!model) return null;
    return screenMapping(model.canvas, size.current.width, size.current.height, state.view);
  };

  /**
   * Fits the model, or the selection when that was asked for, into the space
   * between the panels. A view the user has chosen is left alone.
   */
  const fit = () => {
    const state = studioStore.getState();
    const model = currentModel(state);
    const outer = wrap.current?.getBoundingClientRect();
    const inner = space.current?.getBoundingClientRect();
    const asked = zoomRequest.current !== state.zoomRequest;
    zoomRequest.current = state.zoomRequest;
    if (!model || !outer || !inner) return;
    const rect = {
      left: inner.left - outer.left,
      top: inner.top - outer.top,
      width: inner.width,
      height: inner.height,
    };
    if (asked) {
      const pose = getRigPose(state);
      const area = pose && focusBounds(model, pose, state.selection, state.selectedPoints);
      if (area) state.setView(viewOf(model.canvas, outer.width, outer.height, rect, area));
      return;
    }
    if (!state.viewFitted) return;
    const next = viewInside(model.canvas, outer.width, outer.height, rect);
    const { zoom, panX, panY } = state.view;
    if (next.zoom !== zoom || next.panX !== panX || next.panY !== panY) state.setView(next, true);
  };

  /**
   * Moves every mesh's paint towards what it should be: only finished parts
   * are painted while picking and posing parts in Build, and everything
   * elsewhere.
   *
   * @param model - The model.
   * @param state - Store state.
   * @returns The levels, and whether they are still changing.
   */
  const stepPaint = (model: Model, state: Studio) => {
    const projected = state.tab === 'rig' && !state.detail;
    const revision = state.doc?.revision ?? 0;
    const last = paint.current?.revision === revision ? paint.current : null;
    const time = performance.now();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // After a pause the first step is a frame's worth, not the whole pause.
    const step = calm ? 1 : 1 - Math.exp(-Math.min(50, time - (last?.time ?? 0)) / PAINT_MS);
    const levels = new Map<Id, number>();
    let changing = false;
    for (const part of partsOf(model)) {
      const goal = !projected || isFinished(model, part) ? 1 : 0;
      for (const id of part.ids) {
        const level = last?.levels.get(id) ?? goal;
        const next = level + (goal - level) * step;
        const done = Math.abs(goal - next) < 0.01;
        if (!done) changing = true;
        levels.set(id, done ? goal : next);
      }
    }
    paint.current = { revision, time, levels };
    return { levels, changing };
  };

  /** Draws one frame: the model, then the overlay. */
  const draw = () => {
    fit();
    frame.current = 0;
    const state = studioStore.getState();
    const model = currentModel(state);
    const r = renderer.current;
    if (!r) return;
    // In Perform the live avatar takes the model's place.
    if (state.tab === 'preview' || !model || loadedRevision.current !== state.doc?.revision) {
      r.clear();
      drawOverlay(null, state);
      return;
    }
    if (evaluator.current?.model !== model)
      evaluator.current = { model, evaluator: createPoseEvaluator(model) };
    const pose = evaluator.current.evaluator.evaluate(valueLookup(model, state.values));
    const m = getMapping(state);
    const { levels, changing } = stepPaint(model, state);
    if (light.current && m && [...levels.values()].some((level) => level < 1)) {
      const { height, originY, pixelsPerUnit } = model.canvas;
      /**
       * A height on the model's canvas as a height on the screen.
       *
       * @param share - 0 at the bottom, 1 at the top.
       * @returns The same, for the viewport.
       */
      const heightOf = (share: number) =>
        1 -
        toScreen(m, 0, ((1 - share) * height - originY) / pixelsPerUnit)[1] / size.current.height;
      light.current.draw(pose, state.view, {
        paint: levels,
        selected: state.selection,
        floor: [heightOf(0.05), heightOf(0.25)],
        pixelRatio: window.devicePixelRatio || 1,
      });
    } else r.draw(pose, state.view);
    if (changing) requestDraw();
    drawOverlay(model, state);
    placeRings(rings.current, model, state.values, m);
  };

  /** Schedules a frame. */
  const requestDraw = () => {
    if (!frame.current) frame.current = requestAnimationFrame(draw);
  };

  /**
   * Draws meshes, lattices, handles and the marquee on the overlay canvas.
   *
   * @param model - The model, or null.
   * @param state - Store state.
   */
  const drawOverlay = (model: Model | null, state: Studio) => {
    const canvas = overlay.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.current.width, size.current.height);
    if (!model) return;
    const pose = getRigPose(state);
    const m = getMapping(state);
    if (!pose || !m) return;

    /**
     * Strokes a mesh's triangle edges.
     *
     * @param id - Mesh id.
     * @param color - Stroke colour.
     */
    const wire = (id: Id, color: string) => {
      const mesh = model.meshes.find((x) => x.id === id);
      const pts = pose.meshes.get(id);
      if (!mesh || !pts) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let t = 0; t + 2 < mesh.indices.length; t += 3) {
        for (let k = 0; k < 3; k++) {
          const a = (mesh.indices[t + k] as number) * 2;
          const b = (mesh.indices[t + ((k + 1) % 3)] as number) * 2;
          const [ax, ay] = toScreen(m, pts[a] as number, pts[a + 1] as number);
          const [bx, by] = toScreen(m, pts[b] as number, pts[b + 1] as number);
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
        }
      }
      ctx.stroke();
    };

    /**
     * Draws point markers.
     *
     * @param pts - Canvas points.
     * @param selected - Indices drawn highlighted.
     * @param radius - Largest marker radius in pixels.
     * @param triangles - Vertex indices of the mesh's triangles, to draw crowded points smaller.
     */
    const dots = (
      pts: Float32Array,
      selected: ReadonlySet<number>,
      radius: number,
      triangles: ArrayLike<number> = [],
    ) => {
      const room = nearestNeighbours(pts, triangles);
      const weights =
        state.softSelection > 0 && selected.size > 0
          ? softWeights(state, model, pts, [...selected])
          : null;
      for (let i = 0; i + 1 < pts.length; i += 2) {
        const [x, y] = toScreen(m, pts[i] as number, pts[i + 1] as number);
        const w = weights?.[i / 2] ?? 0;
        ctx.fillStyle = selected.has(i / 2)
          ? COLORS.spark
          : w > 0
            ? `color-mix(in srgb, ${COLORS.spark} ${Math.round(w * 80)}%, ${COLORS.point})`
            : COLORS.point;
        ctx.strokeStyle = COLORS.ground;
        ctx.beginPath();
        const space = (room[i / 2] ?? Infinity) * m.scale;
        const crowded = Math.max(1.25, Math.min(radius, space * 0.3));
        ctx.arc(x, y, selected.has(i / 2) ? radius + 1 : crowded, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = crowded < 2 ? 0.75 : 1;
        ctx.stroke();
      }
    };

    /**
     * Marks the glued pairs of a mesh's glue: a short line between the two
     * vertices of each pair (as posed before glue pulls them together).
     *
     * @param id - Mesh id.
     */
    const drawGlue = (id: Id) => {
      ctx.strokeStyle = COLORS.warp;
      ctx.fillStyle = COLORS.warp;
      ctx.lineWidth = 2;
      for (const glue of model.glue ?? []) {
        if (!glue.meshes.includes(id)) continue;
        const a = pose.meshes.get(glue.meshes[0]);
        const b = pose.meshes.get(glue.meshes[1]);
        if (!a || !b) continue;
        for (let k = 0; k * 2 + 1 < glue.pairs.length; k++) {
          const i = (glue.pairs[k * 2] as number) * 2;
          const j = (glue.pairs[k * 2 + 1] as number) * 2;
          const [ax, ay] = toScreen(m, a[i] as number, a[i + 1] as number);
          const [bx, by] = toScreen(m, b[j] as number, b[j + 1] as number);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(ax, ay, 2.5, 0, Math.PI * 2);
          ctx.moveTo(bx + 2.5, by);
          ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    /**
     * Draws a line around the joined silhouette of some meshes.
     *
     * @param ids - Mesh ids; others are skipped.
     * @param color - Line colour.
     */
    const outline = (ids: readonly Id[], color: string) => {
      const meshes = model.meshes.filter((x) => ids.includes(x.id));
      const scratch = (outlines.current ??= createOutlineCanvases());
      if (!meshes.length || !scratch) return;
      const { shape, line } = scratch;
      for (const c of [shape, line]) {
        c.canvas.width = canvas.width;
        c.canvas.height = canvas.height;
      }
      shape.setTransform(dpr, 0, 0, dpr, 0, 0);
      shape.fillStyle = color;
      // Stroked as well, to close the hairline gaps between triangles.
      shape.strokeStyle = color;
      shape.beginPath();
      for (const mesh of meshes) {
        const pts = pose.meshes.get(mesh.id);
        if (!pts) continue;
        for (let t = 0; t + 2 < mesh.indices.length; t += 3) {
          for (let k = 0; k < 3; k++) {
            const i = (mesh.indices[t + k] as number) * 2;
            const [x, y] = toScreen(m, pts[i] as number, pts[i + 1] as number);
            if (k) shape.lineTo(x, y);
            else shape.moveTo(x, y);
          }
          shape.closePath();
        }
      }
      shape.fill();
      shape.stroke();
      const reach = OUTLINE_PX * dpr;
      for (let k = 0; k < 8; k++) {
        const angle = (k * Math.PI) / 4;
        line.drawImage(shape.canvas, Math.cos(angle) * reach, Math.sin(angle) * reach);
      }
      line.globalCompositeOperation = 'destination-out';
      line.drawImage(shape.canvas, 0, 0);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.shadowColor = color;
      ctx.shadowBlur = 8 * dpr;
      ctx.drawImage(line.canvas, 0, 0);
      ctx.restore();
    };

    if (state.tab === 'rig') {
      const pointed = state.hovered.filter((id) => !state.selection.includes(id));
      if (pointed.length) outline(pointed, COLORS.light);
      if (!state.detail) outline(state.selection, COLORS.spark);
    }
    if (state.showWireframes && editsPoints(state))
      for (const mesh of model.meshes) wire(mesh.id, 'rgb(164 236 255 / 22%)');
    if (!editsPoints(state)) return;

    const selectedPoints = new Set(state.selectedPoints);
    state.selection.forEach((id, i) => {
      const o = findObject(model, id);
      if (!o) return;
      const primary = i === 0;
      if (o.kind === 'mesh') {
        // The primary mesh's masks, in the clipping colour.
        if (primary) for (const mask of o.object.masks) wire(mask, COLORS.mask);
        if (primary) drawGlue(id);
        const editing = primary && state.meshMode;
        wire(
          id,
          editing ? COLORS.spark : primary ? 'rgb(164 236 255 / 80%)' : 'rgb(164 236 255 / 40%)',
        );
        if (primary)
          dots(
            pose.meshes.get(id) ?? new Float32Array(),
            selectedPoints,
            editing ? 4 : 3,
            o.object.indices,
          );
      } else if (o.kind === 'warp') {
        const pts = pose.lattices.get(id);
        if (!pts) return;
        const { rows, columns } = o.object;
        ctx.strokeStyle = primary ? COLORS.warp : 'rgb(125 240 178 / 50%)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let r = 0; r <= rows; r++) {
          for (let c = 0; c <= columns; c++) {
            const k = (r * (columns + 1) + c) * 2;
            const [x, y] = toScreen(m, pts[k] as number, pts[k + 1] as number);
            if (c > 0) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          }
        }
        for (let c = 0; c <= columns; c++) {
          for (let r = 0; r <= rows; r++) {
            const k = (r * (columns + 1) + c) * 2;
            const [x, y] = toScreen(m, pts[k] as number, pts[k + 1] as number);
            if (r > 0) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          }
        }
        ctx.stroke();
        if (primary) dots(pts, selectedPoints, 4);
      } else if (o.kind === 'rotation') {
        const h = pose.rotations.get(id);
        if (!h) return;
        const [ox, oy] = toScreen(m, h.origin[0], h.origin[1]);
        const [tx, ty] = toScreen(m, ...rotationHandleTip(h, HANDLE_LENGTH_PX / m.scale));
        ctx.strokeStyle = primary ? COLORS.rotation : 'rgb(255 154 165 / 50%)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ox, oy, 9, 0, Math.PI * 2);
        ctx.moveTo(ox, oy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = COLORS.rotation;
        ctx.beginPath();
        ctx.arc(tx, ty, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    const primaryObject = state.selection[0] ? findObject(model, state.selection[0]) : undefined;
    const sel = state.meshMode ? null : selectionBox(primaryObject, pose, state.selectedPoints);
    if (sel) {
      const knob = ROTATE_KNOB_PX / m.scale;
      const [x0, y0] = toScreen(m, sel.box.minX, sel.box.minY);
      const [x1, y1] = toScreen(m, sel.box.maxX, sel.box.maxY);
      ctx.strokeStyle = COLORS.spark;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      ctx.setLineDash([]);
      const handles = boxHandlePositions(sel.box, knob);
      const [rx, ry] = toScreen(m, ...handles.rotate);
      const [nx, ny] = toScreen(m, ...handles.n);
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      for (const handle of BOX_HANDLES) {
        const [hx, hy] = toScreen(m, ...handles[handle]);
        ctx.fillStyle = COLORS.ground;
        ctx.beginPath();
        if (handle === 'rotate') ctx.arc(hx, hy, 5, 0, Math.PI * 2);
        else ctx.rect(hx - 4, hy - 4, 8, 8);
        ctx.fill();
        ctx.stroke();
      }
    }

    const d = drag.current;
    if (d?.kind === 'marquee') {
      ctx.strokeStyle = COLORS.light;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(d.x0, d.y0, d.x1 - d.x0, d.y1 - d.y0);
      ctx.setLineDash([]);
    }
  };

  useEffect(() => {
    const wrapEl = wrap.current;
    const overlayEl = overlay.current;
    if (!wrapEl || !overlayEl) return;
    // A fresh canvas per mount: disposing a renderer loses its canvas's WebGL context for good.
    const glEl = document.createElement('canvas');
    glEl.className = 'viewport__gl';
    wrapEl.prepend(glEl);
    try {
      renderer.current = createRenderer(glEl);
      light.current = createLight(renderer.current);
    } catch (error) {
      studioStore.getState().setStatus(String(error), true);
      return;
    }
    const observer = new ResizeObserver(() => {
      const rect = wrapEl.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      size.current = { width: rect.width, height: rect.height };
      renderer.current?.resize(rect.width, rect.height, dpr);
      overlayEl.width = Math.max(1, Math.round(rect.width * dpr));
      overlayEl.height = Math.max(1, Math.round(rect.height * dpr));
      requestDraw();
    });
    observer.observe(wrapEl);
    const spaceObserver = new ResizeObserver(requestDraw);
    if (space.current) spaceObserver.observe(space.current);
    const unsubscribe = studioStore.subscribe(requestDraw);
    return () => {
      unsubscribe();
      observer.disconnect();
      spaceObserver.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      renderer.current?.dispose();
      renderer.current = null;
      light.current = null;
      glEl.remove();
      loadedRevision.current = null;
    };
    // Drawing reads everything it needs from the store.
  }, [space]);

  useEffect(() => {
    const state = studioStore.getState();
    const model = currentModel(state);
    const doc = state.doc;
    if (!model || !doc || revision === null) return;
    let cancelled = false;
    Promise.all(doc.textures.map(decodeImage)).then(
      (images) => {
        if (cancelled || !renderer.current) return;
        renderer.current.setModel(model, images);
        loadedRevision.current = revision;
        requestDraw();
      },
      (error: unknown) =>
        studioStore.getState().setStatus(`Could not decode textures: ${String(error)}`, true),
    );
    return () => {
      cancelled = true;
    };
  }, [revision]);

  // Rings that have just appeared need placing.
  const posing = useStudio(showsRings);
  useEffect(requestDraw, [posing]);

  /**
   * Converts a pointer event into screen and canvas positions.
   *
   * @param event - The pointer event.
   * @param m - The mapping.
   * @returns Screen x, y and canvas x, y.
   */
  const positions = (event: PointerPosition, m: ScreenMapping) => {
    const rect = wrap.current?.getBoundingClientRect();
    const sx = event.clientX - (rect?.left ?? 0);
    const sy = event.clientY - (rect?.top ?? 0);
    const [cx, cy] = toCanvas(m, sx, sy);
    return { sx, sy, cx, cy };
  };

  /**
   * In mesh mode, starts moving vertices, or a marquee that adds a vertex
   * when it turns out to be a click.
   *
   * @param id - The mesh being edited.
   * @param sx - Pointer screen x.
   * @param sy - Pointer screen y.
   * @param cx - Pointer canvas x.
   * @param cy - Pointer canvas y.
   * @param radius - Hit radius in canvas units.
   * @param additive - Whether Shift or Ctrl is held.
   */
  const startMeshEdit = (
    id: Id,
    sx: number,
    sy: number,
    cx: number,
    cy: number,
    radius: number,
    additive: boolean,
  ) => {
    const state = studioStore.getState();
    const model = currentModel(state);
    const pose = getRigPose(state);
    const mesh = model?.meshes.find((x) => x.id === id);
    const pts = pose?.meshes.get(id);
    if (!model || !mesh || !pts || !state.doc) return;
    const hit = hitPoint(pts, cx, cy, radius);
    if (hit < 0) {
      drag.current = {
        kind: 'marquee',
        x0: sx,
        y0: sy,
        x1: sx,
        y1: sy,
        add: additive,
        addVertex: !additive,
      };
      return;
    }
    let selected = state.selectedPoints;
    if (!selected.includes(hit)) {
      selected = additive ? [...selected, hit] : [hit];
      state.setSelectedPoints(selected);
    }
    let size: readonly [number, number];
    try {
      size = artSizeOf(state.doc.textures, mesh);
    } catch (error) {
      state.setStatus(String(error), true);
      return;
    }
    drag.current = {
      kind: 'meshMove',
      id,
      indices: selected,
      startCanvas: pts.slice(),
      startUvs: mesh.uvs,
      triangles: mesh.indices,
      size,
      start: [cx, cy],
    };
    state.beginGesture('Move mesh vertices');
  };

  /**
   * In mesh mode, adds a vertex where the user clicked, when that is on or near the mesh.
   *
   * @param cx - Canvas x.
   * @param cy - Canvas y.
   * @returns True when a vertex was added or refused with a message; false when the click was too far away.
   */
  const addVertexAt = (cx: number, cy: number): boolean => {
    const state = studioStore.getState();
    const model = currentModel(state);
    const pose = getRigPose(state);
    const m = getMapping(state);
    const id = state.selection[0];
    const mesh = model?.meshes.find((x) => x.id === id);
    const pts = id ? pose?.meshes.get(id) : undefined;
    if (!model || !mesh || !pts || !m || !state.doc || !id) return false;
    if (distanceToMesh(mesh, pts, cx, cy) > ADD_VERTEX_REACH_PX / m.scale) return false;
    const uv = canvasToUv(mesh, pts, cx, cy);
    if (!uv) return false;
    const textures = state.doc.textures;
    let added = -1;
    state.edit('Add vertex', (base) => {
      const out = addVertex(base, id, uv, artSizeOf(textures, mesh));
      added = out.index;
      return out.model;
    });
    if (added >= 0) state.setSelectedPoints([added]);
    return true;
  };

  /**
   * Finds the topmost mesh under a canvas position.
   *
   * @param cx - Canvas x.
   * @param cy - Canvas y.
   * @returns The mesh's id, or null.
   */
  const meshAt = (cx: number, cy: number): Id | null => {
    const state = studioStore.getState();
    const model = currentModel(state);
    const pose = getRigPose(state);
    if (!model || !pose) return null;
    // Draw order decides what is on top, so test meshes in drawing order.
    const drawn =
      evaluator.current?.evaluator.evaluate(valueLookup(model, state.values)).meshes ?? [];
    return hitMesh(
      drawn.map((p) => ({ mesh: p.mesh, positions: pose.meshes.get(p.mesh.id) as Float32Array })),
      cx,
      cy,
    );
  };

  /**
   * Finds the part of the character under a canvas position.
   *
   * @param cx - Canvas x.
   * @param cy - Canvas y.
   * @returns The part, or undefined.
   */
  const partAt = (cx: number, cy: number) => {
    const hit = meshAt(cx, cy);
    const parts = partsOf(currentModel(studioStore.getState()));
    return hit ? parts.find((p) => p.ids.includes(hit)) : undefined;
  };

  /**
   * Starts a pan, a selection, a marquee or a keyform drag.
   *
   * @param event - The pointer event.
   */
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const state = studioStore.getState();
    const model = currentModel(state);
    const m = getMapping(state);
    const pose = getRigPose(state);
    if (!model || !m || !pose) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { sx, sy, cx, cy } = positions(event, m);

    if (event.button === 1 || event.button === 2 || (event.button === 0 && event.altKey)) {
      drag.current = { kind: 'pan', x: sx, y: sy };
      return;
    }
    if (event.button !== 0) return;
    if (!editsPoints(state)) {
      const part = state.tab === 'rig' ? partAt(cx, cy) : undefined;
      const add = event.shiftKey || event.ctrlKey || event.metaKey;
      if (part) state.select(part.ids, add ? 'toggle' : 'replace');
      else {
        // Dragging beside the character moves the view.
        if (state.tab === 'rig' && !add) state.select([]);
        drag.current = { kind: 'pan', x: sx, y: sy };
      }
      return;
    }
    const radius = HIT_RADIUS_PX / m.scale;
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    const primaryId = state.selection[0];
    const primary = primaryId ? findObject(model, primaryId) : undefined;
    const valueOf = valueLookup(model, state.values);

    if (state.meshMode && primary?.kind === 'mesh') {
      startMeshEdit(primary.object.id, sx, sy, cx, cy, radius, additive);
      return;
    }

    if (primary && primary.kind !== 'part') {
      const formIndex = activeFormIndex(gridOf(primary), valueOf);
      const parent = spaceTransform(pose, parentDeformerOf(primary));

      if (primary.kind === 'rotation') {
        const handle = pose.rotations.get(primary.object.id);
        const part = handle
          ? hitRotationHandle(handle, HANDLE_LENGTH_PX / m.scale, cx, cy, radius * 1.5)
          : null;
        if (handle && part) {
          if (formIndex === null) {
            state.setStatus(notOnKeyMessage(model, primary), true);
            return;
          }
          const form = primary.object.keyforms.forms[formIndex];
          if (part === 'angle' && form) {
            drag.current = {
              kind: 'rotate',
              id: primary.object.id,
              formIndex,
              origin: handle.origin,
              from: [cx, cy],
              startAngle: form.angle,
            };
            state.beginGesture('Rotate');
          } else {
            drag.current = {
              kind: 'points',
              id: primary.object.id,
              formIndex,
              start: [cx, cy],
              drag: {
                indices: [0],
                startLocal: formPoints(primary, formIndex),
                startCanvas: new Float32Array(handle.origin),
                parent,
              },
            };
            state.beginGesture('Move pivot');
          }
          return;
        }
      } else {
        const sel = selectionBox(primary, pose, state.selectedPoints);
        const handle = sel ? hitBoxHandle(sel.box, ROTATE_KNOB_PX / m.scale, cx, cy, radius) : null;
        if (sel && handle) {
          if (formIndex === null) {
            state.setStatus(notOnKeyMessage(model, primary), true);
            return;
          }
          drag.current = {
            kind: 'transform',
            id: primary.object.id,
            formIndex,
            handle,
            box: sel.box,
            start: [cx, cy],
            drag: {
              indices: state.selectedPoints,
              startLocal: formPoints(primary, formIndex),
              startCanvas: sel.pts.slice(),
              parent,
              weights: softWeights(state, model, sel.pts, state.selectedPoints),
            },
          };
          state.beginGesture(handle === 'rotate' ? 'Rotate points' : 'Scale points');
          return;
        }
        const pts = canvasPointsOf(primary, pose);
        const hit = pts ? hitPoint(pts, cx, cy, radius) : -1;
        if (pts && hit >= 0) {
          if (formIndex === null) {
            state.setStatus(notOnKeyMessage(model, primary), true);
            return;
          }
          let selected = state.selectedPoints;
          if (!selected.includes(hit)) {
            selected = additive ? [...selected, hit] : [hit];
            state.setSelectedPoints(selected);
          }
          drag.current = {
            kind: 'points',
            id: primary.object.id,
            formIndex,
            start: [cx, cy],
            drag: {
              indices: selected,
              startLocal: formPoints(primary, formIndex),
              startCanvas: pts.slice(),
              parent,
              weights: softWeights(state, model, pts, selected),
            },
          };
          state.beginGesture(primary.kind === 'warp' ? 'Move lattice points' : 'Move vertices');
          return;
        }
      }
    }

    // Inside a selected warp's lattice, dragging selects lattice points rather than meshes.
    if (primary?.kind === 'warp' && !additive) {
      const pts = pose.lattices.get(primary.object.id);
      if (pts && pointsInRect(new Float32Array([cx, cy]), ...latticeBounds(pts)).length) {
        drag.current = { kind: 'marquee', x0: sx, y0: sy, x1: sx, y1: sy, add: false };
        return;
      }
    }
    const hit = meshAt(cx, cy);
    if (hit && (hit !== primaryId || additive)) {
      state.select([hit], additive ? 'toggle' : 'replace');
      return;
    }
    if (primary && (primary.kind === 'mesh' || primary.kind === 'warp')) {
      drag.current = { kind: 'marquee', x0: sx, y0: sy, x1: sx, y1: sy, add: additive };
      return;
    }
    if (!hit && !additive) state.select([]);
  };

  /**
   * Continues a drag.
   *
   * @param event - The pointer event.
   */
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const state = studioStore.getState();
    const model = currentModel(state);
    const m = getMapping(state);
    if (!model || !m) return;
    const { sx, sy, cx, cy } = positions(event, m);
    if (!d) {
      const pointing = state.tab === 'rig' && !state.detail;
      state.setHovered((pointing && partAt(cx, cy)?.ids) || []);
      return;
    }
    switch (d.kind) {
      case 'pan':
        state.setView(
          panBy(
            model.canvas,
            size.current.width,
            size.current.height,
            state.view,
            sx - d.x,
            sy - d.y,
          ),
        );
        d.x = sx;
        d.y = sy;
        break;
      case 'points': {
        const points = dragPoints(d.drag, cx - d.start[0], cy - d.start[1]);
        state.updateGesture((base) => setFormPoints(base, d.id, d.formIndex, points));
        break;
      }
      case 'transform': {
        const op = handleOp(d.handle, d.box, d.start, [cx, cy], {
          fromCentre: event.shiftKey,
          free: event.ctrlKey || event.metaKey,
        });
        const points = transformPoints(d.drag, op);
        state.updateGesture((base) => setFormPoints(base, d.id, d.formIndex, points));
        break;
      }
      case 'rotate': {
        const angle = d.startAngle + sweptAngle(d.origin, d.from, [cx, cy]);
        state.updateGesture((base) => setRotationForm(base, d.id, d.formIndex, { angle }));
        break;
      }
      case 'meshMove': {
        const moves = new Map<number, [number, number]>();
        for (const i of d.indices) {
          const x = (d.startCanvas[i * 2] as number) + cx - d.start[0];
          const y = (d.startCanvas[i * 2 + 1] as number) + cy - d.start[1];
          const uv = mapPoint(d.startCanvas, d.startUvs, d.triangles, x, y);
          if (uv) moves.set(i, uv);
        }
        // A move the mesh cannot take (crossing its outline, say) leaves the last good one.
        const current = currentModel(state);
        state.updateGesture((base) => {
          try {
            return moveVertices(base, d.id, moves, d.size);
          } catch {
            return current ?? base;
          }
        });
        break;
      }
      case 'marquee':
        d.x1 = sx;
        d.y1 = sy;
        requestDraw();
        break;
    }
  };

  /** Finishes a drag. */
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    const state = studioStore.getState();
    if (!d) return;
    if (
      d.kind === 'points' ||
      d.kind === 'rotate' ||
      d.kind === 'transform' ||
      d.kind === 'meshMove'
    )
      state.endGesture();
    if (d.kind === 'marquee') {
      const model = currentModel(state);
      const m = getMapping(state);
      const pose = getRigPose(state);
      const primary =
        model && state.selection[0] ? findObject(model, state.selection[0]) : undefined;
      const pts = primary && pose ? canvasPointsOf(primary, pose) : null;
      if (m && pts) {
        const [x0, y0] = toCanvas(m, d.x0, d.y0);
        const [x1, y1] = toCanvas(m, d.x1, d.y1);
        const inside = pointsInRect(pts, x0, y0, x1, y1);
        if (Math.hypot(d.x1 - d.x0, d.y1 - d.y0) < 3 && d.addVertex) {
          // In mesh mode a click adds a vertex; far from the mesh it clears the points.
          if (!addVertexAt(x0, y0)) state.setSelectedPoints([]);
        } else if (Math.hypot(d.x1 - d.x0, d.y1 - d.y0) < 3 && !d.add) {
          // A plain click on empty space clears points, then the selection.
          if (state.selectedPoints.length) state.setSelectedPoints([]);
          else state.select([]);
        } else {
          state.setSelectedPoints(
            d.add ? [...new Set([...state.selectedPoints, ...inside])] : inside,
          );
        }
      }
      requestDraw();
    }
  };

  /**
   * Zooms about the pointer.
   *
   * @param event - The wheel event.
   */
  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    const state = studioStore.getState();
    const model = currentModel(state);
    const m = getMapping(state);
    if (!model || !m) return;
    const { sx, sy } = positions(event, m);
    const factor = Math.exp(-event.deltaY * 0.0015);
    state.setView(
      zoomAt(model.canvas, size.current.width, size.current.height, state.view, factor, sx, sy),
    );
  };

  return (
    <div
      ref={wrap}
      className="viewport"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={() => studioStore.getState().setHovered([])}
      onPointerCancel={() => {
        const kind = drag.current?.kind;
        if (kind === 'points' || kind === 'rotate' || kind === 'transform' || kind === 'meshMove')
          studioStore.getState().cancelGesture();
        drag.current = null;
      }}
      onWheel={onWheel}
      onContextMenu={(e) => e.preventDefault()}
      data-testid="viewport"
    >
      <canvas ref={overlay} className="viewport__overlay" />
      <PoseRings host={rings} mapping={() => getMapping(studioStore.getState())} />
    </div>
  );
}

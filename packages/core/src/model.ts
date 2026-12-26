/**
 * The in-memory data model for a Vis Anima puppet.
 *
 * A model holds parts, art meshes, warp and rotation deformers, parameters
 * with keyforms, draw order and masks.
 *
 * @module
 */

import type { Expression, Motion, ParameterSet, PartSwitching, PhysicsRig } from './behaviour.js';

/** Identifier for any object in a model. Unique within its kind. */
export type Id = string;

/** How a mesh is composited onto the layers below it. */
export type BlendMode = 'normal' | 'additive' | 'multiply';

/** A value the rig can be driven by, such as head angle or mouth openness. */
export interface ParameterDef {
  /** Stable identifier used by motions, expressions and the LLM bridge. */
  id: Id;
  /** Human-readable name shown in the editor. */
  name: string;
  /** Lowest allowed value. */
  min: number;
  /** Highest allowed value. */
  max: number;
  /** Value used when nothing is driving the parameter. */
  default: number;
  /** When true, values wrap around instead of clamping (useful for full rotations). */
  repeat?: boolean;
  /** Optional editor group this parameter is listed under. */
  group?: Id;
  /** Number of decimal places the editor shows for this parameter. */
  decimalPlaces?: number;
}

/** A red, green, blue triple, each from 0 to 1. */
export type Rgb = [r: number, g: number, b: number];

/** Colour tint applied at one keyform. */
export interface KeyformColor {
  /** Multiplied with the texture colour. `[1, 1, 1]` leaves it unchanged. */
  multiply: Rgb;
  /** Screen-blended over the texture colour. `[0, 0, 0]` leaves it unchanged. */
  screen: Rgb;
}

/**
 * A grid of keyforms over one or more parameters.
 *
 * Each bound parameter has a sorted list of key values. There is one form for
 * every combination of keys, stored with the first parameter varying fastest.
 * For example, two parameters with 3 and 2 keys give 6 forms:
 * `[p0k0/p1k0, p0k1/p1k0, p0k2/p1k0, p0k0/p1k1, p0k1/p1k1, p0k2/p1k1]`.
 *
 * A grid bound to no parameters holds exactly one form.
 */
export interface KeyformGrid<TForm> {
  /** Parameters this grid is bound to, in order. */
  parameters: Id[];
  /** Sorted key values, one list per entry in `parameters`. */
  keys: number[][];
  /** The forms, one per key combination, first parameter varying fastest. */
  forms: TForm[];
}

/** Shape and appearance of an art mesh at one keyform. */
export interface ArtMeshForm {
  /**
   * Vertex positions as x, y pairs, in the parent's space: canvas units when
   * there is no parent deformer, 0 to 1 across the lattice under a warp
   * deformer, and local units under a rotation deformer.
   */
  positions: Float32Array;
  /** Opacity from 0 to 1. */
  opacity: number;
  /** Draw order; higher values are drawn later (on top). */
  drawOrder: number;
  /** Colour tint. Omitted means no tint. */
  color?: KeyformColor;
}

/** A textured triangle mesh: one drawable piece of artwork. */
export interface ArtMesh {
  /** Unique identifier. */
  id: Id;
  /** Human-readable name. */
  name: string;
  /** The part this mesh belongs to, or `null` when it is not in a part. */
  part: Id | null;
  /** False when the mesh is hidden in the source file. Omitted means visible. */
  visible?: boolean;
  /** Deformer that moves this mesh, or `null` to sit directly in canvas space. */
  parentDeformer: Id | null;
  /** Index into {@link Model.textures}. */
  texture: number;
  /** Texture coordinates as u, v pairs, one per vertex. */
  uvs: Float32Array;
  /** Triangle vertex indices, three per triangle. */
  indices: Uint16Array;
  /** How the mesh is composited. */
  blendMode: BlendMode;
  /** Meshes whose combined shape clips this one. Empty for no clipping. */
  masks: Id[];
  /** When true, the mesh is drawn only outside its masks. */
  invertMask: boolean;
  /** When true, back-facing triangles are not drawn. */
  culling: boolean;
  /** Shape, opacity and draw order over parameter space. */
  keyforms: KeyformGrid<ArtMeshForm>;
}

/** Control-point lattice of a warp deformer at one keyform. */
export interface WarpDeformerForm {
  /** Lattice control points as x, y pairs, `(rows + 1) * (columns + 1)` of them. */
  points: Float32Array;
  /** Opacity multiplier for everything beneath this deformer. */
  opacity: number;
  /** Colour tint for everything beneath this deformer. Omitted means no tint. */
  color?: KeyformColor;
}

/** Transform of a rotation deformer at one keyform. */
export interface RotationDeformerForm {
  /** Pivot x in the parent's space. */
  originX: number;
  /** Pivot y in the parent's space. */
  originY: number;
  /** Rotation in degrees. */
  angle: number;
  /** Uniform scale. */
  scale: number;
  /** Opacity multiplier for everything beneath this deformer. */
  opacity: number;
  /** Mirror horizontally. */
  flipX: boolean;
  /** Mirror vertically. */
  flipY: boolean;
  /** Colour tint for everything beneath this deformer. Omitted means no tint. */
  color?: KeyformColor;
}

/** Fields shared by every deformer kind. */
interface DeformerBase {
  /** Unique identifier. */
  id: Id;
  /** Human-readable name. */
  name: string;
  /** The part this deformer belongs to, or `null` when it is not in a part. */
  part: Id | null;
  /** False when the deformer is hidden in the source file. Omitted means visible. */
  visible?: boolean;
  /** Deformer this one is nested inside, or `null` for canvas space. */
  parentDeformer: Id | null;
}

/** Bends its children with a grid lattice. */
export interface WarpDeformer extends DeformerBase {
  /** Discriminator. */
  kind: 'warp';
  /** Number of lattice rows. */
  rows: number;
  /** Number of lattice columns. */
  columns: number;
  /**
   * Interpolation-mode flag carried over from imported files. Believed to
   * select whole-cell (quad) interpolation instead of splitting each lattice
   * cell into two triangles; to be confirmed when the warp deformer is built.
   */
  quadTransform?: boolean;
  /** Lattice over parameter space. */
  keyforms: KeyformGrid<WarpDeformerForm>;
}

/** Rotates, scales and flips its children around a pivot. */
export interface RotationDeformer extends DeformerBase {
  /** Discriminator. */
  kind: 'rotation';
  /** Angle the children were authored at, in degrees. */
  baseAngle: number;
  /** Transform over parameter space. */
  keyforms: KeyformGrid<RotationDeformerForm>;
}

/** Any deformer. */
export type Deformer = WarpDeformer | RotationDeformer;

/** Visibility of a part at one keyform. */
export interface PartForm {
  /** Opacity multiplier for everything in the part. */
  opacity: number;
  /** Draw order of the part relative to its siblings. */
  drawOrder: number;
}

/** A named group of meshes and deformers, such as "Left eye" or "Hair back". */
export interface Part {
  /** Unique identifier. */
  id: Id;
  /** Human-readable name. */
  name: string;
  /** Enclosing part, or `null` for a top-level part. */
  parent: Id | null;
  /** Opacity and order over parameter space. */
  keyforms: KeyformGrid<PartForm>;
}

/**
 * Glue: holds vertices of two meshes together, so a seam between separately
 * drawn pieces (a neck under a head, an arm at a shoulder) does not open
 * when they move differently. After posing, each glued pair of vertices is
 * pulled toward a meeting point between them.
 */
export interface Glue {
  /** Unique identifier. */
  id: Id;
  /** Human-readable name. */
  name: string;
  /** The two meshes. */
  meshes: [Id, Id];
  /** Glued vertex pairs, flat: a vertex of the first mesh, then one of the second, and so on. */
  pairs: Uint16Array;
  /**
   * Where each pair meets, one value per pair from 0 to 1: 0 at the first
   * mesh's vertex (the second mesh gives way entirely), 0.5 halfway, 1 at
   * the second mesh's vertex.
   */
  weights: Float32Array;
  /** How firmly the pairs are pulled together: 0 not at all, 1 fully closed. */
  intensity: number;
}

/** Size and coordinate system of the model's canvas. */
export interface CanvasInfo {
  /** Canvas width in pixels. */
  width: number;
  /** Canvas height in pixels. */
  height: number;
  /** Origin x in pixels from the left edge. */
  originX: number;
  /** Origin y in pixels from the top edge. */
  originY: number;
  /** Pixels per model unit. */
  pixelsPerUnit: number;
}

/** A complete puppet. */
export interface Model {
  /** Version of the Vis Anima data model this object follows. */
  formatVersion: number;
  /** Canvas size and coordinate system. */
  canvas: CanvasInfo;
  /** Texture image paths, relative to the model file. */
  textures: string[];
  /** All parameters. */
  parameters: ParameterDef[];
  /** All parts. */
  parts: Part[];
  /** All deformers. */
  deformers: Deformer[];
  /**
   * All art meshes, listed back to front. Meshes with equal draw order are
   * drawn in this order.
   */
  meshes: ArtMesh[];
  /** Named facial expressions. */
  expressions?: Expression[];
  /** Body motions. */
  motions?: Motion[];
  /** Pendulum physics. */
  physics?: PhysicsRig;
  /** Mutually exclusive part options. */
  partSwitching?: PartSwitching;
  /** Parameters with a role, such as eye blink or lip sync. */
  parameterSets?: ParameterSet[];
  /** Seams held closed between meshes. */
  glue?: Glue[];
  /**
   * Meshes the author has marked as finished in the editor. Progress only:
   * it changes nothing about how the model looks or moves.
   */
  finished?: Id[];
}

/** Current version of the data model. Bumped on breaking changes. */
export const MODEL_FORMAT_VERSION = 1;

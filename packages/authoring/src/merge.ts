/**
 * Merging: combines two models into one. The first ("base") model keeps its
 * ids, canvas and settings; everything from the second ("added") model is
 * renamed into a namespace, placed onto the base canvas, and drawn on top.
 * Shared parameters can be unified, parts with the same id can be joined,
 * and both models' textures are repacked into one new atlas.
 *
 * @module
 */
import type {
  ArtMesh,
  Deformer,
  Expression,
  Id,
  KeyformGrid,
  Model,
  Motion,
  ParameterDef,
  ParameterSet,
  Part,
  PartSwitching,
  PhysicsRig,
} from '@vis-anima/core';
import { buildAtlas, type PackOptions } from './atlas.js';
import { cropImage, type Rect, type RgbaImage } from './image.js';
import type { ModelTexture } from './psd.js';

/** A model together with its texture pixels. */
export interface ModelSource {
  /** The model. */
  model: Model;
  /** Pixels of each texture, in {@link Model.textures} order. Without them, textures are not repacked. */
  textures?: readonly RgbaImage[];
}

/**
 * Parameter ids that mean the same thing in every model built on the common
 * parameter naming conventions. With `parameters: 'unify-standard'` only
 * these are unified.
 */
export const STANDARD_PARAMETER_IDS: readonly Id[] = [
  'ParamAngleX',
  'ParamAngleY',
  'ParamAngleZ',
  'ParamBodyAngleX',
  'ParamBodyAngleY',
  'ParamBodyAngleZ',
  'ParamEyeLOpen',
  'ParamEyeROpen',
  'ParamEyeLSmile',
  'ParamEyeRSmile',
  'ParamEyeBallX',
  'ParamEyeBallY',
  'ParamBrowLY',
  'ParamBrowRY',
  'ParamMouthForm',
  'ParamMouthOpenY',
  'ParamCheek',
  'ParamBreath',
];

/** Where the added model goes on the base canvas. */
export interface MergePlacement {
  /** Base canvas x, in pixels, of the added canvas's left edge. Defaults to 0. */
  x?: number;
  /** Base canvas y, in pixels, of the added canvas's top edge. Defaults to 0. */
  y?: number;
  /** Size of one added-canvas pixel in base-canvas pixels. Defaults to 1. */
  scale?: number;
}

/** Options for {@link mergeModels}. */
export interface MergeOptions {
  /** Prefix for the added model's ids, joined with a dot. Defaults to `merged`. */
  namespace?: string;
  /**
   * What to do with parameters both models have:
   * - `unify` (default): every shared id becomes one parameter.
   * - `unify-standard`: only ids in `standardParameterIds` are unified.
   * - `separate`: none are; the added model's are namespaced.
   *
   * Unified parameters keep the base default and widen to cover both ranges.
   */
  parameters?: 'unify' | 'unify-standard' | 'separate';
  /** Ids treated as standard by `unify-standard`. Defaults to {@link STANDARD_PARAMETER_IDS}. */
  standardParameterIds?: readonly Id[];
  /**
   * What to do with parts both models have (same id):
   * - `separate` (default): the added model's part is namespaced.
   * - `merge`: its contents join the base model's part.
   */
  parts?: 'separate' | 'merge';
  /**
   * Put everything from the added model that is not in a part (and its
   * top-level parts) into a new part with this name. `false` leaves them at
   * the top level. Defaults to the namespace.
   */
  wrapPart?: string | false;
  /** Where the added model goes. Defaults to the same pixel position as on its own canvas. */
  placement?: MergePlacement;
  /** Atlas settings for the repacked textures. */
  atlas?: PackOptions;
  /** Path for repacked atlas page `index`. Defaults to `textures/texture_00.png` and so on. */
  texturePath?: (index: number) => string;
}

/** How each id of the added model was renamed. */
export interface MergeIdMap {
  /** Parameter ids. */
  parameters: Map<Id, Id>;
  /** Part ids. */
  parts: Map<Id, Id>;
  /** Deformer ids. */
  deformers: Map<Id, Id>;
  /** Art mesh ids. */
  meshes: Map<Id, Id>;
}

/** Result of {@link mergeModels}. */
export interface MergeResult {
  /** The combined model. */
  model: Model;
  /** Repacked atlas pages, present when both sources had texture pixels. */
  textures?: ModelTexture[];
  /** How the added model's ids were renamed. */
  idMap: MergeIdMap;
  /** Conflicts that were resolved and anything approximated. */
  warnings: string[];
}

/**
 * Hands out namespaced ids that do not clash with ids already taken.
 *
 * @param taken - Ids already in use; new ids are added to it.
 * @param namespace - Prefix.
 * @param id - Original id.
 * @returns The new id.
 */
export function namespacedId(taken: Set<Id>, namespace: string, id: Id): Id {
  let out = `${namespace}.${id}`;
  for (let n = 2; taken.has(out); n++) out = `${namespace}.${id}_${n}`;
  taken.add(out);
  return out;
}

/**
 * Copies a keyform grid, renaming its parameters and transforming each form.
 *
 * @param grid - The grid.
 * @param params - Parameter id renames.
 * @param mapForm - Copies or transforms one form.
 * @returns The new grid.
 */
export function remapGrid<T>(
  grid: KeyformGrid<T>,
  params: Map<Id, Id>,
  mapForm: (form: T) => T,
): KeyformGrid<T> {
  return {
    parameters: grid.parameters.map((p) => params.get(p) ?? p),
    keys: grid.keys.map((k) => k.slice()),
    forms: grid.forms.map(mapForm),
  };
}

/** A linear map from added-model units to base-model units: `k * u + c`. */
export interface UnitTransform {
  /** Scale. */
  k: number;
  /** Offset in x. */
  cx: number;
  /** Offset in y. */
  cy: number;
}

/**
 * Applies a {@link UnitTransform} to x, y pairs.
 *
 * @param points - Pairs to transform.
 * @param t - The transform.
 * @returns New, transformed pairs.
 */
export function transformPoints(points: Float32Array, t: UnitTransform): Float32Array {
  const out = new Float32Array(points.length);
  for (let i = 0; i + 1 < points.length; i += 2) {
    out[i] = points[i]! * t.k + t.cx;
    out[i + 1] = points[i + 1]! * t.k + t.cy;
  }
  return out;
}

/**
 * Combines two models into one.
 *
 * Everything in `base` keeps its id. Every id in `added` is renamed to
 * `namespace.id` (unless a parameter is unified or a part merged), and all
 * references (parts, parent deformers, masks, keyform parameters, motions,
 * expressions, physics, part switching, parameter sets, glue) follow the rename.
 * The added model's meshes are drawn after (on top of) the base model's.
 *
 * When both sources carry texture pixels, the region of every mesh is cut
 * out of its texture and all regions are packed into a new atlas; otherwise
 * the texture lists are concatenated.
 *
 * @param base - The model whose ids, canvas and settings are kept.
 * @param added - The model merged into it.
 * @param options - Namespacing, conflict rules, placement and atlas settings.
 * @returns The merged model, textures, id renames and warnings.
 */
export function mergeModels(
  base: ModelSource,
  added: ModelSource,
  options: MergeOptions = {},
): MergeResult {
  const a = base.model;
  const b = added.model;
  const ns = options.namespace ?? 'merged';
  const warnings: string[] = [];
  const idMap: MergeIdMap = {
    parameters: new Map(),
    parts: new Map(),
    deformers: new Map(),
    meshes: new Map(),
  };

  // Parameters.
  const policy = options.parameters ?? 'unify';
  const standard = new Set(options.standardParameterIds ?? STANDARD_PARAMETER_IDS);
  const parameters: ParameterDef[] = a.parameters.map((p) => ({ ...p }));
  const paramIndex = new Map(parameters.map((p, i) => [p.id, i]));
  const paramIds = new Set(paramIndex.keys());
  for (const p of b.parameters) {
    const existing = paramIndex.get(p.id);
    const unify =
      existing !== undefined &&
      (policy === 'unify' || (policy === 'unify-standard' && standard.has(p.id)));
    if (unify) {
      const target = parameters[existing]!;
      if (target.min !== p.min || target.max !== p.max || target.default !== p.default) {
        warnings.push(
          `Parameter "${p.id}": ranges differ ([${target.min}, ${target.max}] vs [${p.min}, ${p.max}]); ` +
            `widened, default ${target.default} kept`,
        );
      }
      target.min = Math.min(target.min, p.min);
      target.max = Math.max(target.max, p.max);
      idMap.parameters.set(p.id, p.id);
      continue;
    }
    const id = namespacedId(paramIds, ns, p.id);
    if (existing !== undefined) warnings.push(`Parameter "${p.id}" kept separate as "${id}"`);
    idMap.parameters.set(p.id, id);
    parameters.push({ ...p, id });
  }

  // Parts.
  const partIds = new Set(a.parts.map((p) => p.id));
  const parts: Part[] = a.parts.map((p) => ({
    ...p,
    keyforms: remapGrid(p.keyforms, new Map(), (f) => ({ ...f })),
  }));
  const mergedParts = new Set<Id>();
  for (const p of b.parts) {
    if (options.parts === 'merge' && partIds.has(p.id)) {
      idMap.parts.set(p.id, p.id);
      mergedParts.add(p.id);
    } else {
      idMap.parts.set(p.id, namespacedId(partIds, ns, p.id));
    }
  }
  const wrapName = options.wrapPart === undefined ? ns : options.wrapPart;
  let wrapper: Id | null = null;
  if (wrapName !== false) {
    wrapper = namespacedId(partIds, ns, 'root');
    parts.push({
      id: wrapper,
      name: wrapName,
      parent: null,
      keyforms: { parameters: [], keys: [], forms: [{ opacity: 1, drawOrder: a.parts.length }] },
    });
  }
  /**
   * Finds the new part for an added-model part reference.
   *
   * @param part - Part id in the added model, or null.
   * @returns The part id in the merged model.
   */
  const mapPart = (part: Id | null): Id | null =>
    part === null ? wrapper : (idMap.parts.get(part) ?? wrapper);
  for (const p of b.parts) {
    if (mergedParts.has(p.id)) continue;
    parts.push({
      ...p,
      id: idMap.parts.get(p.id)!,
      parent: mapPart(p.parent),
      keyforms: remapGrid(p.keyforms, idMap.parameters, (f) => ({ ...f })),
    });
  }

  // Placement: added-model units -> base-model units.
  const scale = options.placement?.scale ?? 1;
  const ppuA = a.canvas.pixelsPerUnit || 1;
  const ppuB = b.canvas.pixelsPerUnit || 1;
  const t: UnitTransform = {
    k: (ppuB * scale) / ppuA,
    cx: (b.canvas.originX * scale + (options.placement?.x ?? 0) - a.canvas.originX) / ppuA,
    cy: (b.canvas.originY * scale + (options.placement?.y ?? 0) - a.canvas.originY) / ppuA,
  };

  // Deformers.
  const deformerIds = new Set(a.deformers.map((d) => d.id));
  for (const d of b.deformers) idMap.deformers.set(d.id, namespacedId(deformerIds, ns, d.id));
  /**
   * Finds the new deformer for an added-model deformer reference.
   *
   * @param id - Deformer id in the added model, or null.
   * @returns The deformer id in the merged model.
   */
  const mapDeformer = (id: Id | null): Id | null =>
    id === null ? null : (idMap.deformers.get(id) ?? null);
  const deformers: Deformer[] = [...a.deformers];
  for (const d of b.deformers) {
    const root = d.parentDeformer === null;
    const common = {
      id: idMap.deformers.get(d.id)!,
      part: mapPart(d.part),
      parentDeformer: mapDeformer(d.parentDeformer),
    };
    if (d.kind === 'warp') {
      deformers.push({
        ...d,
        ...common,
        keyforms: remapGrid(d.keyforms, idMap.parameters, (f) => ({
          ...f,
          points: root ? transformPoints(f.points, t) : f.points.slice(),
        })),
      });
    } else {
      deformers.push({
        ...d,
        ...common,
        keyforms: remapGrid(d.keyforms, idMap.parameters, (f) =>
          root
            ? {
                ...f,
                originX: f.originX * t.k + t.cx,
                originY: f.originY * t.k + t.cy,
                scale: f.scale * t.k,
              }
            : { ...f },
        ),
      });
    }
  }

  // Meshes.
  const meshIds = new Set(a.meshes.map((m) => m.id));
  for (const m of b.meshes) idMap.meshes.set(m.id, namespacedId(meshIds, ns, m.id));
  const textureOffset = a.textures.length;
  // Shallow copies: repacking replaces uvs and texture, which must not touch the inputs.
  const meshes: ArtMesh[] = a.meshes.map((m) => ({ ...m }));
  for (const m of b.meshes) {
    const root = m.parentDeformer === null;
    meshes.push({
      ...m,
      id: idMap.meshes.get(m.id)!,
      part: mapPart(m.part),
      parentDeformer: mapDeformer(m.parentDeformer),
      texture: m.texture + textureOffset,
      uvs: m.uvs.slice(),
      indices: m.indices.slice(),
      masks: m.masks.map((id) => idMap.meshes.get(id) ?? id),
      keyforms: remapGrid(m.keyforms, idMap.parameters, (f) => ({
        ...f,
        positions: root ? transformPoints(f.positions, t) : f.positions.slice(),
      })),
    });
  }

  const model: Model = {
    formatVersion: a.formatVersion,
    canvas: { ...a.canvas },
    textures: [...a.textures, ...b.textures],
    parameters,
    parts,
    deformers,
    meshes,
  };
  mergeBehaviour(model, a, b, ns, idMap, warnings);

  let textures: ModelTexture[] | undefined;
  if (base.textures && added.textures) {
    textures = repackTextures(model, [...base.textures, ...added.textures], options);
  } else if (b.meshes.length > 0) {
    warnings.push('Texture pixels missing for a model; textures were concatenated, not repacked');
  }
  return { model, ...(textures ? { textures } : {}), idMap, warnings };
}

/**
 * Picks a name not yet used, adding the namespace when it clashes.
 *
 * @param taken - Names in use; the result is added.
 * @param namespace - Prefix for a clashing name.
 * @param name - Wanted name.
 * @param warnings - Receives a note when the name is changed.
 * @param what - Description used in the note, such as `Motion`.
 * @returns The name to use.
 */
export function uniqueName(
  taken: Set<string>,
  namespace: string,
  name: string,
  warnings: string[],
  what: string,
): string {
  if (!taken.has(name)) {
    taken.add(name);
    return name;
  }
  const renamed = namespacedId(taken, namespace, name);
  warnings.push(`${what} "${name}" renamed to "${renamed}"`);
  return renamed;
}

/**
 * Merges expressions, motions, physics, part switching, parameter sets and
 * glue of two models into `out`.
 *
 * @param out - The merged model; behaviour fields are set on it.
 * @param a - Base model.
 * @param b - Added model.
 * @param ns - Namespace for renamed items.
 * @param idMap - Id renames of the added model.
 * @param warnings - Receives notes about renames.
 */
export function mergeBehaviour(
  out: Model,
  a: Model,
  b: Model,
  ns: string,
  idMap: MergeIdMap,
  warnings: string[],
): void {
  /**
   * Renames an added-model parameter id.
   *
   * @param id - Parameter id in the added model.
   * @returns Parameter id in the merged model.
   */
  const param = (id: Id): Id => idMap.parameters.get(id) ?? id;

  if (a.expressions || b.expressions) {
    const names = new Set((a.expressions ?? []).map((e) => e.name));
    const added: Expression[] = (b.expressions ?? []).map((e) => ({
      ...e,
      name: uniqueName(names, ns, e.name, warnings, 'Expression'),
      parameters: e.parameters.map((p) => ({ ...p, id: param(p.id) })),
    }));
    out.expressions = [...(a.expressions ?? []), ...added];
  }

  if (a.motions || b.motions) {
    const names = new Set((a.motions ?? []).map((m) => `${m.group}\u0000${m.name}`));
    const added: Motion[] = (b.motions ?? []).map((m) => {
      let name = m.name;
      if (names.has(`${m.group}\u0000${name}`)) {
        name = `${ns}.${m.name}`;
        warnings.push(`Motion "${m.group}/${m.name}" renamed to "${name}"`);
      }
      names.add(`${m.group}\u0000${name}`);
      return {
        ...m,
        name,
        curves: m.curves.map((c) => ({
          ...c,
          id: c.target === 'parameter' ? param(c.id) : (idMap.parts.get(c.id) ?? c.id),
        })),
      };
    });
    out.motions = [...(a.motions ?? []), ...added];
  }

  if (a.physics || b.physics) {
    const settingIds = new Set((a.physics?.settings ?? []).map((s) => s.id));
    const addedSettings = (b.physics?.settings ?? []).map((s) => ({
      ...s,
      id: namespacedId(settingIds, ns, s.id),
      inputs: s.inputs.map((i) => ({ ...i, parameter: param(i.parameter) })),
      outputs: s.outputs.map((o) => ({ ...o, parameter: param(o.parameter) })),
    }));
    const host = (a.physics ?? b.physics)!;
    const rig: PhysicsRig = {
      ...host,
      settings: [...(a.physics?.settings ?? []), ...addedSettings],
    };
    if (a.physics && b.physics && a.physics.fps !== b.physics.fps) {
      warnings.push('Physics: the models use different step rates; the base rate is used');
    }
    out.physics = rig;
  }

  if (a.partSwitching || b.partSwitching) {
    /**
     * Renames an added-model part id.
     *
     * @param id - Part id in the added model.
     * @returns Part id in the merged model.
     */
    const part = (id: Id): Id => idMap.parts.get(id) ?? id;
    const switching: PartSwitching = {
      fadeTime: (a.partSwitching ?? b.partSwitching)!.fadeTime,
      groups: [
        ...(a.partSwitching?.groups ?? []),
        ...(b.partSwitching?.groups ?? []).map((g) => ({
          entries: g.entries.map((e) => ({ part: part(e.part), linked: e.linked.map(part) })),
        })),
      ],
    };
    out.partSwitching = switching;
  }

  if (a.parameterSets || b.parameterSets) {
    const sets: ParameterSet[] = (a.parameterSets ?? []).map((s) => ({ ...s, ids: [...s.ids] }));
    for (const s of b.parameterSets ?? []) {
      const ids = s.ids.map(param);
      const same = sets.find((x) => x.name === s.name);
      if (same) for (const id of ids) if (!same.ids.includes(id)) same.ids.push(id);
      if (!same) sets.push({ name: s.name, ids });
    }
    out.parameterSets = sets;
  }

  if (a.finished || b.finished) {
    out.finished = [
      ...(a.finished ?? []),
      ...(b.finished ?? []).map((id) => idMap.meshes.get(id) ?? id),
    ];
  }

  if (a.glue || b.glue) {
    const glueIds = new Set((a.glue ?? []).map((g) => g.id));
    /**
     * Renames an added-model mesh id.
     *
     * @param id - Mesh id in the added model.
     * @returns Mesh id in the merged model.
     */
    const mesh = (id: Id): Id => idMap.meshes.get(id) ?? id;
    out.glue = [
      ...(a.glue ?? []),
      ...(b.glue ?? []).map((g) => {
        const id = namespacedId(glueIds, ns, g.id);
        return { ...g, id, meshes: [mesh(g.meshes[0]), mesh(g.meshes[1])] as [Id, Id] };
      }),
    ];
  }
}

/**
 * Finds the pixel rectangle a mesh's texture coordinates cover, grown by
 * one pixel for filtering and clamped to the texture.
 *
 * @param uvs - The mesh's u, v pairs.
 * @param width - Texture width.
 * @param height - Texture height.
 * @returns The rectangle, or `null` for a mesh without vertices.
 */
export function uvBounds(uvs: Float32Array, width: number, height: number): Rect | null {
  if (uvs.length < 2) return null;
  let minU = Infinity;
  let minV = Infinity;
  let maxU = -Infinity;
  let maxV = -Infinity;
  for (let i = 0; i + 1 < uvs.length; i += 2) {
    minU = Math.min(minU, uvs[i]!);
    maxU = Math.max(maxU, uvs[i]!);
    minV = Math.min(minV, uvs[i + 1]!);
    maxV = Math.max(maxV, uvs[i + 1]!);
  }
  const x0 = Math.max(0, Math.floor(minU * width) - 1);
  const y0 = Math.max(0, Math.floor(minV * height) - 1);
  const x1 = Math.min(width, Math.ceil(maxU * width) + 1);
  const y1 = Math.min(height, Math.ceil(maxV * height) + 1);
  if (x1 <= x0 || y1 <= y0) return null;
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/** A rectangle of one source texture. */
export interface TextureRegion {
  /** Index of the source texture. */
  texture: number;
  /** Area in that texture's pixels. */
  rect: Rect;
}

/**
 * Cuts each mesh's region out of its texture, packs all regions into a new
 * atlas, and rewrites the model's texture list, mesh texture indices and
 * uvs to match. Meshes that share an identical region share the copy.
 *
 * @param model - The model; modified in place.
 * @param images - Pixels of each entry in `model.textures`.
 * @param options - Atlas settings and texture paths.
 * @returns The new atlas pages.
 */
export function repackTextures(
  model: Model,
  images: readonly RgbaImage[],
  options: MergeOptions = {},
): ModelTexture[] {
  const regions: TextureRegion[] = [];
  const regionKey = new Map<string, number>();
  const meshRegion = model.meshes.map((m) => {
    const image = images[m.texture];
    const rect = image ? uvBounds(m.uvs, image.width, image.height) : null;
    if (!image || !rect) return -1;
    const key = `${m.texture}:${rect.x}:${rect.y}:${rect.width}:${rect.height}`;
    let index = regionKey.get(key);
    if (index === undefined) {
      index = regions.length;
      regions.push({ texture: m.texture, rect });
      regionKey.set(key, index);
    }
    return index;
  });
  const atlas = buildAtlas(
    regions.map((r) => cropImage(images[r.texture]!, r.rect)),
    options.atlas,
  );
  model.meshes.forEach((m, i) => {
    const r = meshRegion[i]!;
    if (r < 0) return;
    const region = regions[r]!;
    const source = images[region.texture]!;
    const placement = atlas.placements[r]!;
    const page = atlas.pages[placement.page]!;
    const uvs = new Float32Array(m.uvs.length);
    for (let k = 0; k + 1 < uvs.length; k += 2) {
      uvs[k] = (placement.x + m.uvs[k]! * source.width - region.rect.x) / page.width;
      uvs[k + 1] = (placement.y + m.uvs[k + 1]! * source.height - region.rect.y) / page.height;
    }
    m.uvs = uvs;
    m.texture = placement.page;
  });
  const texturePath =
    options.texturePath ??
    ((index: number) => `textures/texture_${String(index).padStart(2, '0')}.png`);
  const textures = atlas.pages.map((image, i) => ({ path: texturePath(i), image }));
  model.textures = textures.map((t) => t.path);
  return textures;
}

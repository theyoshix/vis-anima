/**
 * Finding and updating the objects of a model that carry keyforms: art
 * meshes, deformers and parts.
 *
 * Ids are looked up in meshes first, then deformers, then parts. Ids the
 * Studio creates are unique across all three.
 *
 * @module
 */
import type {
  ArtMesh,
  Deformer,
  Id,
  KeyformGrid,
  Model,
  Part,
  RotationDeformer,
  WarpDeformer,
} from '@vis-anima/core';
import { addKey, removeKey, renameGridParameter } from './grid.js';

/** An object with keyforms, tagged with its kind. */
export type RigObject =
  | {
      /** Discriminator. */
      kind: 'mesh';
      /** The mesh. */
      object: ArtMesh;
    }
  | {
      /** Discriminator. */
      kind: 'warp';
      /** The warp deformer. */
      object: WarpDeformer;
    }
  | {
      /** Discriminator. */
      kind: 'rotation';
      /** The rotation deformer. */
      object: RotationDeformer;
    }
  | {
      /** Discriminator. */
      kind: 'part';
      /** The part. */
      object: Part;
    };

/** The kinds of {@link RigObject}. */
export type RigObjectKind = RigObject['kind'];

/**
 * Looks up an object by id.
 *
 * @param model - The model.
 * @param id - Object id.
 * @returns The object and its kind, or undefined.
 */
export function findObject(model: Model, id: Id): RigObject | undefined {
  const mesh = model.meshes.find((m) => m.id === id);
  if (mesh) return { kind: 'mesh', object: mesh };
  const deformer = model.deformers.find((d) => d.id === id);
  if (deformer)
    return deformer.kind === 'warp'
      ? { kind: 'warp', object: deformer }
      : { kind: 'rotation', object: deformer };
  const part = model.parts.find((p) => p.id === id);
  if (part) return { kind: 'part', object: part };
  return undefined;
}

/**
 * Checks whether an id is used by any mesh, deformer or part.
 *
 * @param model - The model.
 * @param id - Candidate id.
 * @returns True when taken.
 */
export function isIdTaken(model: Model, id: Id): boolean {
  return findObject(model, id) !== undefined;
}

/**
 * Makes an id that no mesh, deformer or part uses yet.
 *
 * @param model - The model.
 * @param prefix - Start of the id, such as `Warp`.
 * @returns `prefix` itself when free, otherwise `prefix2`, `prefix3` and so on.
 */
export function uniqueId(model: Model, prefix: string): Id {
  if (!isIdTaken(model, prefix)) return prefix;
  for (let n = 2; ; n++) if (!isIdTaken(model, `${prefix}${n}`)) return `${prefix}${n}`;
}

/**
 * Returns a copy of the model with one mesh changed.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @param update - Returns the new mesh.
 * @returns The new model, or the same model when there is no such mesh.
 */
export function updateMesh(model: Model, id: Id, update: (mesh: ArtMesh) => ArtMesh): Model {
  if (!model.meshes.some((m) => m.id === id)) return model;
  return { ...model, meshes: model.meshes.map((m) => (m.id === id ? update(m) : m)) };
}

/**
 * Returns a copy of the model with one deformer changed.
 *
 * @param model - The model.
 * @param id - Deformer id.
 * @param update - Returns the new deformer.
 * @returns The new model, or the same model when there is no such deformer.
 */
export function updateDeformer(
  model: Model,
  id: Id,
  update: (deformer: Deformer) => Deformer,
): Model {
  if (!model.deformers.some((d) => d.id === id)) return model;
  return { ...model, deformers: model.deformers.map((d) => (d.id === id ? update(d) : d)) };
}

/**
 * Returns a copy of the model with one part changed.
 *
 * @param model - The model.
 * @param id - Part id.
 * @param update - Returns the new part.
 * @returns The new model, or the same model when there is no such part.
 */
export function updatePart(model: Model, id: Id, update: (part: Part) => Part): Model {
  if (!model.parts.some((p) => p.id === id)) return model;
  return { ...model, parts: model.parts.map((p) => (p.id === id ? update(p) : p)) };
}

/**
 * The keyform grid of any object.
 *
 * @param object - The object.
 * @returns Its grid.
 */
export function gridOf(object: RigObject): KeyformGrid<object> {
  return object.object.keyforms as KeyformGrid<object>;
}

/**
 * Returns a copy of the model with one object's keyform grid changed.
 *
 * @param model - The model.
 * @param id - Object id.
 * @param update - Returns the new grid. It receives and must return the
 *   object's own form type; the generic signature keeps callers simple.
 * @returns The new model, or the same model when there is no such object.
 */
export function updateGrid(
  model: Model,
  id: Id,
  update: <T extends object>(grid: KeyformGrid<T>) => KeyformGrid<T>,
): Model {
  const found = findObject(model, id);
  if (!found) return model;
  switch (found.kind) {
    case 'mesh':
      return updateMesh(model, id, (m) => ({ ...m, keyforms: update(m.keyforms) }));
    case 'warp':
    case 'rotation':
      return updateDeformer(model, id, (d) =>
        d.kind === 'warp'
          ? { ...d, keyforms: update(d.keyforms) }
          : { ...d, keyforms: update(d.keyforms) },
      );
    case 'part':
      return updatePart(model, id, (p) => ({ ...p, keyforms: update(p.keyforms) }));
  }
}

/**
 * Adds a key to an object, binding the parameter when needed.
 *
 * @param model - The model.
 * @param id - Object id.
 * @param parameter - Parameter id.
 * @param value - Key value.
 * @returns The new model.
 */
export function addObjectKey(model: Model, id: Id, parameter: Id, value: number): Model {
  return updateGrid(model, id, (grid) => addKey(grid, parameter, value));
}

/**
 * Removes a key from an object.
 *
 * @param model - The model.
 * @param id - Object id.
 * @param parameter - Parameter id.
 * @param value - Key value.
 * @returns The new model.
 */
export function removeObjectKey(model: Model, id: Id, parameter: Id, value: number): Model {
  return updateGrid(model, id, (grid) => removeKey(grid, parameter, value));
}

/**
 * The keys an object has on a parameter.
 *
 * @param object - The object.
 * @param parameter - Parameter id.
 * @returns Sorted key values; empty when the object is not bound to the parameter.
 */
export function objectKeys(object: RigObject, parameter: Id): number[] {
  const grid = gridOf(object);
  const dim = grid.parameters.indexOf(parameter);
  return dim < 0 ? [] : (grid.keys[dim] ?? []).slice();
}

/**
 * Lists every object of the model, meshes first, then deformers, then parts.
 *
 * @param model - The model.
 * @returns All objects.
 */
export function allObjects(model: Model): RigObject[] {
  return [
    ...model.meshes.map((object): RigObject => ({ kind: 'mesh', object })),
    ...model.deformers.map((object): RigObject =>
      object.kind === 'warp' ? { kind: 'warp', object } : { kind: 'rotation', object },
    ),
    ...model.parts.map((object): RigObject => ({ kind: 'part', object })),
  ];
}

/**
 * Lists the objects bound to a parameter.
 *
 * @param model - The model.
 * @param parameter - Parameter id.
 * @returns Ids of objects whose grid uses the parameter.
 */
export function objectsBoundTo(model: Model, parameter: Id): Id[] {
  return allObjects(model)
    .filter((o) => gridOf(o).parameters.includes(parameter))
    .map((o) => o.object.id);
}

/**
 * Renames a parameter everywhere it is used by keyform grids.
 *
 * @param model - The model.
 * @param from - Old id.
 * @param to - New id.
 * @returns The new model.
 */
export function renameParameterInGrids(model: Model, from: Id, to: Id): Model {
  return {
    ...model,
    meshes: model.meshes.map((m) => {
      const keyforms = renameGridParameter(m.keyforms, from, to);
      return keyforms === m.keyforms ? m : { ...m, keyforms };
    }),
    deformers: model.deformers.map((d): Deformer => {
      if (d.kind === 'warp') {
        const keyforms = renameGridParameter(d.keyforms, from, to);
        return keyforms === d.keyforms ? d : { ...d, keyforms };
      }
      const keyforms = renameGridParameter(d.keyforms, from, to);
      return keyforms === d.keyforms ? d : { ...d, keyforms };
    }),
    parts: model.parts.map((p) => {
      const keyforms = renameGridParameter(p.keyforms, from, to);
      return keyforms === p.keyforms ? p : { ...p, keyforms };
    }),
  };
}

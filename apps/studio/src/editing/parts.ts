/**
 * Character parts: the model's meshes grouped the way a person would name
 * them (Face, Front hair, Left arm), rather than one entry per layer, and
 * which parameters move each one.
 *
 * @module
 */
import type { Id, Model } from '@vis-anima/core';
import { boundsOf, guessRoles, namesOf, rigParameterGroup, type RigRole } from './autorig.js';
import { findObject, gridOf } from './objects.js';
import { poseRig } from './rig-pose.js';

/** A named part of the character. */
export interface CharacterPart {
  /** Stable id within the model, such as `armL`. */
  id: string;
  /** Plain name, such as "Left arm". Sides follow the screen. */
  name: string;
  /** Its meshes, back to front. Empty for a part the art has no layer for. */
  ids: Id[];
  /** Whether it is background, with nothing to rig. */
  scenery?: boolean;
  /** For a part with no meshes: what adding its layer would give. */
  missing?: string;
}

/** How a role is listed. */
interface PartKind {
  /** Part id, before any side. */
  id: string;
  /** Name, before any side. */
  name: string;
  /** Whether the left and right ones are listed apart. */
  sided?: boolean;
  /** Whether each layer is its own part, named after the layer. */
  named?: boolean;
  /** Whether it is background, with nothing to rig. */
  scenery?: boolean;
  /** What is lost without it, for parts worth pointing out as missing. */
  missing?: string;
}

/** The parts in list order, head to toe, with the roles in each. */
const KINDS: readonly (readonly [PartKind, readonly RigRole[]])[] = [
  [{ id: 'face', name: 'Face' }, ['face', 'nose', 'ear', 'blush', 'chinShadow', 'hairShadow']],
  [
    {
      id: 'eyes',
      name: 'Eyes',
      missing: 'With the eyes on their own layers, the character can blink and look around.',
    },
    ['eyeWhite', 'iris', 'eyelid', 'eyeClosed'],
  ],
  [{ id: 'brows', name: 'Brows' }, ['brow']],
  [
    {
      id: 'mouth',
      name: 'Mouth',
      missing: 'With the mouth on its own layer, the character can talk.',
    },
    ['mouth', 'mouthInner', 'mouthOpen'],
  ],
  [{ id: 'glasses', name: 'Glasses' }, ['glasses']],
  [{ id: 'effects', name: 'Tears and marks' }, ['tears', 'sweat', 'angerMark']],
  [{ id: 'hairFront', name: 'Front hair' }, ['hairFront']],
  [{ id: 'hairSide', name: 'Side hair' }, ['hairSide']],
  [{ id: 'hairBack', name: 'Back hair' }, ['hairBack']],
  [{ id: 'ears', name: 'Ears and ahoge' }, ['headUpright']],
  [{ id: 'head', name: 'Head detail', named: true }, ['head', 'headSway']],
  [{ id: 'neck', name: 'Neck' }, ['neck']],
  [{ id: 'arm', name: 'arm', sided: true }, ['arm']],
  [{ id: 'body', name: 'Body' }, ['body']],
  [{ id: 'worn', name: 'Accessory', named: true }, ['bodySway']],
  [{ id: 'tail', name: 'Tail' }, ['tail']],
  [{ id: 'legs', name: 'Legs' }, ['legs']],
  [{ id: 'other', name: 'Background', named: true, scenery: true }, ['ignore']],
];

/** Body layers worth listing apart from the body itself. */
const ACCESSORY_NAME = /accessor|belt|sash|bag|jewel|brooch|badge/;

/**
 * Turns a layer name into something readable: no file endings, numbering or
 * underscores, and a capital first letter.
 *
 * @param name - The layer's name, such as `accessory_00002.png`.
 * @returns Such as "Accessory"; empty when nothing readable is left.
 */
export function plainName(name: string): string {
  const words = name
    .replace(/\.(png|psd|jpe?g|webp)$/i, '')
    .replace(/^layer[-_ ]+/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\d{2,}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Groups a model's meshes into named parts, listed head to toe.
 *
 * Eyes and mouth are listed even without meshes when there is a face, saying
 * what their layers would add.
 *
 * @param model - The model.
 * @returns The parts.
 */
export function characterParts(model: Model): CharacterPart[] {
  const roles = guessRoles(model);
  const defaults = new Map(model.parameters.map((p) => [p.id, p.default]));
  const rest = poseRig(model, (id) => defaults.get(id) ?? 0).meshes;
  /**
   * The middle of some meshes, across.
   *
   * @param ids - The meshes.
   * @returns Canvas x.
   */
  const middle = (ids: Id[]) => {
    const b = boundsOf(rest, ids);
    return (b.minX + b.maxX) / 2;
  };
  const faces = model.meshes.filter((m) => roles.get(m.id) === 'face').map((m) => m.id);
  const centre = middle(faces.length ? faces : model.meshes.map((m) => m.id));

  const parts: CharacterPart[] = [];
  for (const [kind, kindRoles] of KINDS) {
    const meshes = model.meshes.filter((m) => {
      const role = roles.get(m.id) ?? 'ignore';
      const accessory =
        role === 'body' && namesOf(model, m.id).some((name) => ACCESSORY_NAME.test(name));
      return kindRoles.includes(accessory ? 'bodySway' : role);
    });
    if (!meshes.length) {
      if (kind.missing && faces.length)
        parts.push({ id: kind.id, name: kind.name, ids: [], missing: kind.missing });
      continue;
    }
    const split = new Map<string, CharacterPart>();
    for (const mesh of meshes) {
      let id = kind.id;
      let name = kind.name;
      if (kind.sided) {
        const left = middle([mesh.id]) < centre;
        id += left ? 'L' : 'R';
        name = `${left ? 'Left' : 'Right'} ${name}`;
      } else if (kind.named) {
        name = plainName(mesh.name) || kind.name;
        id += `:${name}`;
      }
      const part = split.get(id);
      if (part) part.ids.push(mesh.id);
      else split.set(id, { id, name, ids: [mesh.id], ...(kind.scenery && { scenery: true }) });
    }
    parts.push(...[...split.values()].sort((a, b) => (a.id < b.id ? -1 : 1)));
  }
  return parts;
}

/**
 * Names everything {@link characterParts} depends on that editing can
 * change, so its result can be kept until one of them does.
 *
 * @param model - The model, or null.
 * @returns A key that is equal for models with the same parts.
 */
export function partsKey(model: Model | null): string {
  if (!model) return '';
  const names = model.parts.map((p) => `${p.id}=${p.name}<${p.parent}`).join('|');
  return `${names}#${model.meshes.map((m) => `${m.id}=${m.name}<${m.part}`).join('|')}`;
}

/** The parts last worked out, and what for. */
let kept: { /** Their {@link partsKey}. */ key: string; /** The parts. */ parts: CharacterPart[] } =
  {
    key: '',
    parts: [],
  };

/**
 * The parts of a model, worked out again only when its meshes, groups or
 * their names have changed.
 *
 * @param model - The model, or null.
 * @returns The parts; none without a model.
 */
export function partsOf(model: Model | null): CharacterPart[] {
  const key = partsKey(model);
  if (!model || !key) return [];
  if (kept.key !== key) kept = { key, parts: characterParts(model) };
  return kept.parts;
}

/**
 * Whether a part is marked finished. Background always counts, and a part
 * without a layer never does.
 *
 * @param model - The model.
 * @param part - The part.
 * @returns True when all its meshes are.
 */
export function isFinished(model: Model, part: CharacterPart): boolean {
  if (part.scenery) return true;
  return part.ids.length > 0 && part.ids.every((id) => model.finished?.includes(id));
}

/**
 * Marks meshes as finished, or not.
 *
 * @param model - The model.
 * @param ids - The meshes.
 * @param on - Whether they are finished.
 * @returns The new model.
 */
export function setFinished(model: Model, ids: readonly Id[], on: boolean): Model {
  const finished = model.meshes
    .map((m) => m.id)
    .filter((id) => (ids.includes(id) ? on : model.finished?.includes(id)));
  return { ...model, finished };
}

/** The part that the auto-rig's groups of parameters are about, whatever else they nudge. */
const HOMES: Readonly<Record<string, string>> = {
  Head: 'face',
  Eyes: 'eyes',
  Brows: 'brows',
  Mouth: 'mouth',
  Body: 'body',
};

/** The parameters that move some objects. */
export interface MovedBy {
  /** Parameters that are about these objects, or mostly move them. */
  own: Id[];
  /** Parameters that move at least as much of the rest of the model. */
  shared: Id[];
}

/**
 * Finds the parameters that move some objects, directly or through the
 * deformers they are in.
 *
 * @param model - The model.
 * @param ids - Meshes or deformers.
 * @returns The parameters, in the model's order.
 */
export function parametersMoving(model: Model, ids: readonly Id[]): MovedBy {
  const parents = new Map<Id, Id | null>(
    [...model.deformers, ...model.meshes].map((o) => [o.id, o.parentDeformer]),
  );
  /**
   * An object and every deformer it is in.
   *
   * @param id - The object.
   * @returns The ids, innermost first.
   */
  const chain = (id: Id) => {
    const out: Id[] = [];
    for (let at: Id | null = id; at && !out.includes(at); at = parents.get(at) ?? null)
      out.push(at);
    return out;
  };
  const mine = new Set(ids.flatMap(chain));
  const bound = new Set<Id>();
  for (const id of mine) {
    const object = findObject(model, id);
    if (object) for (const p of gridOf(object).parameters) bound.add(p);
  }
  // How many meshes each parameter moves, inside the selection and outside it.
  const inside = new Map<Id, number>();
  const outside = new Map<Id, number>();
  for (const mesh of model.meshes) {
    const up = chain(mesh.id);
    const counts = up.some((id) => ids.includes(id)) ? inside : outside;
    const moves = new Set<Id>();
    for (const id of up) {
      const object = findObject(model, id);
      if (object) for (const p of gridOf(object).parameters) moves.add(p);
    }
    for (const p of moves) counts.set(p, (counts.get(p) ?? 0) + 1);
  }
  const parts = partsOf(model);
  const selected = parts.filter((p) => p.ids.some((id) => ids.includes(id))).map((p) => p.id);
  /**
   * Whether a parameter is about these objects. Closing an eye also nudges
   * its brow, but is still the eye's; without such a home, it belongs where
   * it moves more meshes than elsewhere.
   *
   * @param p - The parameter.
   * @returns True when it is.
   */
  const isOwn = (p: Id) => {
    const home = HOMES[rigParameterGroup(p)];
    if (selected.length && parts.some((part) => part.id === home && part.ids.length))
      return selected.includes(home as string);
    return (inside.get(p) ?? 0) > (outside.get(p) ?? 0);
  };
  const list = model.parameters.map((p) => p.id).filter((p) => bound.has(p));
  return {
    own: list.filter(isOwn),
    shared: list.filter((p) => !isOwn(p)),
  };
}

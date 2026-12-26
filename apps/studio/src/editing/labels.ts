/**
 * Plain words for the auto-rig's sliders, such as "Head turn" for "Angle X".
 * Only for display: the model keeps its own names.
 *
 * @module
 */
import type { Id, Model, ParameterDef } from '@vis-anima/core';
import { RIG_PARAMETERS } from './autorig.js';

/** How a slider is described. */
export interface SliderLabel {
  /** Its name. */
  name: string;
  /** What its low and high ends do, when that is worth saying. */
  ends?: readonly [string, string];
}

/** Labels by parameter id. Left and right follow the screen. */
const LABELS: Readonly<Record<string, readonly [string, string?, string?]>> = {
  ParamAngleX: ['Head turn', 'left', 'right'],
  ParamAngleY: ['Head nod', 'down', 'up'],
  ParamAngleZ: ['Head tilt', 'left', 'right'],
  ParamBodyAngleX: ['Body turn', 'left', 'right'],
  ParamBodyAngleY: ['Body rise', 'down', 'up'],
  ParamBodyAngleZ: ['Body lean', 'left', 'right'],
  ParamBreath: ['Breath', 'out', 'in'],
  ParamShoulderY: ['Shoulders', 'down', 'up'],
  ParamArmLA: ['Left arm', 'in', 'raised'],
  ParamArmRA: ['Right arm', 'in', 'raised'],
  ParamForearmL: ['Left elbow', 'in', 'out'],
  ParamForearmR: ['Right elbow', 'in', 'out'],
  ParamHandL: ['Left wrist', 'in', 'out'],
  ParamHandR: ['Right wrist', 'in', 'out'],
  ParamEyeLOpen: ['Left eye', 'closed', 'wide'],
  ParamEyeROpen: ['Right eye', 'closed', 'wide'],
  ParamEyeLSmile: ['Left eye smile'],
  ParamEyeRSmile: ['Right eye smile'],
  ParamEyeBallX: ['Look across', 'left', 'right'],
  ParamEyeBallY: ['Look up', 'down', 'up'],
  ParamEyeBallForm: ['Iris size'],
  ParamBrowLY: ['Left brow', 'down', 'up'],
  ParamBrowRY: ['Right brow', 'down', 'up'],
  ParamBrowLAngle: ['Left brow tilt'],
  ParamBrowRAngle: ['Right brow tilt'],
  ParamBrowLX: ['Left brow shift'],
  ParamBrowRX: ['Right brow shift'],
  ParamBrowLForm: ['Left brow curve'],
  ParamBrowRForm: ['Right brow curve'],
  ParamMouthForm: ['Smile', 'frown', 'smile'],
  ParamMouthOpenY: ['Mouth', 'closed', 'open'],
  ParamHairFront: ['Front hair'],
  ParamHairFront2: ['Front hair 2'],
  ParamHairFront3: ['Front hair 3'],
  ParamHairSide: ['Side hair'],
  ParamHairSide2: ['Side hair 2'],
  ParamHairSide3: ['Side hair 3'],
  ParamHairBack: ['Back hair'],
  ParamHairBack2: ['Back hair 2'],
  ParamHairBack3: ['Back hair 3'],
  ParamEarL: ['Left ear twitch'],
  ParamEarR: ['Right ear twitch'],
};

/**
 * Describes a parameter in plain words. One the user or another tool has
 * named keeps that name.
 *
 * @param def - The parameter.
 * @returns Its label.
 */
export function sliderLabel(def: ParameterDef): SliderLabel {
  const label = LABELS[def.id];
  if (!label || RIG_PARAMETERS[def.id]?.name !== def.name) return { name: def.name };
  const [name, low, high] = label;
  return low && high ? { name, ends: [low, high] } : { name };
}

/**
 * A parameter's plain name, for showing one that a motion or expression uses.
 *
 * @param model - The model.
 * @param id - The parameter's id.
 * @returns Its name, or the id when the model has no such parameter.
 */
export function nameOf(model: Model, id: Id): string {
  const def = model.parameters.find((p) => p.id === id);
  return def ? sliderLabel(def).name : id;
}

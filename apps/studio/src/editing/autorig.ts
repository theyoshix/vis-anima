/**
 * Auto-rig: builds a complete starting rig from a model's art, so a freshly
 * imported PSD can blink, look around, talk and react to an AI straight away.
 *
 * Each mesh is given a role (face, eye white, iris, brow, mouth, hair…),
 * guessed from layer names by {@link guessRoles} and corrected by the user.
 * {@link autoRig} then creates the standard parameters, a deformer hierarchy,
 * keyforms for every parameter, hair and arm physics, blink and lip-sync parameter
 * sets, and a few expressions:
 *
 * ```
 * Body Z (rotation: ParamBodyAngleZ)
 *   Body (warp: ParamBodyAngleX, ParamBodyAngleY, ParamShoulderY; the body
 *   meshes' own keyforms swell the chest on ParamBreath)
 *     body meshes
 *     Arm L/R (rotations about the shoulders: ParamArmLA, ParamArmRA)
 *       Hand L/R (rotations about the wrists: ParamHandL, ParamHandR)
 *     Neck (warp: ParamAngleX, ParamAngleY; the top follows the chin)
 *     Body Accessories Sway (warp: ParamBodySway)
 *     Head (rotation: ParamAngleZ)
 *       Face, Head Details, Features, Hair … (warps: ParamAngleX, ParamAngleY)
 *         Eye L/R (warps: open, smile) > Iris L/R (warps: eye ball X, Y)
 *         Brow L/R (warps: height, angle), Mouth (warp: open, form), Mouth Inside
 *         Jaw (warp in Face: the chin drops as the mouth opens)
 *         Hair … Sway, Head Accessories Sway, Ears and Ahoge Sway (warps: swing, driven by physics)
 * ```
 *
 * The head turn is a pseudo-3D one: each layer is moved as if drawn on a
 * cylinder, with features moving further than the face outline and back
 * hair moving the other way, which gives parallax.
 *
 * Sides follow the screen: "L" is the eye or brow on the left of the canvas.
 * Everything is ordinary rig data, so every key can be refined by hand.
 *
 * @module
 */
import {
  createDefaultParameterValues,
  type ArtMesh,
  type Expression,
  type Id,
  type Model,
  type ParameterDef,
  type PhysicsSetting,
} from '@vis-anima/core';
import { cutMesh, meshIslands, seamPairs, sliceMesh, subMesh } from '@vis-anima/authoring';
import { createWarpDeformer, createRotationDeformer, type Bounds } from './deformers.js';
import { formParameterValues, setForm } from './grid.js';
import { setRotationForm } from './keyform-edit.js';
import { addObjectKey, updateDeformer, updateMesh } from './objects.js';
import { invertPoint, poseDeformers, poseRig, spaceTransform } from './rig-pose.js';

/** What a mesh is, for the auto-rig. */
export type RigRole =
  | 'face'
  | 'head'
  | 'nose'
  | 'ear'
  | 'blush'
  | 'glasses'
  | 'hairShadow'
  | 'chinShadow'
  | 'tears'
  | 'sweat'
  | 'angerMark'
  | 'eyeWhite'
  | 'iris'
  | 'eyelid'
  | 'eyeClosed'
  | 'brow'
  | 'mouth'
  | 'mouthInner'
  | 'mouthOpen'
  | 'hairFront'
  | 'hairSide'
  | 'hairBack'
  | 'headSway'
  | 'headUpright'
  | 'bodySway'
  | 'tail'
  | 'neck'
  | 'body'
  | 'arm'
  | 'legs'
  | 'ignore';

/** A role with its label and an explanation, for the role picker. */
export interface RigRoleInfo {
  /** The role. */
  role: RigRole;
  /** Short label. */
  label: string;
  /** What belongs here and what it does. */
  description: string;
}

/** Every role, in the order the role picker lists them. */
export const RIG_ROLES: readonly RigRoleInfo[] = [
  { role: 'face', label: 'Face', description: 'Face skin and outline. Required.' },
  {
    role: 'head',
    label: 'Head detail',
    description: 'Hat, horns and other details: move with the head.',
  },
  { role: 'nose', label: 'Nose', description: 'Sticks out, so it moves most when the head turns.' },
  {
    role: 'ear',
    label: 'Ear',
    description: 'At the side of the head: turns with the face outline.',
  },
  {
    role: 'blush',
    label: 'Blush',
    description: 'Blush or cheek lines: hidden, and shown by ParamCheek and expressions.',
  },
  {
    role: 'glasses',
    label: 'Glasses',
    description: 'Glasses, goggles, monocle: turn with the eyes so the lenses stay on them.',
  },
  {
    role: 'hairShadow',
    label: 'Hair shadow',
    description: 'The shadow the bangs cast on the face: turns with the front hair.',
  },
  {
    role: 'chinShadow',
    label: 'Chin shadow',
    description: 'The shadow under the chin, on the neck: moves with the face and jaw.',
  },
  {
    role: 'tears',
    label: 'Tears',
    description: 'Tears: hidden, and run down as ParamTear (or the crying expression) shows them.',
  },
  {
    role: 'sweat',
    label: 'Sweat drop',
    description: 'A sweat drop: hidden, and slides in with ParamSweat (nervous, embarrassed).',
  },
  {
    role: 'angerMark',
    label: 'Anger mark',
    description: 'An anger vein or mark: hidden, and pops in with ParamAnger (angry).',
  },
  { role: 'eyeWhite', label: 'Eye white', description: 'The white of an eye; closes on blink.' },
  {
    role: 'iris',
    label: 'Iris',
    description: 'Iris, pupil and highlights: follow the gaze, close with the eye.',
  },
  { role: 'eyelid', label: 'Eyelid', description: 'Lashes and eye outline: close on blink.' },
  {
    role: 'eyeClosed',
    label: 'Closed eye',
    description: 'A drawn closed eye: replaces the open eye as it closes.',
  },
  { role: 'brow', label: 'Brow', description: 'An eyebrow: moves up and down and tilts.' },
  { role: 'mouth', label: 'Mouth', description: 'Lips or the closed mouth line: open and smile.' },
  {
    role: 'mouthInner',
    label: 'Mouth inside',
    description: 'Inside of the mouth, teeth, tongue: shown as the mouth opens.',
  },
  {
    role: 'mouthOpen',
    label: 'Open mouth',
    description: 'A drawn open mouth: grows in and replaces the closed mouth as it opens.',
  },
  { role: 'hairFront', label: 'Front hair', description: 'Bangs: swing with physics.' },
  { role: 'hairSide', label: 'Side hair', description: 'Locks beside the face: swing.' },
  { role: 'hairBack', label: 'Back hair', description: 'Hair behind the head: swings.' },
  {
    role: 'headSway',
    label: 'Head accessory',
    description: 'Ribbons, earrings, hair clips: hang from the top and swing with the head.',
  },
  {
    role: 'headUpright',
    label: 'Ears and ahoge',
    description:
      'Animal ears, ahoge, antennae: stand up from the head and sway from their base. Animal ears also twitch.',
  },
  {
    role: 'bodySway',
    label: 'Body accessory',
    description: 'Skirt, cape, tie, necklace: hang from the top and swing with the body.',
  },
  {
    role: 'tail',
    label: 'Tail',
    description:
      'Swings about the end nearest the body (ParamTail), with physics; wags with ParamTailWag.',
  },
  {
    role: 'neck',
    label: 'Neck',
    description: 'The neck: its top follows the chin as the head turns.',
  },
  { role: 'body', label: 'Body', description: 'Neck, torso, clothes: turn and breathe.' },
  {
    role: 'arm',
    label: 'Arm',
    description:
      'An arm, sleeve or hand: swings from the shoulder. A forearm bends at the elbow, a hand at the wrist.',
  },
  {
    role: 'legs',
    label: 'Legs',
    description: 'Legs, feet, shoes: stay planted while the body turns and tilts from the hips.',
  },
  { role: 'ignore', label: 'Ignore', description: 'Left exactly as it is.' },
];

/** A mesh that may be the face, and how many other meshes sit on it. */
interface FaceCandidate {
  /** Mesh id. */
  id: Id;
  /** Meshes whose centre is inside it. */
  score: number;
}

/** Name patterns for each role, tried in order; the first match wins. */
const NAME_RULES: readonly (readonly [RigRole | 'hair', RegExp])[] = [
  ['eyeClosed', /(eye|目).*(clos|shut|閉)|(clos|shut|閉).*(eye|目)|閉じ/],
  ['mouthOpen', /(mouth|口).*(open|開)|(open|開).*(mouth|口)/],
  ['ignore', /\b(ignore|guide|sketch|reference|ref|bg|backdrop)\b|background|背景/],
  ['glasses', /glasses|spectacles|eyewear|megane|goggles|monocle|眼鏡|メガネ|めがね|ゴーグル/],
  ['hairShadow', /(hair|bangs?|fringe).?shadow|shadow.?(hair|bangs?)|髪.?影|前髪.?影/],
  ['chinShadow', /(neck|chin|jaw).?shadow|shadow.?(neck|chin)|首.?影|顎.?影/],
  ['tears', /(?<![a-z])tear(s|drop)?(?![a-z])|crying|涙/],
  ['sweat', /sweat|汗/],
  ['angerMark', /anger|angry|vein|怒|💢/],
  ['iris', /iris|pupil|highlight|hilight|eyeball|瞳|ハイライト/],
  ['eyeWhite', /white|sclera|白目/],
  ['brow', /brow|眉/],
  ['mouthInner', /teeth|tooth|tongue|mouth.?(in|inside|inner)|inner.?mouth|口内|歯|舌/],
  ['eyelid', /lash|lid|eye|睫|まつ|まぶた|目/],
  ['mouth', /mouth|(?<![a-z])lips?(?![a-z])|口/],
  [
    'headUpright',
    /(cat|dog|fox|wolf|bunny|rabbit|animal|kemo|beast).?ears?|kemomimi|ahoge|antenna|ケモミミ|獣耳|猫耳|犬耳|狐耳|うさ耳|うさみみ|アホ毛|触角/,
  ],
  ['headSway', /ribbon|earring|hair.?(bow|clip|pin|tie)|リボン|ピアス|イヤリング/],
  [
    'bodySway',
    /skirt|cape|cloak|coat.?tail|necklace|pendant|neck.?tie|(?<![a-z])tie(?![a-z])|scarf|muffler|スカート|マント|ネクタイ|ネックレス|ペンダント|マフラー/,
  ],
  ['tail', /(?<!pony|twin|pig)tail|尻尾|しっぽ/],
  ['hairFront', /bang|fringe|front.?hair|hair.?front|前髪/],
  ['hairSide', /side.?hair|hair.?side|sidelock|横髪|もみあげ/],
  ['hairBack', /back.?hair|hair.?back|後ろ?髪/],
  ['hair', /hair|(pony|twin|pig)tail|髪/],
  ['face', /face|skin|head|顔|輪郭/],
  ['blush', /blush|cheek|頬|照れ/],
  ['nose', /nose|鼻/],
  ['ear', /(?<![a-z])ears?(l|r)?(?![a-z])|耳/],
  ['head', /hat|horn|帽|角/],
  [
    'legs',
    /(?<![a-z])legs?(?![a-z])|thigh|knee|(?<![a-z])shins?(?![a-z])|calf|calves|foot|feet|(?<![a-z])shoes?(?![a-z])|(?<![a-z])boots?(?![a-z])|(?<![a-z])socks?(?![a-z])|stocking|tights|pants|trousers|shorts|脚|足|靴|ズボン/,
  ],
  ['arm', /arm|hand|sleeve|腕|手|袖/],
  ['neck', /neck|首/],
  ['body', /body|torso|cloth|shirt|chest|shoulder|体|服/],
];

/** How far each head layer moves when the head turns, relative to the features. */
export const LAYER_DEPTH = {
  features: 1,
  head: 0.6,
  face: 0.35,
  hairFront: 0.75,
  hairSide: 0.45,
  hairBack: -0.35,
  nose: 1.2,
} as const;

/** Largest head turn, in degrees on the imaginary cylinder, at depth 1. */
const TURN_X_DEGREES = 18;
/** Largest head nod, in degrees on the imaginary cylinder, at depth 1. */
const TURN_Y_DEGREES = 14;
/** Head tilt in degrees for each unit of ParamAngleZ. */
const HEAD_TILT_PER_UNIT = 0.4;
/**
 * For a figure without legs, how far up the torso (as a fraction of it) the
 * body's tilt fades in from nothing at the bottom edge.
 */
export const PLANTED_SPAN = 0.6;
/** Body tilt in degrees for each unit of ParamBodyAngleZ. */
const BODY_TILT_PER_UNIT = 0.4;
/** Shoulder lift, as a fraction of the torso's height, at ParamShoulderY 10. */
export const SHOULDER_LIFT = 0.04;
/** Eye-open keys of the cross-fade between the open and the drawn closed eye. */
const BLINK_KEYS = [0, 0.05, 0.15, 0.25, 1];
/** How far ParamBrowLX 1 draws a brow towards the middle, as a fraction of the face's width. */
export const BROW_KNIT = 0.04;
/** How far ParamBrowLForm 1 arches a brow's middle up, as a fraction of the face's height. */
export const BROW_ARCH = 0.025;
/** How much ParamEyeBallForm 1 grows the iris (and -1 shrinks it), as a fraction. */
export const IRIS_FORM_SCALE = 0.15;
/** Arm swing in degrees for each unit of ParamArmLA or ParamArmRA, in the gentle half of the range. */
const ARM_SWING_PER_UNIT = 2;
/** How far ParamArmLA 10 raises the arm out from the side, in degrees: up past the shoulder. */
export const ARM_RAISED = 95;
/** How far ParamForearmL 10 bends the elbow outwards, in degrees: the hand comes up. */
export const FOREARM_RAISED = 55;
/** Where a raising arm's range turns from gentle to wide. */
const RAISE_FROM = 5;
/** Tail swing in degrees for each unit of ParamTail. */
const TAIL_SWING_PER_UNIT = 20;
/** How far the chin drops at ParamMouthOpenY 1, as a share of the face's height. */
const JAW_DROP = 0.035;
/** How far a brow dips when its eye closes, as a share of the face's height. */
const BROW_BLINK_DIP = 0.015;
/** How far the upper lid follows the gaze up or down, as a share of the eye's half-height. */
const LID_GAZE_FOLLOW = 0.2;
/** How much wider the mouth gets at a full smile. */
const SMILE_WIDEN = 0.08;
/** How much of the gaze a highlight follows; reflections stay more or less put. */
const HIGHLIGHT_GAZE = 0.6;
/** How much narrower the iris gets looking fully to the side, as on a sphere. */
const IRIS_SIDE_SQUASH = 0.15;
/** How far the blush rises at a full smile, as a share of the face's height. */
const BLUSH_SMILE_LIFT = 0.015;
/** Hand swing in degrees for each unit of ParamHandL or ParamHandR, outwards. */
const HAND_SWING_PER_UNIT = 3;
/** Names that mark an arm layer (or its group) as the hand. */
const HAND_NAME = /hand|glove|fist|wrist|finger|手/;
/** Names that mark the lower part of an arm, which bends at the elbow. */
const FOREARM_NAME = /fore.?arm|lower.?arm|elbow|前腕|下腕|肘/;
/** Names of upper arms. */
const UPPER_ARM_NAME = /upper.?arm|上腕|二の腕/;
/** Elbow bend in degrees for each unit of ParamForearmL or ParamForearmR, outwards. */
const FOREARM_SWING_PER_UNIT = 3;
/** How much further the upper half of the eye opens at ParamEyeLOpen 2, as a share of its height. */
const EYE_WIDE_UP = 0.3;
/** How much further the lower half of the eye opens at ParamEyeLOpen 2. */
const EYE_WIDE_DOWN = 0.1;
/** How much the iris shrinks at ParamEyeLOpen 2, so wide eyes show more white. */
const IRIS_WIDE_SHRINK = 0.12;

/**
 * How far a wide-open eye stretches vertically about its centre.
 *
 * @param above - Whether the point is above the eye's centre.
 * @param open - The eye-open value; above 1 opens the eye wide.
 * @returns The vertical scale, 1 when the eye is not wide open.
 */
export function eyeWideScale(above: boolean, open: number): number {
  return 1 + Math.max(open - 1, 0) * (above ? EYE_WIDE_UP : EYE_WIDE_DOWN);
}

/**
 * The editor group an auto-rig parameter is listed under.
 *
 * @param id - Parameter id.
 * @returns The group id, such as `Eyes`.
 */
export function rigParameterGroup(id: Id): Id {
  if (/^Param(HeadSway|HeadUpright|Ear|BodySway|Tail)/.test(id)) return 'Accessories';
  if (/^Param(Cheek|Tear|Sweat|Anger)/.test(id)) return 'Effects';
  if (/^ParamAngle/.test(id)) return 'Head';
  if (/^Param(Body|Breath|Shoulder)/.test(id)) return 'Body';
  if (/^Param(Arm|Forearm|Hand)/.test(id)) return 'Arms';
  if (/^ParamEye/.test(id)) return 'Eyes';
  if (/^ParamBrow/.test(id)) return 'Brows';
  if (/^ParamMouth/.test(id)) return 'Mouth';
  if (/^ParamHair/.test(id)) return 'Hair';
  return 'Other';
}

/** Standard parameters the auto-rig can create, with their usual ranges. */
export const RIG_PARAMETERS: Readonly<Record<string, ParameterDef>> = Object.fromEntries(
  (
    [
      ['ParamAngleX', 'Angle X', -30, 30, 0],
      ['ParamAngleY', 'Angle Y', -30, 30, 0],
      ['ParamAngleZ', 'Angle Z', -30, 30, 0],
      ['ParamBodyAngleX', 'Body X', -10, 10, 0],
      ['ParamBodyAngleY', 'Body Y', -10, 10, 0],
      ['ParamBodyAngleZ', 'Body Z', -10, 10, 0],
      ['ParamBreath', 'Breath', 0, 1, 0],
      ['ParamShoulderY', 'Shoulders', -10, 10, 0],
      ['ParamArmLA', 'Arm L', -10, 10, 0],
      ['ParamArmRA', 'Arm R', -10, 10, 0],
      ['ParamForearmL', 'Forearm L', -10, 10, 0],
      ['ParamForearmR', 'Forearm R', -10, 10, 0],
      ['ParamHandL', 'Hand L', -10, 10, 0],
      ['ParamHandR', 'Hand R', -10, 10, 0],
      ['ParamEyeLOpen', 'Eye L Open', 0, 2, 1],
      ['ParamEyeLSmile', 'Eye L Smile', 0, 1, 0],
      ['ParamEyeROpen', 'Eye R Open', 0, 2, 1],
      ['ParamEyeRSmile', 'Eye R Smile', 0, 1, 0],
      ['ParamEyeBallX', 'Eyeball X', -1, 1, 0],
      ['ParamEyeBallY', 'Eyeball Y', -1, 1, 0],
      ['ParamEyeBallForm', 'Eyeball Form', -1, 1, 0],
      ['ParamBrowLY', 'Brow L Y', -1, 1, 0],
      ['ParamBrowRY', 'Brow R Y', -1, 1, 0],
      ['ParamBrowLAngle', 'Brow L Angle', -1, 1, 0],
      ['ParamBrowRAngle', 'Brow R Angle', -1, 1, 0],
      ['ParamBrowLX', 'Brow L X', -1, 1, 0],
      ['ParamBrowRX', 'Brow R X', -1, 1, 0],
      ['ParamBrowLForm', 'Brow L Form', -1, 1, 0],
      ['ParamBrowRForm', 'Brow R Form', -1, 1, 0],
      ['ParamMouthForm', 'Mouth Form', -1, 1, 0],
      ['ParamMouthOpenY', 'Mouth Open', 0, 1, 0],
      ['ParamHairFront', 'Hair Front', -1, 1, 0],
      ['ParamHairSide', 'Hair Side', -1, 1, 0],
      ['ParamHairBack', 'Hair Back', -1, 1, 0],
      ['ParamHairFront2', 'Hair Front 2', -1, 1, 0],
      ['ParamHairFront3', 'Hair Front 3', -1, 1, 0],
      ['ParamHairSide2', 'Hair Side 2', -1, 1, 0],
      ['ParamHairSide3', 'Hair Side 3', -1, 1, 0],
      ['ParamHairBack2', 'Hair Back 2', -1, 1, 0],
      ['ParamHairBack3', 'Hair Back 3', -1, 1, 0],
      ['ParamHeadSway', 'Head Accessories', -1, 1, 0],
      ['ParamHeadUpright', 'Ears and Ahoge', -1, 1, 0],
      ['ParamEarL', 'Ear L Twitch', 0, 1, 0],
      ['ParamEarR', 'Ear R Twitch', 0, 1, 0],
      ['ParamEarForm', 'Ear Form', -1, 1, 0],
      ['ParamBodySway', 'Body Accessories', -1, 1, 0],
      ['ParamTail', 'Tail', -1, 1, 0],
      ['ParamTailWag', 'Tail Wag', -10, 10, 0],
      ['ParamCheek', 'Cheek', 0, 1, 0],
      ['ParamTear', 'Tears', 0, 1, 0],
      ['ParamSweat', 'Sweat', 0, 1, 0],
      ['ParamAnger', 'Anger Mark', 0, 1, 0],
    ] as const
  ).map(([id, name, min, max, def]) => [
    id,
    { id, name, min, max, default: def, group: rigParameterGroup(id) },
  ]),
);

/** Raised when the auto-rig cannot run. */
export class AutoRigError extends Error {
  /**
   * Creates the error.
   *
   * @param message - What is wrong.
   */
  constructor(message: string) {
    super(message);
    this.name = 'AutoRigError';
  }
}

/** Options for {@link autoRig}. */
export interface AutoRigOptions {
  /** Role of each mesh; meshes not listed are ignored. */
  roles: ReadonlyMap<Id, RigRole>;
  /** Add hair and arm physics. Defaults to true. */
  physics?: boolean;
  /** Add the standard expressions (happy, sad, angry, surprised, smug and more) unless the names are taken. Defaults to true. */
  expressions?: boolean;
}

/** The rigged model and notes about what was done. */
export interface AutoRigResult {
  /** The rigged model. */
  model: Model;
  /** Things the user should know, such as missing roles. */
  warnings: string[];
}

/** How much of the canvas, each way, a layer fills to be taken for a backdrop. */
const BACKDROP_COVER = 0.95;

/**
 * Guesses each mesh's role from its name and the names of its parts, then
 * from its position relative to the face.
 *
 * @param model - The model.
 * @returns A role for every mesh.
 */
export function guessRoles(model: Model): Map<Id, RigRole> {
  const parts = new Map(model.parts.map((p) => [p.id, p]));
  const guesses = new Map<Id, RigRole | 'hair' | null>();
  for (const mesh of model.meshes) {
    const names = [mesh.name, mesh.id];
    for (let part = mesh.part; part; part = parts.get(part)?.parent ?? null) {
      const p = parts.get(part);
      if (!p) break;
      names.push(p.name, p.id);
    }
    let found: RigRole | 'hair' | null = null;
    for (const name of names) {
      const lower = name.toLowerCase();
      found = NAME_RULES.find(([, pattern]) => pattern.test(lower))?.[0] ?? null;
      if (found) break;
    }
    guesses.set(mesh.id, found);
  }

  const rest = restPositions(model);
  // An unnamed layer filling the whole canvas is a backdrop, not the body.
  const { width, height, pixelsPerUnit } = model.canvas;
  for (const mesh of model.meshes) {
    if (guesses.get(mesh.id) !== null) continue;
    const b = boundsOf(rest, [mesh.id]);
    const covers = (b.maxX - b.minX) * pixelsPerUnit >= BACKDROP_COVER * width;
    if (covers && (b.maxY - b.minY) * pixelsPerUnit >= BACKDROP_COVER * height)
      guesses.set(mesh.id, 'ignore');
  }
  /**
   * Area of a mesh's box.
   *
   * @param id - Mesh id.
   * @returns The area.
   */
  const area = (id: Id) => {
    const b = boundsOf(rest, [id]);
    return (b.maxX - b.minX) * (b.maxY - b.minY);
  };
  const all = boundsOf(rest, [...rest.keys()]);
  if (![...guesses.values()].includes('face')) {
    // No face by name: of the large unnamed meshes in the upper half, the one
    // with the most other meshes on it (eyes, mouth…), drawn last.
    const midY = (all.minY + all.maxY) / 2;
    const centres = model.meshes.map((m) => centreOf(boundsOf(rest, [m.id])));
    const candidates = model.meshes.filter(
      (m, i) => guesses.get(m.id) === null && (centres[i]?.[1] ?? Infinity) < midY,
    );
    const largest = Math.max(0, ...candidates.map((m) => area(m.id)));
    let best: FaceCandidate | null = null;
    for (const m of candidates) {
      if (area(m.id) < largest * 0.4) continue;
      const b = boundsOf(rest, [m.id]);
      const score = centres.filter(
        ([x, y]) => x > b.minX && x < b.maxX && y > b.minY && y < b.maxY,
      ).length;
      if (!best || score >= best.score) best = { id: m.id, score };
    }
    if (best) guesses.set(best.id, 'face');
  }
  const faceIds = model.meshes.filter((m) => guesses.get(m.id) === 'face').map((m) => m.id);
  const face = faceIds.length ? boundsOf(rest, faceIds) : null;
  const faceIndex = model.meshes.findIndex((m) => guesses.get(m.id) === 'face');

  const roles = new Map<Id, RigRole>();
  model.meshes.forEach((mesh, index) => {
    const guess = guesses.get(mesh.id) ?? null;
    /**
     * Whether the mesh is centred below the chin.
     *
     * @returns True below the face.
     */
    const below = () => !!face && centreOf(boundsOf(rest, [mesh.id]))[1] > face.maxY;
    if (guess === 'hair') roles.set(mesh.id, index > faceIndex ? 'hairFront' : 'hairBack');
    // A ribbon or bow below the chin is on the clothes, not the head.
    else if ((guess === 'headSway' || guess === 'headUpright') && below())
      roles.set(mesh.id, 'bodySway');
    else if (guess) roles.set(mesh.id, guess);
    else if (!face) roles.set(mesh.id, 'ignore');
    else {
      const [x, y] = centreOf(boundsOf(rest, [mesh.id]));
      const inHead = x >= face.minX && x <= face.maxX && y >= face.minY && y <= face.maxY;
      roles.set(mesh.id, inHead ? 'head' : y > face.maxY ? 'body' : 'head');
    }
  });
  return roles;
}

/**
 * Rest positions of every mesh on the canvas.
 *
 * @param model - The model.
 * @returns Positions by mesh id.
 */
function restPositions(model: Model): Map<Id, Float32Array> {
  const defaults = createDefaultParameterValues(model);
  return poseRig(model, (id) => defaults.get(id) ?? 0).meshes;
}

/**
 * Bounding box of some meshes' positions.
 *
 * @param positions - Positions by mesh id.
 * @param ids - The meshes.
 * @returns The box; all zero when there are no points.
 */
export function boundsOf(positions: ReadonlyMap<Id, Float32Array>, ids: readonly Id[]): Bounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const id of ids) {
    const p = positions.get(id);
    if (!p) continue;
    for (let i = 0; i + 1 < p.length; i += 2) {
      minX = Math.min(minX, p[i] as number);
      maxX = Math.max(maxX, p[i] as number);
      minY = Math.min(minY, p[i + 1] as number);
      maxY = Math.max(maxY, p[i + 1] as number);
    }
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  return { minX, minY, maxX, maxY };
}

/**
 * Centre of a box.
 *
 * @param b - The box.
 * @returns Its centre.
 */
function centreOf(b: Bounds): [number, number] {
  return [(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2];
}

/**
 * Clamps a number.
 *
 * @param v - The number.
 * @param lo - Lower limit.
 * @param hi - Upper limit.
 * @returns The clamped number.
 */
function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Degrees to radians. */
const RAD = Math.PI / 180;

/**
 * Moves a point the way a pseudo-3D head turn moves it: as if drawn on a
 * cylinder (and, for nodding, a horizontal one) that turns. Points near the
 * middle move most, and the side turning away shrinks a little.
 *
 * @param x - Canvas x.
 * @param y - Canvas y.
 * @param face - The face's box, which the cylinder fits.
 * @param ax - Turn from -1 (left) to 1 (right).
 * @param ay - Nod from -1 (down) to 1 (up).
 * @param depth - How far this layer moves; negative for layers behind the head's axis.
 * @returns The moved point.
 */
export function turnPoint(
  x: number,
  y: number,
  face: Bounds,
  ax: number,
  ay: number,
  depth: number,
): [number, number] {
  const [cx, cy] = centreOf(face);
  const rx = Math.max((face.maxX - face.minX) / 2, 1e-6);
  const ry = Math.max((face.maxY - face.minY) / 2, 1e-6);
  const k = 0.85;
  const u = (x - cx) / rx;
  const v = (y - cy) / ry;
  // Beyond the cylinder (|u·k| > 1) points move like its edge.
  const tu = Math.asin(clamp(u * k, -1, 1));
  const tv = Math.asin(clamp(v * k, -1, 1));
  const phiX = depth * ax * TURN_X_DEGREES * RAD;
  const phiY = -depth * ay * TURN_Y_DEGREES * RAD;
  const dx = (rx * (Math.sin(tu + phiX) - Math.sin(tu))) / k;
  const dy = (ry * (Math.sin(tv + phiY) - Math.sin(tv))) / k;
  // The side turning away gets a little shorter, the near side a little taller.
  const shrinkY = 1 - 0.06 * depth * ax * clamp(u, -1, 1);
  const shrinkX = 1 - 0.05 * depth * ay * clamp(v, -1, 1);
  return [cx + (x - cx + dx) * shrinkX, cy + (y - cy + dy) * shrinkY];
}

/** A function giving a moved canvas point, given parameter values. */
export type Displacement = (
  x: number,
  y: number,
  value: (parameter: Id) => number,
) => [number, number];

/** How one auto-rigged warp deformer moves. */
interface WarpRig {
  /** Deformer id. */
  id: Id;
  /** Keys for each bound parameter. */
  keys: readonly (readonly [Id, readonly number[]])[];
  /** Where a rest lattice point goes at some parameter values. */
  move: Displacement;
  /** Opacity at some parameter values; 1 when omitted. */
  opacity?: (value: (parameter: Id) => number) => number;
}

/** How one auto-rigged mesh bends: its own keyforms, vertex by vertex. */
interface SkinRig {
  /** Mesh id. */
  id: Id;
  /** Keys for each bound parameter. */
  keys: readonly (readonly [Id, readonly number[]])[];
  /**
   * Where a rest vertex goes at some parameter values.
   *
   * @param index - The vertex.
   * @param x - Its rest canvas x.
   * @param y - Its rest canvas y.
   * @param value - Parameter values.
   * @returns The moved point.
   */
  move: (index: number, x: number, y: number, value: (parameter: Id) => number) => [number, number];
}

/** How one auto-rigged rotation deformer moves. */
interface RotationRig {
  /** Deformer id. */
  id: Id;
  /** Parameter that turns it. */
  parameter: Id;
  /** Its keys. */
  keys: readonly number[];
  /** Degrees per unit of the parameter. */
  degreesPerUnit: number;
  /** Degrees at full positive value, when the upper half of the range swings further than the lower. */
  raised?: number;
}

/**
 * The angle of a rotation that raises: gentle (`perUnit` degrees a unit) up to
 * {@link RAISE_FROM}, so small movements such as hands drifting while talking
 * stay small, then on to `raised` degrees at 10, far enough to lift a hand
 * above the head.
 *
 * @param value - The parameter value, -10 to 10; positive is outwards.
 * @param perUnit - Degrees a unit in the gentle range (negative turns the other way).
 * @param raised - Degrees at 10 (same sign as `perUnit`), or undefined for a straight line.
 * @returns The angle in degrees.
 */
export function raisingAngle(value: number, perUnit: number, raised?: number): number {
  if (raised === undefined || value <= RAISE_FROM) return value * perUnit;
  const knee = RAISE_FROM * perUnit;
  return knee + ((value - RAISE_FROM) / (10 - RAISE_FROM)) * (raised - knee);
}

/**
 * Builds a complete starting rig. Meshes with a role are first frozen in
 * their rest pose on the canvas (any old deformers and keys they had are
 * dropped); meshes with the `ignore` role, or none, are left alone.
 *
 * @param source - The model.
 * @param options - Roles and what to add.
 * @returns The rigged model and warnings.
 * @throws AutoRigError when no mesh is a face, or a standard parameter is
 *   already used by meshes or deformers that are not being rigged.
 */
export function autoRig(source: Model, options: AutoRigOptions): AutoRigResult {
  const warnings: string[] = [];
  const hasRole = source.meshes.filter((m) => (options.roles.get(m.id) ?? 'ignore') !== 'ignore');
  if (!hasRole.some((m) => options.roles.get(m.id) === 'face'))
    throw new AutoRigError('Mark at least one mesh as the face.');
  // What an earlier rig used, so whatever it leaves unused can go.
  const oldRig = oldRigParameters(source, new Set(hasRole.map((m) => m.id)));
  const split = splitPairedMeshes(
    freeze(source, new Set(hasRole.map((m) => m.id)), warnings),
    options.roles,
  );
  const painted = cutPaintedArms(split.model, split.roles);
  // Arms drawn in one piece get an elbow and a wrist the same way.
  const whole = cutWholeArms(painted.model, painted.roles, new Set(painted.arms.keys()));
  let model = whole.model;
  const byRole = new Map<RigRole, Id[]>();
  for (const mesh of model.meshes) {
    const role = whole.roles.get(mesh.id) ?? 'ignore';
    if (role === 'ignore') continue;
    byRole.set(role, [...(byRole.get(role) ?? []), mesh.id]);
  }
  /**
   * Meshes with a role.
   *
   * @param role - The role.
   * @returns Mesh ids.
   */
  const ids = (role: RigRole) => byRole.get(role) ?? [];
  const rigged = new Set([...byRole.values()].flat());
  // Pendulums from an earlier auto-rig are rebuilt; your own stay.
  if (model.physics)
    model = {
      ...model,
      physics: {
        ...model.physics,
        settings: model.physics.settings.filter((s) => !isAutoPhysics(s)),
      },
    };
  const rest = restPositions(model);
  const face = boundsOf(rest, ids('face'));
  const [faceX] = centreOf(face);
  const faceHeight = face.maxY - face.minY;

  // Split paired features into the screen-left (L) and screen-right (R) side.
  /**
   * Meshes of a role on one side of the face.
   *
   * @param role - The role.
   * @param s - `L` for the left of the canvas, `R` for the right.
   * @returns Mesh ids.
   */
  const side = (role: RigRole, s: 'L' | 'R') =>
    ids(role).filter((id) => centreOf(boundsOf(rest, [id]))[0] < faceX === (s === 'L'));

  // Parameters.
  const used = new Set<Id>();
  /**
   * Makes sure a standard parameter exists and returns its id.
   *
   * @param id - Parameter id from {@link RIG_PARAMETERS}.
   * @returns The id.
   */
  const param = (id: Id): Id => {
    used.add(id);
    return id;
  };

  const warps: WarpRig[] = [];
  const rotations: RotationRig[] = [];
  /** Height of the art on each sway parameter, in face heights. */
  const swayHeights = new Map<Id, number>();
  /**
   * Creates a warp deformer, unless it would be empty.
   *
   * @param name - Deformer name.
   * @param children - Meshes and deformers inside it.
   * @param rows - Lattice rows.
   * @param columns - Lattice columns.
   * @param margin - Room around the children, as a share of their size. Use 0
   *   when an edge must stay exactly still, so a lattice row lies on it.
   * @returns The id, or null when there are no children.
   */
  const warp = (
    name: string,
    children: readonly Id[],
    rows: number,
    columns: number,
    margin = 0.15,
  ) => {
    if (children.length === 0) return null;
    const created = createWarpDeformer(model, { children, name, rows, columns, margin });
    model = created.model;
    return created.id;
  };
  /**
   * Keeps only real ids.
   *
   * @param list - Ids or nulls.
   * @returns The ids.
   */
  const some = (list: readonly (Id | null)[]): Id[] => list.filter((x): x is Id => x !== null);

  // Eyes: the lids close over an eyeball (white and iris) that fades out.
  const features: (Id | null)[] = [];
  for (const s of ['L', 'R'] as const) {
    const whiteMeshes = side('eyeWhite', s);
    const lidMeshes = side('eyelid', s);
    const irisMeshes = side('iris', s);
    const closedMeshes = side('eyeClosed', s);
    const open = param(`ParamEye${s}Open`);
    // A drawn closed eye takes over from the open one in the last quarter. The
    // two overlap without both being see-through: the eyeball fades in under a
    // solid closed eye, then the closed eye fades out over a solid eyeball.
    const closed = warp(`Eye Closed ${s}`, closedMeshes, 2, 4);
    if (closed) {
      features.push(closed);
      const eyeSmile = param(`ParamEye${s}Smile`);
      const closedY = centreOf(boundsOf(rest, closedMeshes))[1];
      warps.push({
        id: closed,
        keys: [
          [open, BLINK_KEYS],
          [eyeSmile, [0, 1]],
        ],
        /**
         * Moves a rest lattice point: a smile turns the drawn closed eye's
         * curve over, so a resting ‿ becomes a happy ^ (flat halfway).
         *
         * @param x - Canvas x.
         * @param y - Canvas y.
         * @param v - Parameter values.
         * @returns The moved point.
         */
        move: (x, y, v) => [x, closedY + (y - closedY) * (1 - 2 * clamp(v(eyeSmile), 0, 1))],
        /**
         * Shows the drawn closed eye as the open one fades.
         *
         * @param v - Parameter values.
         * @returns The opacity.
         */
        opacity: closedEyeOpacity(open),
      });
    }
    if (whiteMeshes.length + lidMeshes.length + irisMeshes.length === 0) continue;
    // The iris stays inside the white when it looks to the side, unless the
    // art already clips it (a PSD clipping layer, say).
    if (whiteMeshes.length > 0) {
      model = {
        ...model,
        meshes: model.meshes.map((m) =>
          irisMeshes.includes(m.id) && m.masks.length === 0
            ? { ...m, masks: [...whiteMeshes], invertMask: false }
            : m,
        ),
      };
    }
    const eyeBox = boundsOf(rest, [...whiteMeshes, ...lidMeshes, ...irisMeshes]);
    // Highlights are reflections: they follow the gaze only part of the way.
    const highlightMeshes = irisMeshes.filter((id) => isHighlight(model, id));
    const pupilMeshes = irisMeshes.filter((id) => !highlightMeshes.includes(id));
    const highlight = pupilMeshes.length > 0 ? warp(`Highlight ${s}`, highlightMeshes, 1, 1) : null;
    const iris = warp(`Iris ${s}`, highlight ? [...pupilMeshes, highlight] : irisMeshes, 2, 2);
    const ball = lidMeshes.length ? warp(`Eyeball ${s}`, some([...whiteMeshes, iris]), 1, 1) : null;
    // Lids alone (a whole eye painted on one layer) still close.
    const eye = warp(
      `Eye ${s}`,
      some(ball ? [...lidMeshes, ball] : [...lidMeshes, ...whiteMeshes, iris]),
      4,
      6,
    );
    features.push(eye);
    // With a drawn closed eye the whole open eye fades instead (below).
    if (ball && !closed) {
      warps.push({
        id: ball,
        keys: [[open, BLINK_KEYS]],
        /**
         * Leaves a rest lattice point where it is.
         *
         * @param x - Canvas x.
         * @param y - Canvas y.
         * @returns The same point.
         */
        move: (x, y) => [x, y],
        opacity: eyeballOpacity(open),
      });
    }
    if (iris) {
      const ballX = param('ParamEyeBallX');
      const ballY = param('ParamEyeBallY');
      const w = eyeBox.maxX - eyeBox.minX;
      const h = eyeBox.maxY - eyeBox.minY;
      const ey = centreOf(eyeBox)[1];
      const [ix, iy] = centreOf(boundsOf(rest, irisMeshes));
      const ballForm = param('ParamEyeBallForm');
      warps.push({
        id: iris,
        keys: [
          [ballX, [-1, 0, 1]],
          [ballY, [-1, 0, 1]],
          [open, [1, 2]],
          [ballForm, [-1, 0, 1]],
        ],
        /**
         * Moves a rest lattice point. When the eye opens wide, the iris
         * undoes the eye's stretch and shrinks a little; ParamEyeBallForm
         * grows or shrinks it about its centre.
         *
         * @param x - Canvas x.
         * @param y - Canvas y.
         * @param v - Parameter values.
         * @returns The moved point.
         */
        move: (x, y, v) => {
          const o = v(open);
          const f =
            (1 - Math.max(o - 1, 0) * IRIS_WIDE_SHRINK) * (1 + v(ballForm) * IRIS_FORM_SCALE);
          // The point that the eye's stretch carries to (x, y).
          const sy = ey + (y - ey) / eyeWideScale(y < ey, o);
          const cy = ey + (iy - ey) / eyeWideScale(iy < ey, o);
          // Looking to the side, the iris turns away on the eyeball and narrows.
          const squash = 1 - Math.abs(v(ballX)) * IRIS_SIDE_SQUASH;
          return [
            ix + (x - ix) * f * squash + v(ballX) * 0.25 * w,
            cy + (sy - cy) * f - v(ballY) * 0.2 * h,
          ];
        },
      });
    }
    if (highlight) {
      const ballX = param('ParamEyeBallX');
      const ballY = param('ParamEyeBallY');
      const w = eyeBox.maxX - eyeBox.minX;
      const h = eyeBox.maxY - eyeBox.minY;
      warps.push({
        id: highlight,
        keys: [
          [ballX, [-1, 0, 1]],
          [ballY, [-1, 0, 1]],
        ],
        /**
         * Moves a rest lattice point back against the iris's gaze.
         *
         * @param x - Canvas x.
         * @param y - Canvas y.
         * @param v - Parameter values.
         * @returns The moved point.
         */
        move: (x, y, v) => [
          x - v(ballX) * 0.25 * w * (1 - HIGHLIGHT_GAZE),
          y + v(ballY) * 0.2 * h * (1 - HIGHLIGHT_GAZE),
        ],
      });
    }
    if (eye) {
      const smile = param(`ParamEye${s}Smile`);
      // With an iris that looks up and down, the upper lid follows it.
      const gazeY = iris ? param('ParamEyeBallY') : null;
      const rig: WarpRig = {
        id: eye,
        keys: [
          [open, closed ? [...BLINK_KEYS, 2] : [0, 1, 2]],
          [smile, [0, 1]],
          ...(gazeY ? [[gazeY, [-1, 0, 1]] as const] : []),
        ],
        move: eyeMove(eyeBox, open, smile, gazeY),
      };
      if (closed) {
        /**
         * Fades the open eye out as the drawn closed eye takes over.
         *
         * @param v - Parameter values.
         * @returns The opacity.
         */
        rig.opacity = eyeballOpacity(open);
      }
      warps.push(rig);
    }
  }

  // Brows.
  for (const s of ['L', 'R'] as const) {
    const meshes = side('brow', s);
    const brow = warp(`Brow ${s}`, meshes, 2, 4);
    if (!brow) continue;
    features.push(brow);
    const box = boundsOf(rest, meshes);
    const [bx] = centreOf(box);
    const halfWidth = Math.max((box.maxX - box.minX) / 2, 1e-6);
    // The inner end is the one nearer the middle of the face.
    const inward = bx < faceX ? 1 : -1;
    const y = param(`ParamBrow${s}Y`);
    const angle = param(`ParamBrow${s}Angle`);
    const knit = param(`ParamBrow${s}X`);
    const form = param(`ParamBrow${s}Form`);
    const faceWidth = face.maxX - face.minX;
    // The brow dips a little as its eye closes, when there is an eye to close.
    const eyeRoles = ['eyeWhite', 'eyelid', 'iris', 'eyeClosed'] as const;
    const open = eyeRoles.some((r) => side(r, s).length > 0) ? param(`ParamEye${s}Open`) : null;
    warps.push({
      id: brow,
      keys: [
        [y, [-1, 0, 1]],
        [angle, [-1, 0, 1]],
        [knit, [-1, 0, 1]],
        [form, [-1, 0, 1]],
        ...(open ? [[open, [0, 1]] as const] : []),
      ],
      /**
       * Moves a rest lattice point: up and down, the inner end up or down,
       * towards the middle (a knit), and the middle arched or flattened.
       *
       * @param px - Canvas x.
       * @param py - Canvas y.
       * @param v - Parameter values.
       * @returns The moved point.
       */
      move: (px, py, v) => {
        const t = clamp(((px - bx) / halfWidth) * inward, -1.5, 1.5);
        const dip = open ? (1 - clamp(v(open), 0, 1)) * BROW_BLINK_DIP * faceHeight : 0;
        const u = clamp((px - bx) / halfWidth, -1, 1);
        const arch = v(form) * BROW_ARCH * faceHeight * (1 - u * u);
        return [
          px + v(knit) * BROW_KNIT * faceWidth * inward,
          py - v(y) * 0.06 * faceHeight - v(angle) * 0.25 * halfWidth * t + dip - arch,
        ];
      },
    });
  }

  // Mouth: lips, and the inside shown as it opens.
  const mouthMeshes = ids('mouth');
  const innerMeshes = ids('mouthInner');
  const openMeshes = ids('mouthOpen');
  if (mouthMeshes.length + innerMeshes.length + openMeshes.length > 0) {
    const box = boundsOf(rest, [...mouthMeshes, ...innerMeshes, ...openMeshes]);
    const inner = boundsOf(rest, innerMeshes.length ? innerMeshes : mouthMeshes);
    const openY = param('ParamMouthOpenY');
    const form = param('ParamMouthForm');
    // Upper teeth hang from the upper lip; the tongue and lower teeth ride on
    // the bottom of the opening; the rest (the cavity) grows down.
    const kinds = new Map(innerMeshes.map((id) => [id, mouthInsideKind(model, id)]));
    const cavityMeshes = innerMeshes.filter((id) => kinds.get(id) === 'cavity');
    const teethMeshes = innerMeshes.filter((id) => kinds.get(id) === 'upper');
    const tongueMeshes = innerMeshes.filter((id) => kinds.get(id) === 'lower');
    if (cavityMeshes.length > 0) {
      // Teeth and tongue show only inside the opening.
      model = {
        ...model,
        meshes: model.meshes.map((m) =>
          kinds.get(m.id) !== undefined && kinds.get(m.id) !== 'cavity' && m.masks.length === 0
            ? { ...m, masks: [...cavityMeshes], invertMask: false }
            : m,
        ),
      };
    }
    const lipBox = mouthMeshes.length ? boundsOf(rest, mouthMeshes) : box;
    // A mouth painted open (an open outline around its inside) is the open end
    // of ParamMouthOpenY: closed, it folds up onto its upper lip and the inside
    // fades. Its lattice is finer, to fold close under the lip.
    const paintedOpen =
      openMeshes.length === 0 && isPaintedOpenMouth(lipBox, inner, innerMeshes.length > 0);
    const lips = paintedOpen
      ? warp('Mouth', mouthMeshes, PAINTED_MOUTH_ROWS, 6, 0)
      : warp('Mouth', mouthMeshes, 4, 6);
    const inside = warp('Mouth Inside', cavityMeshes, 2, 4);
    const teeth = warp('Teeth', teethMeshes, 2, 4);
    const tongue = warp('Tongue', tongueMeshes, 2, 4);
    const drawnOpen = warp('Mouth Open', openMeshes, 3, 4);
    features.push(lips, inside, teeth, tongue, drawnOpen);
    const [mx, my] = centreOf(lipBox);
    const halfWidth = Math.max((box.maxX - box.minX) / 2, 1e-6);
    const height = Math.max(lipBox.maxY - lipBox.minY, 0.02 * faceHeight);
    const opening = Math.max(inner.maxY - inner.minY, 0.04 * faceHeight);
    /**
     * The smile or frown: corners up or down.
     *
     * @param x - Canvas x.
     * @param f - Mouth form, -1 to 1.
     * @returns Vertical offset.
     */
    const smile = (x: number, f: number) => {
      const u = clamp((x - mx) / halfWidth, -1.2, 1.2);
      return -f * Math.min(0.25 * halfWidth, 0.05 * faceHeight) * (u * u - 0.3);
    };
    /**
     * A smile stretches the mouth sideways a little.
     *
     * @param f - Mouth form, -1 to 1.
     * @returns The horizontal scale about the mouth's centre.
     */
    const widen = (f: number) => 1 + Math.max(f, 0) * SMILE_WIDEN;
    const lineY = lipBox.minY + PAINTED_MOUTH_LINE * (lipBox.maxY - lipBox.minY);
    /**
     * Moves a point of a mouth painted open: as painted at 1; at 0 all below
     * the upper lip is folded up under it, leaving the lip as the closed line.
     *
     * @param x - Canvas x.
     * @param y - Canvas y.
     * @param v - Parameter values.
     * @returns The moved point.
     */
    const openFromLine = (x: number, y: number, v: (id: Id) => number): [number, number] => {
      const o = clamp(v(openY), 0, 1);
      const fold = y > lineY ? PAINTED_MOUTH_CLOSED + (1 - PAINTED_MOUTH_CLOSED) * o : 1;
      return [
        mx + (x - mx) * (0.9 + 0.1 * o) * widen(v(form)),
        lineY + (y - lineY) * fold + smile(x, v(form)),
      ];
    };
    if (lips) {
      const rig: WarpRig = {
        id: lips,
        keys: [
          [openY, drawnOpen ? [0, 0.3, 1] : [0, 1]],
          [form, [-1, 0, 1]],
        ],
        /**
         * Moves a rest lattice point. With an inside layer the lips keep their
         * shape and the inside opens below them; without one the lower lip
         * is pulled down.
         *
         * @param x - Canvas x.
         * @param y - Canvas y.
         * @param v - Parameter values.
         * @returns The moved point.
         */
        move: (x, y, v) => {
          if (paintedOpen) return openFromLine(x, y, v);
          const o = v(openY);
          const nx = mx + (x - mx) * (1 - 0.1 * o) * widen(v(form));
          if (innerMeshes.length || drawnOpen)
            return [nx, y - o * opening * 0.1 + smile(x, v(form))];
          const t = clamp((y - my) / (height / 2), -1, 1);
          const dy = t > 0 ? t * o * opening : t * o * opening * 0.15;
          return [nx, y + dy + smile(x, v(form))];
        },
      };
      if (drawnOpen) {
        /**
         * Fades the closed mouth out as the drawn open mouth takes over.
         *
         * @param v - Parameter values.
         * @returns The opacity.
         */
        rig.opacity = (v) => 1 - clamp(v(openY) / 0.3, 0, 1);
      }
      warps.push(rig);
    }
    if (drawnOpen) {
      const art = boundsOf(rest, openMeshes);
      const artY = (art.minY + art.maxY) / 2;
      warps.push({
        id: drawnOpen,
        keys: [
          [openY, [0, 0.3, 1]],
          [form, [-1, 0, 1]],
        ],
        /**
         * Moves a rest lattice point: the drawn open mouth grows from the lip
         * line to its full size.
         *
         * @param x - Canvas x.
         * @param y - Canvas y.
         * @param v - Parameter values.
         * @returns The moved point.
         */
        move: (x, y, v) => {
          const o = v(openY);
          return [
            mx + (x - mx) * (0.8 + 0.2 * o) * widen(v(form)),
            my + (artY - my) * o + (y - artY) * (0.3 + 0.7 * o) + smile(x, v(form)),
          ];
        },
        /**
         * Fades the drawn open mouth in.
         *
         * @param v - Parameter values.
         * @returns The opacity.
         */
        opacity: (v) => clamp(v(openY) / 0.3, 0, 1),
      });
    }
    /**
     * Adds an inside-the-mouth warp.
     *
     * @param id - The warp, or null to skip.
     * @param vertical - Where a point goes at openness `o`: the cavity grows
     *   down from the lips, teeth hang from the top, the tongue rides on the
     *   bottom.
     */
    const insideWarp = (id: Id | null, vertical: (y: number, o: number, top: number) => number) => {
      if (!id) return;
      warps.push({
        id,
        keys: [
          // A key at a quarter, where the fade-in ends (opacity is linear between keys).
          [openY, [0, 0.25, 1]],
          [form, [-1, 0, 1]],
        ],
        /**
         * Moves a rest lattice point.
         *
         * @param x - Canvas x.
         * @param y - Canvas y.
         * @param v - Parameter values.
         * @returns The moved point.
         */
        move: (x, y, v) => {
          // Inside a mouth painted open, it keeps to the outline.
          if (paintedOpen) return openFromLine(x, y, v);
          const o = v(openY);
          const top = my - o * opening * 0.1;
          return [
            mx + (x - mx) * (0.6 + 0.4 * o) * widen(v(form)),
            vertical(y, o, top) + smile(x, v(form)),
          ];
        },
        /**
         * Fades the inside in as the mouth opens.
         *
         * @param v - Parameter values.
         * @returns The opacity.
         */
        opacity: (v) => clamp(v(openY) * 4, 0, 1),
      });
    };
    const innerHeight = inner.maxY - inner.minY;
    /**
     * Grows a point down from the lips with the opening.
     *
     * @param y - Rest y.
     * @param o - Openness.
     * @param top - The opening's top.
     * @returns The new y.
     */
    const grow = (y: number, o: number, top: number) => top + (y - inner.minY) * o;
    insideWarp(inside, grow);
    // Without a cavity to clip them, teeth and tongue grow like it instead.
    const clipped = cavityMeshes.length > 0;
    insideWarp(teeth, clipped ? (y, _o, top) => top + (y - inner.minY) : grow);
    insideWarp(tongue, clipped ? (y, o, top) => y + top + innerHeight * o - inner.maxY : grow);
  }

  // Blush: hidden until ParamCheek brings it in.
  // Shadows and blush painted on the skin stay on it: the bangs' shadow turns
  // with the bangs, and the blush with the head, further than the face
  // outline does, so without a mask they would slide off its edge in a turn.
  // Art that already clips them (a PSD clipping layer) is left alone.
  const skin = ids('face');
  const onSkin = [...ids('hairShadow'), ...ids('blush')];
  if (skin.length > 0 && onSkin.length > 0) {
    model = {
      ...model,
      meshes: model.meshes.map((m) =>
        onSkin.includes(m.id) && m.masks.length === 0
          ? { ...m, masks: [...skin], invertMask: false }
          : m,
      ),
    };
  }
  const blush = warp('Blush', ids('blush'), 1, 1);
  if (blush) {
    const cheek = param('ParamCheek');
    // A smile pushes the cheeks, and the blush on them, up a little.
    const hasMouth = ids('mouth').length + ids('mouthOpen').length > 0;
    const form = hasMouth ? param('ParamMouthForm') : null;
    warps.push({
      id: blush,
      keys: [[cheek, [0, 1]], ...(form ? [[form, [-1, 0, 1]] as const] : [])],
      /**
       * Moves a rest lattice point up with a smile.
       *
       * @param x - Canvas x.
       * @param y - Canvas y.
       * @param v - Parameter values.
       * @returns The moved point.
       */
      move: (x, y, v) => [x, y - (form ? v(form) : 0) * BLUSH_SMILE_LIFT * faceHeight],
      /**
       * Fades the blush in.
       *
       * @param v - Parameter values.
       * @returns The opacity.
       */
      opacity: (v) => clamp(v(cheek), 0, 1),
    });
  }

  // Effects: hidden until their parameter brings them in.
  /**
   * Adds an effect warp that fades in, and grows or slides into place.
   *
   * @param role - The effect role.
   * @param name - Warp name.
   * @param parameter - The parameter that shows it.
   * @param shape - How it moves in: `run` grows down from its top (tears),
   *   `slide` drops in from a little above (sweat), `pop` grows from its centre.
   * @returns The warp's id, or null when there are no meshes.
   */
  const effect = (role: RigRole, name: string, parameter: Id, shape: 'run' | 'slide' | 'pop') => {
    const meshes = ids(role);
    const id = warp(name, meshes, 2, 2);
    if (!id) return null;
    const p = param(parameter);
    const box = boundsOf(rest, meshes);
    const [cx, cy] = centreOf(box);
    const height = box.maxY - box.minY;
    warps.push({
      id,
      keys: [[p, [0, 1]]],
      /**
       * Moves a rest lattice point: at 0 the effect is drawn small or out of
       * place, at 1 it is as drawn.
       *
       * @param x - Canvas x.
       * @param y - Canvas y.
       * @param v - Parameter values.
       * @returns The moved point.
       */
      move: (x, y, v) => {
        const k = clamp(v(p), 0, 1);
        if (shape === 'run') return [x, box.minY + (y - box.minY) * (0.3 + 0.7 * k)];
        if (shape === 'slide') return [x, y - (1 - k) * 0.4 * height];
        const s = 0.6 + 0.4 * k;
        return [cx + (x - cx) * s, cy + (y - cy) * s];
      },
      /**
       * Fades the effect in.
       *
       * @param v - Parameter values.
       * @returns The opacity.
       */
      opacity: (v) => clamp(v(p), 0, 1),
    });
    return id;
  };
  const effects = [
    effect('tears', 'Tears', 'ParamTear', 'run'),
    effect('sweat', 'Sweat', 'ParamSweat', 'slide'),
    effect('angerMark', 'Anger Mark', 'ParamAnger', 'pop'),
  ];

  // Head layers, each turning at its own depth.
  const angleX = param('ParamAngleX');
  const angleY = param('ParamAngleY');
  /**
   * Adds a head layer warp that turns with the head.
   *
   * @param name - Deformer name.
   * @param children - Its children.
   * @param depth - From {@link LAYER_DEPTH}.
   * @returns The id, or null when empty.
   */
  const headLayer = (name: string, children: readonly Id[], depth: number) => {
    const id = warp(name, children, 5, 5);
    if (id) {
      warps.push({
        id,
        keys: [
          [angleX, [-30, 0, 30]],
          [angleY, [-30, 0, 30]],
        ],
        /**
         * Moves a rest lattice point.
         *
         * @param x - Canvas x.
         * @param y - Canvas y.
         * @param v - Parameter values.
         * @returns The moved point.
         */
        move: (x, y, v) => turnPoint(x, y, face, v(angleX) / 30, v(angleY) / 30, depth),
      });
    }
    return id;
  };
  /**
   * Adds a sway warp for physics: the top stays and the bottom swings, or
   * for things that stand up, the bottom stays and the top swings.
   *
   * @param meshes - Meshes inside it.
   * @param name - Name for the warp, before "Sway".
   * @param parameter - Swing parameter.
   * @param swing - Swing at the free end, as a fraction of `width`.
   * @param across - Width the swing is measured against; defaults to the meshes' own.
   * @param upright - Whether it stands up from its base instead of hanging.
   * @param children - What goes inside, when not the meshes themselves (a warp around them).
   * @returns The warp's id, or null when there are no meshes.
   */
  const swayWarp = (
    meshes: readonly Id[],
    name: string,
    parameter: Id,
    swing: number,
    across?: number,
    upright = false,
    children: readonly Id[] = meshes,
  ) => {
    if (meshes.length === 0) return null;
    const box = boundsOf(rest, meshes);
    const width = across ?? box.maxX - box.minX;
    const height = Math.max(box.maxY - box.minY, 1e-6);
    // No margin: the fixed edge lies on a lattice row and stays exactly still.
    const sway = warp(`${name} Sway`, children, 4, 4, 0);
    const p = param(parameter);
    // Longer art hangs on a longer pendulum.
    swayHeights.set(p, Math.max(swayHeights.get(p) ?? 0, height / faceHeight));
    if (sway) {
      warps.push({
        id: sway,
        keys: [[p, [-1, 0, 1]]],
        /**
         * Moves a rest lattice point.
         *
         * @param x - Canvas x.
         * @param y - Canvas y.
         * @param v - Parameter values.
         * @returns The moved point.
         */
        move: (x, y, v) => {
          const t = clamp((upright ? box.maxY - y : y - box.minY) / height, 0, 1) ** 1.5;
          // The free end swings sideways and comes a little towards the fixed end.
          const lift = Math.abs(v(p)) * 0.02 * height * t;
          return [x + v(p) * swing * width * t, upright ? y + lift : y - lift];
        },
      });
    }
    return sway;
  };
  /**
   * Adds a hair layer: a sway warp for physics inside a turning warp.
   *
   * @param role - The hair role.
   * @param name - Name for the layer.
   * @param parameter - Swing parameter.
   * @param swing - Swing at the tips, as a fraction of the hair's width.
   * @param extra - More children that turn with the layer but do not swing.
   * @returns The turning warp's id, or null.
   */
  const hairLayer = (
    role: RigRole,
    name: string,
    parameter: Id,
    swing: number,
    extra: readonly Id[] = [],
  ) => {
    // Strands in up to three groups, left to right, each on its own pendulum
    // so they sway out of step.
    const meshes = ids(role);
    const across = boundsOf(rest, meshes);
    const sways = strandGroups(rest, meshes).map((group, g) =>
      swayWarp(
        group,
        g === 0 ? name : `${name} ${g + 1}`,
        g === 0 ? parameter : `${parameter}${g + 1}`,
        swing,
        across.maxX - across.minX,
      ),
    );
    return headLayer(
      name,
      some([...sways, ...extra]),
      LAYER_DEPTH[role as keyof typeof LAYER_DEPTH],
    );
  };
  const headAccessories = swayWarp(ids('headSway'), 'Head Accessories', 'ParamHeadSway', 0.15);
  // An animal ear can also twitch (its tip flicks outwards and dips) and
  // droop or prick up with the mood, about its base, inside the sway (so
  // physics swings it however it is held).
  /**
   * Wraps an animal ear in a twitch warp.
   *
   * @param id - The ear mesh.
   * @returns The warp's id, or the mesh's when it is not an ear.
   */
  const twitchWarp = (id: Id): Id => {
    if (!isAnimalEar(model, id)) return id;
    const box = boundsOf(rest, [id]);
    const [cx] = centreOf(box);
    const s = cx < faceX ? 'L' : 'R';
    const outwards = cx < faceX ? -1 : 1;
    const height = Math.max(box.maxY - box.minY, 1e-6);
    const twitch = warp(`Ear ${s}`, [id], 4, 4, 0);
    if (!twitch) return id;
    const p = param(`ParamEar${s}`);
    const form = param('ParamEarForm');
    warps.push({
      id: twitch,
      keys: [
        [p, [0, 1]],
        [form, [-1, 0, 1]],
      ],
      /**
       * Moves a rest lattice point: higher points flick further.
       *
       * @param x - Canvas x.
       * @param y - Canvas y.
       * @param v - Parameter values.
       * @returns The moved point.
       */
      move: (x, y, v) => {
        const t = clamp((box.maxY - y) / height, 0, 1) ** 1.3;
        const k = v(p) * EAR_TWITCH * height * t;
        const f = v(form);
        const droop = Math.max(-f, 0) * EAR_DROOP * height * t;
        const prick = Math.max(f, 0) * EAR_PRICK * height * t;
        return [x + outwards * (k + droop - 0.4 * prick), y + 0.35 * k + 0.75 * droop - prick];
      },
    });
    return twitch;
  };
  // Each ear or ahoge sways from its own base, all on one pendulum.
  const uprights = ids('headUpright').map((id, i, all) =>
    swayWarp(
      [id],
      all.length > 1 ? `Ears and Ahoge ${i + 1}` : 'Ears and Ahoge',
      'ParamHeadUpright',
      0.25,
      undefined,
      true,
      [twitchWarp(id)],
    ),
  );

  // The jaw: the face outline below the mouth drops a little as it opens.
  const mouthParts = [...ids('mouth'), ...ids('mouthInner'), ...ids('mouthOpen')];
  let jaw: Id | null = null;
  if (mouthParts.length > 0) {
    const mouthY = centreOf(boundsOf(rest, mouthParts))[1];
    const below = Math.max(face.maxY - mouthY, 1e-6);
    const openY = param('ParamMouthOpenY');
    jaw = warp('Jaw', [...ids('face'), ...ids('chinShadow')], 4, 3, 0);
    if (jaw) {
      warps.push({
        id: jaw,
        keys: [[openY, [0, 1]]],
        /**
         * Moves a rest lattice point: below the mouth, down towards the chin.
         *
         * @param x - Canvas x.
         * @param y - Canvas y.
         * @param v - Parameter values.
         * @returns The moved point.
         */
        move: (x, y, v) => {
          const t = clamp((y - mouthY) / below, 0, 1);
          return [x, y + v(openY) * JAW_DROP * faceHeight * t];
        },
      });
    }
  }

  const headLayers = some([
    hairLayer('hairBack', 'Hair Back', 'ParamHairBack', 0.08),
    headLayer(
      'Face',
      some([...(jaw ? [jaw] : [...ids('face'), ...ids('chinShadow')]), ...ids('ear')]),
      LAYER_DEPTH.face,
    ),
    headLayer(
      'Head Details',
      some([...ids('head'), blush, ...effects, headAccessories, ...uprights]),
      LAYER_DEPTH.head,
    ),
    hairLayer('hairSide', 'Hair Side', 'ParamHairSide', 0.12),
    // Glasses sit on the eyes, so they turn with them.
    headLayer('Features', some([...features, ...ids('glasses')]), LAYER_DEPTH.features),
    headLayer('Nose', ids('nose'), LAYER_DEPTH.nose),
    // The bangs' shadow turns with them but does not swing.
    hairLayer('hairFront', 'Hair Front', 'ParamHairFront', 0.06, ids('hairShadow')),
  ]);

  // The head tilts about the chin.
  const chin: [number, number] = [faceX, face.maxY - faceHeight * 0.05];
  const head = createRotationDeformer(model, { children: headLayers, name: 'Head', origin: chin });
  model = head.model;
  rotations.push({
    id: head.id,
    parameter: param('ParamAngleZ'),
    keys: [-30, 0, 30],
    degreesPerUnit: HEAD_TILT_PER_UNIT,
  });

  // The body turns, leans and breathes, carrying the head.
  // Arms swing from the shoulder: the top of the arm, towards the body.
  const arms: Id[] = [];
  // Where each arm meets the body, to size the chest for breathing.
  const shoulderPoints: [number, number][] = [];
  for (const s of ['L', 'R'] as const) {
    const cutOut = painted.arms.get(s) ?? whole.arms.get(s);
    if (cutOut) {
      shoulderPoints.push(cutOut.shoulder);
      // An arm painted into the body: its sleeve was cut out above.
      const hand = createRotationDeformer(model, {
        children: cutOut.hands,
        name: `Hand ${s}`,
        origin: cutOut.wrist,
      });
      model = hand.model;
      rotations.push({
        id: hand.id,
        parameter: param(`ParamHand${s}`),
        keys: [-10, 0, 10],
        degreesPerUnit: s === 'L' ? HAND_SWING_PER_UNIT : -HAND_SWING_PER_UNIT,
      });
      const forearm = createRotationDeformer(model, {
        children: [...cutOut.fore, hand.id],
        name: `Forearm ${s}`,
        origin: cutOut.elbow,
      });
      model = forearm.model;
      rotations.push({
        id: forearm.id,
        parameter: param(`ParamForearm${s}`),
        keys: [-10, 0, RAISE_FROM, 10],
        degreesPerUnit: s === 'L' ? FOREARM_SWING_PER_UNIT : -FOREARM_SWING_PER_UNIT,
        raised: s === 'L' ? FOREARM_RAISED : -FOREARM_RAISED,
      });
      const arm = createRotationDeformer(model, {
        children: [...cutOut.upper, forearm.id],
        name: `Arm ${s}`,
        origin: cutOut.shoulder,
      });
      model = arm.model;
      arms.push(arm.id);
      rotations.push({
        id: arm.id,
        parameter: param(`ParamArm${s}A`),
        keys: [-10, 0, RAISE_FROM, 10],
        degreesPerUnit: s === 'L' ? ARM_SWING_PER_UNIT : -ARM_SWING_PER_UNIT,
        raised: s === 'L' ? ARM_RAISED : -ARM_RAISED,
      });
      continue;
    }
    const meshes = side('arm', s);
    if (meshes.length === 0) continue;
    const box = boundsOf(rest, meshes);
    const inward = s === 'L' ? 1 : -1;
    const shoulder: [number, number] = [
      (box.minX + box.maxX) / 2 + inward * 0.25 * (box.maxX - box.minX),
      box.minY + 0.05 * (box.maxY - box.minY),
    ];
    shoulderPoints.push(shoulder);
    // A hand drawn on its own bends at the wrist: the top of the hand.
    const handMeshes = meshes.filter((id) => isHand(model, id));
    // A forearm drawn on its own bends at the elbow, carrying the hand.
    const forearmMeshes = meshes.filter((id) => !handMeshes.includes(id) && isForearm(model, id));
    const armMeshes = meshes.filter(
      (id) => !handMeshes.includes(id) && !forearmMeshes.includes(id),
    );
    let hand: Id | null = null;
    if (handMeshes.length > 0 && armMeshes.length + forearmMeshes.length > 0) {
      const handBox = boundsOf(rest, handMeshes);
      const created = createRotationDeformer(model, {
        children: handMeshes,
        name: `Hand ${s}`,
        origin: [(handBox.minX + handBox.maxX) / 2, handBox.minY],
      });
      model = created.model;
      hand = created.id;
      rotations.push({
        id: hand,
        parameter: param(`ParamHand${s}`),
        keys: [-10, 0, 10],
        degreesPerUnit: s === 'L' ? HAND_SWING_PER_UNIT : -HAND_SWING_PER_UNIT,
      });
    }
    let forearm: Id | null = null;
    if (forearmMeshes.length > 0 && armMeshes.length > 0) {
      const lower = boundsOf(rest, forearmMeshes);
      // The elbow: the forearm's top, on the side nearest the shoulder.
      const created = createRotationDeformer(model, {
        children: some([...forearmMeshes, hand]),
        name: `Forearm ${s}`,
        origin: [clamp(shoulder[0], lower.minX, lower.maxX), lower.minY],
      });
      model = created.model;
      forearm = created.id;
      rotations.push({
        id: forearm,
        parameter: param(`ParamForearm${s}`),
        keys: [-10, 0, RAISE_FROM, 10],
        degreesPerUnit: s === 'L' ? FOREARM_SWING_PER_UNIT : -FOREARM_SWING_PER_UNIT,
        raised: s === 'L' ? FOREARM_RAISED : -FOREARM_RAISED,
      });
    }
    const lowerArm = forearm ?? hand;
    const upperMeshes = forearm ? armMeshes : [...armMeshes, ...forearmMeshes];
    const arm = createRotationDeformer(model, {
      children: lowerArm ? [...upperMeshes, lowerArm] : meshes,
      name: `Arm ${s}`,
      origin: shoulder,
    });
    model = arm.model;
    arms.push(arm.id);
    rotations.push({
      id: arm.id,
      parameter: param(`ParamArm${s}A`),
      keys: [-10, 0, RAISE_FROM, 10],
      // Clockwise on screen swings the left arm out to the left.
      degreesPerUnit: s === 'L' ? ARM_SWING_PER_UNIT : -ARM_SWING_PER_UNIT,
      raised: s === 'L' ? ARM_RAISED : -ARM_RAISED,
    });
  }

  // The body beside an arm painted into it bends with the arm.
  const skins: SkinRig[] = [];
  const skinned = new Set([...painted.arms.values()].flatMap((a) => [...a.skin.keys()]));
  for (const id of skinned) {
    const sides = [...painted.arms].filter(([, a]) => a.skin.has(id));
    skins.push({
      id,
      keys: sides.map(([s]) => [param(`ParamArm${s}A`), [-10, -5, 0, 5, 10]] as const),
      /**
       * Turns a vertex about each shoulder, as far as it follows that arm.
       *
       * @param index - The vertex.
       * @param x - Rest canvas x.
       * @param y - Rest canvas y.
       * @param value - Parameter values.
       * @returns The moved point.
       */
      move: (index, x, y, value) => {
        let [px, py] = [x, y];
        for (const [s, arm] of sides) {
          const w = arm.skin.get(id)![index] ?? 0;
          const perUnit = s === 'L' ? ARM_SWING_PER_UNIT : -ARM_SWING_PER_UNIT;
          const a = value(`ParamArm${s}A`) * perUnit * w * RAD;
          if (a === 0) continue;
          const [ox, oy] = arm.shoulder;
          const [lx, ly] = [px - ox, py - oy];
          [px, py] = [
            ox + lx * Math.cos(a) - ly * Math.sin(a),
            oy + lx * Math.sin(a) + ly * Math.cos(a),
          ];
        }
        return [px, py];
      },
    });
  }

  const bodyMeshes = ids('body');
  // The tail swings about the end nearest the body's centre.
  let tail: Id | null = null;
  const tailMeshes = ids('tail');
  if (tailMeshes.length > 0) {
    const box = boundsOf(rest, tailMeshes);
    const [bx, by] = centreOf(bodyMeshes.length ? boundsOf(rest, bodyMeshes) : face);
    const base: [number, number] = [clamp(bx, box.minX, box.maxX), clamp(by, box.minY, box.maxY)];
    const created = createRotationDeformer(model, {
      children: tailMeshes,
      name: 'Tail',
      origin: base,
    });
    model = created.model;
    tail = created.id;
    rotations.push({
      id: tail,
      parameter: param('ParamTail'),
      keys: [-1, 0, 1],
      degreesPerUnit: TAIL_SWING_PER_UNIT,
    });
    // An input to the tail's physics, so the player can wag it.
    param('ParamTailWag');
  }
  const bodyAccessories = swayWarp(ids('bodySway'), 'Body Accessories', 'ParamBodySway', 0.1);

  // The neck's top follows the chin as the head turns, though it mostly
  // twists rather than leans: sideways it goes only part of the way (the
  // face covers the join). It also bends with a tilt of the head, its top
  // turning about the chin with the jaw. Its base stays.
  const neckMeshes = ids('neck');
  const neck = warp('Neck', neckMeshes, 3, 3, 0);
  const angleZ = param('ParamAngleZ');
  if (neck) {
    const box = boundsOf(rest, neckMeshes);
    const height = Math.max(box.maxY - box.minY, 1e-6);
    warps.push({
      id: neck,
      keys: [
        [angleX, [-30, 0, 30]],
        [angleY, [-30, 0, 30]],
        [angleZ, [-30, 0, 30]],
      ],
      /**
       * Moves a rest lattice point by the chin's movement, fading to nothing
       * at the base of the neck.
       *
       * @param x - Canvas x.
       * @param y - Canvas y.
       * @param v - Parameter values.
       * @returns The moved point.
       */
      move: (x, y, v) => {
        const [cx, cy] = turnPoint(
          chin[0],
          chin[1],
          face,
          v(angleX) / 30,
          v(angleY) / 30,
          LAYER_DEPTH.face,
        );
        const t = clamp((box.maxY - y) / height, 0, 1);
        // Eased, so the neck bends near the top instead of shearing evenly.
        const k = t * t * (3 - 2 * t);
        // The head's tilt, about the chin, as far as this point follows it.
        const a = v(angleZ) * HEAD_TILT_PER_UNIT * RAD * k;
        const ox = x - chin[0];
        const oy = y - chin[1];
        const rx = chin[0] + ox * Math.cos(a) - oy * Math.sin(a);
        const ry = chin[1] + ox * Math.sin(a) + oy * Math.cos(a);
        return [rx + (cx - chin[0]) * NECK_TURN_FOLLOW * k, ry + (cy - chin[1]) * k];
      },
    });
  }
  if (bodyMeshes.length > 0) {
    const box = boundsOf(rest, bodyMeshes);
    const bodyWarp = warp(
      'Body',
      some([...bodyMeshes, ...arms, tail, bodyAccessories, neck, head.id]),
      5,
      5,
    );
    if (bodyWarp) {
      const bx = param('ParamBodyAngleX');
      const by = param('ParamBodyAngleY');
      const shoulders = param('ParamShoulderY');
      const bodyZParam = param('ParamBodyAngleZ');
      const pivot: [number, number] = [(box.minX + box.maxX) / 2, box.maxY];
      const moveBody = bodyMove(box, face, bx, by, shoulders);
      // Without legs the figure is cut off at the bottom of the body, which
      // stays put: the tilt bends the torso above it instead of rocking the
      // whole body off the frame's edge.
      const planted = ids('legs').length === 0;
      const torsoHeight = Math.max(box.maxY - Math.min(box.minY, face.maxY), 1e-6);
      warps.push({
        id: bodyWarp,
        keys: [
          [bx, [-10, 0, 10]],
          [by, [-10, 0, 10]],
          [shoulders, [-10, 0, 10]],
          ...(planted ? [[bodyZParam, [-10, 0, 10]] as const] : []),
        ],
        move: planted
          ? (x, y, v) => {
              const [mx, my] = moveBody(x, y, v);
              const f = clamp((box.maxY - y) / (PLANTED_SPAN * torsoHeight), 0, 1);
              // Undo the Body Z rotation fully at the bottom, fading out upwards.
              const a = -v(bodyZParam) * BODY_TILT_PER_UNIT * RAD * (1 - f * f * (3 - 2 * f));
              const [dx, dy] = [mx - pivot[0], my - pivot[1]];
              return [
                pivot[0] + dx * Math.cos(a) - dy * Math.sin(a),
                pivot[1] + dx * Math.sin(a) + dy * Math.cos(a),
              ];
            }
          : moveBody,
      });
      const bodyZ = createRotationDeformer(model, {
        children: [bodyWarp],
        name: 'Body Z',
        origin: pivot,
      });
      model = bodyZ.model;
      rotations.push({
        id: bodyZ.id,
        parameter: bodyZParam,
        keys: [-10, 0, 10],
        degreesPerUnit: BODY_TILT_PER_UNIT,
      });
      // The legs stand still, but their tops follow the hips as the body
      // tilts, so no gap opens at the seam; the feet stay exactly put.
      const legMeshes = ids('legs');
      const legs = warp('Legs', legMeshes, 4, 3, 0);
      if (legs) {
        const legBox = boundsOf(rest, legMeshes);
        const reach = Math.max(0.4 * (legBox.maxY - legBox.minY), 1e-6);
        warps.push({
          id: legs,
          keys: [[bodyZParam, [-10, 0, 10]]],
          /**
           * Moves a rest lattice point with the hips' tilt, fading out down
           * the legs.
           *
           * @param x - Canvas x.
           * @param y - Canvas y.
           * @param v - Parameter values.
           * @returns The moved point.
           */
          move: (x, y, v) => {
            const t = clamp(1 - (y - legBox.minY) / reach, 0, 1);
            const a = (v(bodyZParam) * BODY_TILT_PER_UNIT * Math.PI) / 180;
            const [dx, dy] = [x - pivot[0], y - pivot[1]];
            const rx = pivot[0] + dx * Math.cos(a) - dy * Math.sin(a);
            const ry = pivot[1] + dx * Math.sin(a) + dy * Math.cos(a);
            return [x + (rx - x) * t, y + (ry - y) * t];
          },
        });
      }
    }
  } else {
    warnings.push('No body meshes: the body parameters were not rigged.');
  }

  // Breathing swells the chest of the body's own meshes, vertex by vertex:
  // the head, shoulders, arms and hips stay put.
  if (bodyMeshes.length > 0) {
    const breath = param('ParamBreath');
    const neckMeshes = ids('neck');
    const shoulderY = neckMeshes.length
      ? boundsOf(rest, neckMeshes).maxY
      : face.maxY + 0.25 * faceHeight;
    const halfWidth = shoulderPoints.length
      ? (0.85 * shoulderPoints.reduce((sum, [x]) => sum + Math.abs(x - faceX), 0)) /
        shoulderPoints.length
      : 0.9 * (face.maxX - face.minX);
    const swell = breathMove(faceX, shoulderY, halfWidth, faceHeight);
    for (const id of bodyMeshes) {
      const at = skins.findIndex((k) => k.id === id);
      const before = at >= 0 ? skins[at] : undefined;
      const skin: SkinRig = {
        id,
        keys: [...(before?.keys ?? []), [breath, [0, 1]]],
        /**
         * Swells the chest, then bends with the arms as before.
         *
         * @param index - The vertex.
         * @param x - Rest canvas x.
         * @param y - Rest canvas y.
         * @param value - Parameter values.
         * @returns The moved point.
         */
        move: (index, x, y, value) => {
          const [sx, sy] = swell(x, y, value(breath));
          return before ? before.move(index, sx, sy, value) : [sx, sy];
        },
      };
      if (before) skins[at] = skin;
      else skins.push(skin);
    }
  }

  model = addParameters(model, used, rigged);
  model = applyKeys(model, warps, rotations, skins);
  model = addParameterSets(model, used);
  if (options.physics ?? true) model = addPhysics(model, used, swayHeights);
  if (options.expressions ?? true) model = addExpressions(model, used);
  model = dropUnusedParameters(model, oldRig, used);

  if (ids('eyeWhite').length + ids('eyelid').length + ids('eyeClosed').length === 0)
    warnings.push('No eye meshes: the model will not blink.');
  if (mouthMeshes.length + openMeshes.length === 0)
    warnings.push('No mouth meshes: lip-sync will not move anything.');
  if (ids('iris').length === 0 && ids('eyeWhite').length > 0)
    warnings.push('No iris meshes: the eyes will not follow the gaze.');
  warnings.push(...sideWarnings(rest, byRole, faceX));
  return { model, warnings };
}

/**
 * Whether a physics setting is one the auto-rig made: one output, and the id
 * it gives such settings.
 *
 * @param setting - The setting.
 * @returns True for an auto-rig pendulum.
 */
export function isAutoPhysics(setting: PhysicsSetting): boolean {
  const output = setting.outputs[0]?.parameter;
  return (
    setting.outputs.length === 1 &&
    output !== undefined &&
    setting.id === `Physics${output.replace(/^Param/, '')}`
  );
}

/**
 * Parameters an earlier rig of these meshes used: the keys of the meshes
 * and of every deformer, and the outputs of auto-rig pendulums.
 *
 * @param model - The model before rigging.
 * @param rigged - Meshes being rigged.
 * @returns The parameter ids.
 */
export function oldRigParameters(model: Model, rigged: ReadonlySet<Id>): Set<Id> {
  const ids = new Set<Id>();
  for (const m of model.meshes)
    if (rigged.has(m.id)) for (const p of m.keyforms.parameters) ids.add(p);
  for (const d of model.deformers) for (const p of d.keyforms.parameters) ids.add(p);
  for (const s of model.physics?.settings ?? [])
    if (isAutoPhysics(s)) for (const o of s.outputs) ids.add(o.parameter);
  return ids;
}

/**
 * Every parameter something in the model refers to: keys, physics,
 * expressions, motions and parameter sets.
 *
 * @param model - The model.
 * @returns The parameter ids.
 */
export function referencedParameters(model: Model): Set<Id> {
  const ids = new Set<Id>();
  for (const o of [...model.meshes, ...model.deformers, ...model.parts])
    for (const p of o.keyforms.parameters) ids.add(p);
  for (const s of model.physics?.settings ?? []) {
    for (const i of s.inputs) ids.add(i.parameter);
    for (const o of s.outputs) ids.add(o.parameter);
  }
  for (const e of model.expressions ?? []) for (const p of e.parameters) ids.add(p.id);
  for (const m of model.motions ?? [])
    for (const c of m.curves) if (c.target === 'parameter') ids.add(c.id);
  for (const set of model.parameterSets ?? []) for (const id of set.ids) ids.add(id);
  return ids;
}

/**
 * Removes parameters an earlier rig used that nothing refers to any more,
 * such as ids an older auto-rig made. Parameters the new rig uses, and any
 * the earlier rig did not use, are kept.
 *
 * @param model - The rigged model.
 * @param oldRig - Parameters the earlier rig used.
 * @param used - Parameters the new rig uses.
 * @returns The model.
 */
export function dropUnusedParameters(
  model: Model,
  oldRig: ReadonlySet<Id>,
  used: ReadonlySet<Id>,
): Model {
  const referenced = referencedParameters(model);
  const parameters = model.parameters.filter(
    (p) => used.has(p.id) || referenced.has(p.id) || !oldRig.has(p.id),
  );
  return parameters.length === model.parameters.length ? model : { ...model, parameters };
}

/** Paired roles, rigged separately on each side, with their plural for messages. */
const PAIRED_ROLES: readonly (readonly [RigRole, string])[] = [
  ['eyeWhite', 'eye whites'],
  ['iris', 'irises'],
  ['eyelid', 'eyelids'],
  ['eyeClosed', 'closed eyes'],
  ['brow', 'brows'],
];

/**
 * Warnings about paired features that will not move one side at a time: a
 * layer drawn across both sides, or a feature found on one side only.
 *
 * @param rest - Rest positions by mesh id.
 * @param byRole - Meshes by role.
 * @param faceX - The face's centre line.
 * @returns The warnings.
 */
export function sideWarnings(
  rest: ReadonlyMap<Id, Float32Array>,
  byRole: ReadonlyMap<RigRole, readonly Id[]>,
  faceX: number,
): string[] {
  const warnings: string[] = [];
  for (const [role, plural] of PAIRED_ROLES) {
    const meshes = byRole.get(role) ?? [];
    if (meshes.length === 0) continue;
    const boxes = meshes.map((id) => boundsOf(rest, [id]));
    const spanning = meshes.filter((_, i) => {
      const b = boxes[i] as Bounds;
      // Well across the centre line, not just touching it.
      const reach = 0.25 * (b.maxX - b.minX);
      return b.minX < faceX - reach && b.maxX > faceX + reach;
    });
    if (spanning.length > 0) {
      warnings.push(
        `${spanning.join(', ')} spans both ${plural}: draw each side on its own layer so they move separately.`,
      );
      continue;
    }
    const left = boxes.some((b) => (b.minX + b.maxX) / 2 < faceX);
    const right = boxes.some((b) => (b.minX + b.maxX) / 2 >= faceX);
    if (left !== right)
      warnings.push(
        `Only found ${plural} on the ${left ? 'left' : 'right'}: check the roles if the other side is drawn.`,
      );
  }
  return warnings;
}

/**
 * Splits hair strands into up to `max` groups from left to right, by the
 * centre of each mesh, as evenly as possible.
 *
 * @param rest - Rest positions by mesh id.
 * @param meshes - The strands.
 * @param max - Most groups.
 * @returns The groups; empty when there are no strands.
 */
export function strandGroups(
  rest: ReadonlyMap<Id, Float32Array>,
  meshes: readonly Id[],
  max = 3,
): Id[][] {
  const sorted = [...meshes].sort(
    (a, b) => centreOf(boundsOf(rest, [a]))[0] - centreOf(boundsOf(rest, [b]))[0],
  );
  const count = Math.min(max, sorted.length);
  const groups: Id[][] = [];
  for (let g = 0; g < count; g++)
    groups.push(
      sorted.slice(
        Math.round((g * sorted.length) / count),
        Math.round(((g + 1) * sorted.length) / count),
      ),
    );
  return groups;
}

/**
 * The names of a mesh and of the groups it is in, nearest first.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @returns The names, lower-cased.
 */
export function namesOf(model: Model, id: Id): string[] {
  const mesh = model.meshes.find((m) => m.id === id);
  if (!mesh) return [];
  const parts = new Map(model.parts.map((p) => [p.id, p]));
  const names = [mesh.name, mesh.id];
  for (let part = mesh.part; part; part = parts.get(part)?.parent ?? null) {
    const p = parts.get(part);
    if (!p) break;
    names.push(p.name, p.id);
  }
  return names.map((n) => n.toLowerCase());
}

/**
 * Whether an iris-role mesh is a highlight (a reflection) rather than the
 * iris or pupil itself.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @returns True for a highlight.
 */
export function isHighlight(model: Model, id: Id): boolean {
  for (const name of namesOf(model, id)) {
    if (/highlight|hilight|shine|sparkle|glint|ハイライト/.test(name)) return true;
    if (/iris|pupil|eyeball|瞳/.test(name)) return false;
  }
  return false;
}

/**
 * Rows of a mouth painted open's lattice (which spans the lips exactly): the
 * fold under the upper lip, {@link PAINTED_MOUTH_LINE}, falls on a row.
 */
const PAINTED_MOUTH_ROWS = 6;
/** The bottom of the upper lip of a mouth painted open, as a fraction of its height. */
const PAINTED_MOUTH_LINE = 1 / PAINTED_MOUTH_ROWS;
/** How much of what is below the upper lip a closed mouth painted open keeps. */
const PAINTED_MOUTH_CLOSED = 0.05;

/**
 * Whether the lips are an open mouth's outline: tall for their width (a lip
 * line or closed mouth is flat), with the inside layer drawn within them
 * (the inside of a closed mouth is drawn bigger, to show as it opens).
 *
 * @param lips - Bounds of the lips.
 * @param inner - Bounds of the inside.
 * @param hasInside - Whether there is an inside layer.
 * @returns True for a mouth painted open.
 */
export function isPaintedOpenMouth(lips: Bounds, inner: Bounds, hasInside: boolean): boolean {
  if (!hasInside) return false;
  const w = lips.maxX - lips.minX;
  const h = lips.maxY - lips.minY;
  const slack = 0.15 * h;
  return (
    h >= 0.3 * w &&
    inner.minX >= lips.minX - slack &&
    inner.maxX <= lips.maxX + slack &&
    inner.minY >= lips.minY - slack &&
    inner.maxY <= lips.maxY + slack
  );
}

/**
 * What a mouth-inside mesh is, from its name and its groups' names.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @returns `upper` for upper teeth, `lower` for the tongue or lower teeth,
 *   `cavity` for anything else.
 */
export function mouthInsideKind(model: Model, id: Id): 'upper' | 'lower' | 'cavity' {
  for (const name of namesOf(model, id)) {
    if (/tongue|(lower|bottom).?(teeth|tooth)|(teeth|tooth).?(lower|bottom)|舌|下の?歯/.test(name))
      return 'lower';
    if (/teeth|tooth|fang|歯|牙/.test(name)) return 'upper';
  }
  return 'cavity';
}

/**
 * Whether an arm mesh is the hand: its own name, or failing that its
 * nearest group's, says hand rather than arm.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @returns True for a hand.
 */
export function isHand(model: Model, id: Id): boolean {
  for (const name of namesOf(model, id)) {
    // An upper arm or forearm with its hand still on (or cut from such a
    // layer, like "Sleeve & Hand Forearm") is not the hand.
    if (FOREARM_NAME.test(name) || UPPER_ARM_NAME.test(name)) return false;
    if (HAND_NAME.test(name)) return true;
    if (/arm|sleeve|腕|袖/.test(name)) return false;
  }
  return false;
}

/**
 * Whether an arm mesh is the forearm: its own name, or failing that its
 * nearest group's, says forearm, lower arm or elbow.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @returns True for a forearm.
 */
export function isForearm(model: Model, id: Id): boolean {
  for (const name of namesOf(model, id)) {
    if (FOREARM_NAME.test(name)) return true;
    if (UPPER_ARM_NAME.test(name)) return false;
  }
  return false;
}

/** Names of animal ears, as opposed to an ahoge or antenna. */
export const ANIMAL_EAR_NAME = /ears?(?![a-z])|mimi|耳/;
/**
 * How much of the chin's sideways movement the top of the neck follows in a
 * head turn: a neck twists more than it leans.
 */
export const NECK_TURN_FOLLOW = 0.5;
/** How far a twitching ear's tip flicks outwards at 1, as a fraction of the ear's height. */
export const EAR_TWITCH = 0.3;
/** How far an ear's tip falls outwards and down at ParamEarForm -1 (drooping), as a fraction of its height. */
export const EAR_DROOP = 0.45;
/** How far an ear's tip rises at ParamEarForm 1 (pricked up), as a fraction of its height. */
export const EAR_PRICK = 0.12;

/**
 * Whether a standing-up mesh is an animal ear, which can twitch.
 *
 * @param model - The model.
 * @param id - Mesh id.
 * @returns True when it or a part above it is named as an ear.
 */
export function isAnimalEar(model: Model, id: Id): boolean {
  return namesOf(model, id).some((name) => ANIMAL_EAR_NAME.test(name));
}

/**
 * The eye's movement: closing to a curved line, the smile that pushes the
 * lower lid up (closing into an upward arc when combined), and opening wide
 * above 1.
 *
 * @param box - The eye's box on the canvas.
 * @param open - Eye-open parameter.
 * @param smile - Eye-smile parameter.
 * @param gazeY - Vertical gaze parameter the upper lid follows, if any.
 * @returns The displacement.
 */
export function eyeMove(box: Bounds, open: Id, smile: Id, gazeY: Id | null = null): Displacement {
  const [ex, ey] = centreOf(box);
  const hw = Math.max((box.maxX - box.minX) / 2, 1e-6);
  const hh = Math.max((box.maxY - box.minY) / 2, 1e-6);
  return (x, y, v) => {
    const o = v(open);
    const s = v(smile);
    const u = clamp((x - ex) / hw, -1, 1);
    const arc = 1 - u * u;
    // Closed: a thin line, curving down normally and up when smiling.
    const line = ey + hh * (0.25 + 0.2 * arc) * (1 - s) + hh * (0.1 - 0.35 * arc) * s;
    // Lashes keep some thickness so the closed eye reads as a line.
    const closed = line + (y - ey) * 0.2;
    // Open but smiling: the lower half rises.
    const lower = clamp((y - (ey - 0.3 * hh)) / (1.3 * hh), 0, 1);
    const opened = y - s * 0.6 * hh * lower;
    const shaped = closed + (opened - closed) * Math.min(o, 1);
    // Wide open (above 1): the upper lid lifts, the lower one drops a little.
    const wide = ey + (shaped - ey) * eyeWideScale(y < ey, o);
    // Looking down lowers the upper lid; looking up lifts it. The lower lid
    // follows a little.
    if (!gazeY) return [x, wide];
    const up = clamp((ey - y) / hh, 0, 1);
    const down = clamp((y - ey) / hh, 0, 1);
    const follow = -v(gazeY) * LID_GAZE_FOLLOW * hh * (up + 0.25 * down) * Math.min(o, 1);
    return [x, wide + follow];
  };
}

/**
 * Opacity of a drawn closed eye: solid until the eye is 15% open, gone at 25%.
 *
 * @param open - The eye-open parameter.
 * @returns The opacity for the given parameter values.
 */
export function closedEyeOpacity(open: Id): (v: (id: Id) => number) => number {
  return (v) => clamp((0.25 - v(open)) / 0.1, 0, 1);
}

/**
 * Opacity of an eyeball under closing lids, or of the whole open eye when a
 * closed eye is drawn: gone until the eye is 5% open, solid from 15%.
 *
 * @param open - The eye-open parameter.
 * @returns The opacity for the given parameter values.
 */
export function eyeballOpacity(open: Id): (v: (id: Id) => number) => number {
  return (v) => clamp((v(open) - 0.05) / 0.1, 0, 1);
}

/** How far a full breath lifts the chest, in face heights. */
const BREATH_LIFT = 0.1;
/** How much a full breath widens the chest, as a fraction of its width. */
const BREATH_WIDEN = 0.04;

/**
 * Builds the chest's swell for breathing in: the chest rises and widens a
 * little, most across the bust, fading out to nothing at the base of the
 * neck, towards the shoulders and down at the waist. Distances are in face
 * heights below the shoulder line.
 *
 * @param cx - The body's centre line (the face's centre).
 * @param shoulderY - The shoulder line: the base of the neck.
 * @param halfWidth - Half the chest's width; nothing moves beyond it.
 * @param faceHeight - The face's height, the unit of the profile.
 * @returns Where a rest point goes for a breath from 0 (out) to 1 (in).
 */
export function breathMove(
  cx: number,
  shoulderY: number,
  halfWidth: number,
  faceHeight: number,
): (x: number, y: number, breath: number) => [number, number] {
  return (x, y, breath) => {
    if (breath === 0) return [x, y];
    const across = 1 - smoothstep(0.6, 1, Math.abs(x - cx) / Math.max(halfWidth, 1e-6));
    const t = (y - shoulderY) / Math.max(faceHeight, 1e-6);
    const down = smoothstep(-0.1, 0.5, t) * (1 - smoothstep(0.9, 1.7, t));
    const k = breath * across * down;
    return [x + BREATH_WIDEN * (x - cx) * k, y - BREATH_LIFT * faceHeight * k];
  };
}

/**
 * Builds the body's displacement: the torso turns and leans from the hips,
 * and a shrug lifts the shoulders and everything above them, fading out down
 * the chest. (Breathing is the chest's own shape: see {@link breathMove}.)
 *
 * @param box - Bounds of the body meshes.
 * @param face - Bounds of the face.
 * @param bx - ParamBodyAngleX.
 * @param by - ParamBodyAngleY.
 * @param shoulders - ParamShoulderY.
 * @returns The displacement.
 */
export function bodyMove(box: Bounds, face: Bounds, bx: Id, by: Id, shoulders: Id): Displacement {
  const [cx] = centreOf(box);
  const top = Math.min(box.minY, face.maxY);
  const height = Math.max(box.maxY - top, 1e-6);
  const torso: Bounds = { minX: box.minX, maxX: box.maxX, minY: top, maxY: box.maxY };
  // The shoulder line sits a little below the chin; the shrug is gone by mid-chest.
  const shoulderLine = top + height * 0.12;
  const chest = top + height * 0.4;
  return (x, y, v) => {
    const w = clamp((box.maxY - y) / height, 0, 1.3);
    const [tx] = turnPoint(x, y, torso, (v(bx) / 10) * 0.5, 0, 1);
    const turnX = x + (tx - x) * w;
    const lean = v(by) / 10;
    const shrug = clamp((chest - y) / (chest - shoulderLine), 0, 1);
    const dy = -lean * 0.03 * height * w - (v(shoulders) / 10) * SHOULDER_LIFT * height * shrug;
    const scaleX = 1 + lean * 0.02 * w;
    return [cx + (turnX - cx) * scaleX, y + dy];
  };
}

/** Roles that come in a left and a right one, which one layer may hold both of. */
const SPLIT_ROLES: ReadonlySet<RigRole> = new Set([
  'arm',
  'eyeWhite',
  'iris',
  'eyelid',
  'eyeClosed',
  'brow',
]);

/** The result of {@link splitPairedMeshes}. */
export interface SplitResult {
  /** The model, with each two-sided mesh replaced by a left and a right one. */
  model: Model;
  /** Roles, with the new meshes given their original's role. */
  roles: Map<Id, RigRole>;
  /** Which meshes were split, by original id: the left and the right mesh. */
  split: Map<Id, [Id, Id]>;
}

/**
 * Splits meshes of paired roles (arms, eyes, brows) that hold separate shapes
 * on both sides of the face, as when both hands or both eyes are painted on
 * one layer, into a left and a right mesh, so each side can move on its own.
 * Each shape goes to the side its centre is on. Meshes must be frozen (one
 * keyform, in canvas space); glued meshes are left alone. Masks naming a
 * split mesh name both halves.
 *
 * @param model - The model, its rigged meshes frozen.
 * @param roles - Each mesh's role.
 * @returns The new model, roles, and what was split.
 */
export function splitPairedMeshes(model: Model, roles: ReadonlyMap<Id, RigRole>): SplitResult {
  const out = new Map(roles);
  const split = new Map<Id, [Id, Id]>();
  const faces = model.meshes.filter((m) => roles.get(m.id) === 'face');
  if (faces.length === 0) return { model, roles: out, split };
  const glued = new Set((model.glue ?? []).flatMap((g) => g.meshes));
  const rest = restPositions(model);
  const [faceX] = centreOf(
    boundsOf(
      rest,
      faces.map((m) => m.id),
    ),
  );
  const taken = new Set([...model.meshes.map((m) => m.id), ...model.deformers.map((d) => d.id)]);
  /**
   * An id no object has, built from a base.
   *
   * @param base - The wanted id.
   * @returns It, or it with a number added.
   */
  const fresh = (base: Id): Id => {
    let id = base;
    for (let n = 2; taken.has(id); n++) id = `${base}_${n}`;
    taken.add(id);
    return id;
  };
  const meshes: ArtMesh[] = [];
  for (const mesh of model.meshes) {
    const role = roles.get(mesh.id);
    const positions = rest.get(mesh.id);
    const islands =
      role && SPLIT_ROLES.has(role) && !glued.has(mesh.id) && positions
        ? meshIslands(mesh.indices, mesh.uvs.length / 2)
        : [];
    const left: number[] = [];
    const right: number[] = [];
    for (const island of islands) {
      const x = island.reduce((sum, i) => sum + positions![i * 2]!, 0) / island.length;
      (x < faceX ? left : right).push(...island);
    }
    if (left.length === 0 || right.length === 0) {
      meshes.push(mesh);
      continue;
    }
    const ids: [Id, Id] = [fresh(`${mesh.id}_L`), fresh(`${mesh.id}_R`)];
    meshes.push(
      subMesh(
        mesh,
        left.sort((a, b) => a - b),
        ids[0],
        `${mesh.name} L`,
      ),
      subMesh(
        mesh,
        right.sort((a, b) => a - b),
        ids[1],
        `${mesh.name} R`,
      ),
    );
    split.set(mesh.id, ids);
    out.delete(mesh.id);
    for (const id of ids) out.set(id, role!);
  }
  if (split.size === 0) return { model, roles: out, split };
  const next = meshes.map((m) =>
    m.masks.some((id) => split.has(id))
      ? { ...m, masks: m.masks.flatMap((id) => split.get(id) ?? [id]) }
      : m,
  );
  return { model: { ...model, meshes: next }, roles: out, split };
}

/**
 * Where the cut around an arm painted into the body runs up over the
 * shoulder, in degrees from straight down, outwards positive: the shoulder
 * cap above the joint turns with the arm.
 */
export const SHOULDER_CUT_ANGLE = 150;
/**
 * How far from the shoulder, in arm lengths, the body beside a painted arm
 * bends with it: fully up to the first distance, nothing past the second.
 */
export const SKIN_REACH: readonly [number, number] = [0.35, 0.6];
/** Where along the arm, from shoulder (0) to wrist (1), a painted sleeve is looked for. */
const ARM_LINE = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9] as const;
/** How far from the shoulder, in arm lengths, a painted sleeve can hang. */
export const ARM_REACH = 2.2;
/** How far from the shoulder, in arm lengths, the cut around a painted arm is glued. */
export const SHOULDER_GLUE_REACH = 0.3;

/** A connected shape of a mesh, for {@link mainBounds}. */
interface Island {
  /** The mesh's canvas positions. */
  p: Float32Array;
  /** The shape's vertices. */
  vertices: number[];
  /** Twice its area. */
  area: number;
}

/**
 * Bounds of some meshes without specks: islands far smaller than the
 * largest one (a stray pixel of paint) are left out.
 *
 * @param meshes - The meshes.
 * @param rest - Their canvas positions.
 * @returns The bounds.
 */
function mainBounds(meshes: readonly ArtMesh[], rest: ReadonlyMap<Id, Float32Array>): Bounds {
  const islands: Island[] = [];
  for (const mesh of meshes) {
    const p = rest.get(mesh.id);
    if (!p) continue;
    for (const vertices of meshIslands(mesh.indices, mesh.uvs.length / 2)) {
      const set = new Set(vertices);
      let area = 0;
      for (let t = 0; t + 2 < mesh.indices.length; t += 3) {
        const [a, b, c] = [mesh.indices[t]!, mesh.indices[t + 1]!, mesh.indices[t + 2]!];
        if (!set.has(a)) continue;
        area += Math.abs(
          (p[b * 2]! - p[a * 2]!) * (p[c * 2 + 1]! - p[a * 2 + 1]!) -
            (p[c * 2]! - p[a * 2]!) * (p[b * 2 + 1]! - p[a * 2 + 1]!),
        );
      }
      islands.push({ p, vertices, area });
    }
  }
  const largest = Math.max(0, ...islands.map((i) => i.area));
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const { p, vertices, area } of islands) {
    if (area < 0.05 * largest) continue;
    for (const i of vertices) {
      minX = Math.min(minX, p[i * 2]!);
      maxX = Math.max(maxX, p[i * 2]!);
      minY = Math.min(minY, p[i * 2 + 1]!);
      maxY = Math.max(maxY, p[i * 2 + 1]!);
    }
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  return { minX, minY, maxX, maxY };
}

/** Where an arm painted into the body layer bends, and the pieces cut for it. */
export interface PaintedArm {
  /** The shoulder: the arm turns about it. */
  shoulder: [number, number];
  /** The elbow: the forearm bends about it. */
  elbow: [number, number];
  /** The wrist: the hand turns about it. */
  wrist: [number, number];
  /** Upper-arm pieces cut out of body meshes. */
  upper: Id[];
  /** Forearm pieces cut out of body meshes. */
  fore: Id[];
  /** The arm meshes of this side, all hands (they do not reach the shoulder). */
  hands: Id[];
  /**
   * How much each vertex of the body meshes the arm was cut from turns with
   * the arm, 0 to 1: the body beside the armpit bends with it, so the seam
   * stays closed and the cloth there follows.
   */
  skin: Map<Id, Float32Array>;
}

/** Where an arm was cut out of the body. */
interface ArmCut {
  /** The cut's angle from straight down below the shoulder, outwards positive, in degrees. */
  cutAngle: number;
  /** The arm's length from shoulder to wrist. */
  length: number;
}

/** The result of {@link cutPaintedArms}. */
export interface PaintedArmsResult {
  /** The model, with the arms cut out of the body meshes and glued on. */
  model: Model;
  /** Roles, with the cut pieces as arms. */
  roles: Map<Id, RigRole>;
  /** What was found for each side. */
  arms: Map<'L' | 'R', PaintedArm>;
}

/**
 * Smooth step from 0 at `a` to 1 at `b`.
 *
 * @param a - Where it starts rising.
 * @param b - Where it reaches 1.
 * @param x - The value.
 * @returns 0 to 1.
 */
function smoothstep(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** A mesh's triangles at some positions. */
interface PlacedTriangles {
  /** Triangle vertex indices. */
  indices: ArrayLike<number>;
  /** Vertex positions as x, y pairs. */
  positions: Float32Array;
}

/**
 * The leftmost and rightmost x that some meshes cover along a row.
 *
 * @param meshes - The meshes, with their canvas positions.
 * @param y - The row.
 * @returns The span, or null when nothing covers the row.
 */
function rowSpan(meshes: readonly PlacedTriangles[], y: number): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (const { indices, positions: p } of meshes)
    for (let t = 0; t + 2 < indices.length; t += 3)
      for (let k = 0; k < 3; k++) {
        const a = indices[t + k]!;
        const b = indices[t + ((k + 1) % 3)]!;
        const [ay, by] = [p[a * 2 + 1]!, p[b * 2 + 1]!];
        if (ay > y === by > y || ay === by) continue;
        const x = p[a * 2]! + ((y - ay) / (by - ay)) * (p[b * 2]! - p[a * 2]!);
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      }
  return Number.isFinite(lo) ? [lo, hi] : null;
}

/**
 * Whether a point lies on some triangle of a mesh.
 *
 * @param indices - Triangles.
 * @param p - Canvas positions.
 * @param x - Point x.
 * @param y - Point y.
 * @returns True when covered.
 */
function covers(indices: ArrayLike<number>, p: Float32Array, x: number, y: number): boolean {
  for (let t = 0; t + 2 < indices.length; t += 3) {
    const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    const d1 =
      (x - p[b * 2]!) * (p[a * 2 + 1]! - p[b * 2 + 1]!) -
      (p[a * 2]! - p[b * 2]!) * (y - p[b * 2 + 1]!);
    const d2 =
      (x - p[c * 2]!) * (p[b * 2 + 1]! - p[c * 2 + 1]!) -
      (p[b * 2]! - p[c * 2]!) * (y - p[c * 2 + 1]!);
    const d3 =
      (x - p[a * 2]!) * (p[c * 2 + 1]! - p[a * 2 + 1]!) -
      (p[c * 2]! - p[a * 2]!) * (y - p[a * 2 + 1]!);
    if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
  }
  return false;
}

/**
 * Finds arms painted into the body layer: a side whose arm meshes are only
 * the hand, far below the shoulder, with the body art (a sleeve) running
 * from the shoulder down to them. Each such arm is cut out of the body
 * meshes along a smooth line through the armpit, into an upper arm and a
 * forearm, and the cuts are glued, so the sleeve swings with the arm while
 * the seams stay closed.
 *
 * Meshes must be frozen (one keyform, in canvas space).
 *
 * @param model - The model, its rigged meshes frozen.
 * @param roles - Each mesh's role.
 * @returns The new model, roles, and what was found for each side.
 */
export function cutPaintedArms(model: Model, roles: ReadonlyMap<Id, RigRole>): PaintedArmsResult {
  const out = new Map(roles);
  const arms = new Map<'L' | 'R', PaintedArm>();
  /**
   * Meshes with a role.
   *
   * @param role - The role.
   * @returns The meshes.
   */
  const byRole = (role: RigRole) => model.meshes.filter((m) => roles.get(m.id) === role);
  const rest = restPositions(model);
  const faceIds = byRole('face').map((m) => m.id);
  if (faceIds.length === 0 || byRole('body').length === 0) return { model, roles: out, arms };
  const face = boundsOf(rest, faceIds);
  const [faceX] = centreOf(face);
  const faceHeight = Math.max(face.maxY - face.minY, 1e-6);
  const neck = byRole('neck').map((m) => m.id);
  const neckBottom = neck.length ? boundsOf(rest, neck).maxY : -Infinity;
  const shoulderY =
    neckBottom > face.maxY
      ? face.maxY + 0.75 * (neckBottom - face.maxY)
      : face.maxY + 0.25 * faceHeight;
  const taken = new Set([...model.meshes.map((m) => m.id), ...model.deformers.map((d) => d.id)]);
  const glueIds = new Set((model.glue ?? []).map((g) => g.id));
  /**
   * An id nothing has, built from a base.
   *
   * @param base - The wanted id.
   * @param used - Ids already taken.
   * @returns It, or it with a number added.
   */
  const fresh = (base: Id, used: Set<Id>): Id => {
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}${n}`;
    used.add(id);
    return id;
  };
  let meshes = [...model.meshes];
  const glue = [...(model.glue ?? [])];
  const cuts = new Map<'L' | 'R', ArmCut>();
  const torsos = new Set<Id>();
  for (const s of ['L', 'R'] as const) {
    const inward = s === 'L' ? 1 : -1;
    const hands = meshes
      .filter((m) => roles.get(m.id) === 'arm')
      .map((m) => m.id)
      .filter((id) => centreOf(boundsOf(rest, [id]))[0] < faceX === (s === 'L'));
    const bodies = meshes.filter((m) => out.get(m.id) === 'body');
    if (hands.length === 0 || bodies.length === 0) continue;
    const frozen = bodies.map((m) => ({ mesh: m, positions: m.keyforms.forms[0]!.positions }));
    const span = rowSpan(
      frozen.map((b) => ({ indices: b.mesh.indices, positions: b.positions })),
      shoulderY + 0.3 * faceHeight,
    );
    if (!span) continue;
    const edge = s === 'L' ? span[0] : span[1];
    if (edge < faceX !== (s === 'L')) continue;
    const shoulder: [number, number] = [
      edge + inward * 0.2 * Math.abs(faceX - edge),
      shoulderY + 0.15 * faceHeight,
    ];
    // Specks of paint (a stray pixel) would throw off where the hand is.
    const hb = mainBounds(
      meshes.filter((m) => hands.includes(m.id)),
      rest,
    );
    const wrist: [number, number] = [
      clamp(shoulder[0], hb.minX, hb.maxX),
      clamp(shoulder[1], hb.minY, hb.maxY),
    ];
    const dx = wrist[0] - shoulder[0];
    const dy = wrist[1] - shoulder[1];
    const length2 = dx * dx + dy * dy;
    const length = Math.sqrt(length2);
    // Arm layers reaching the shoulder are whole arms, rigged as drawn.
    if (length < 1.2 * faceHeight) continue;
    const mid: [number, number] = [shoulder[0] + dx / 2, shoulder[1] + dy / 2];
    if (!frozen.some((b) => covers(b.mesh.indices, b.positions, mid[0], mid[1]))) continue;
    // The arm's angle from straight down, outwards positive.
    const armAngle = Math.atan2(-inward * dx, dy) / RAD;
    if (armAngle < 5) continue;
    /**
     * The direction at an angle from straight down, outwards positive.
     *
     * @param degrees - The angle.
     * @returns A unit vector.
     */
    const towards = (degrees: number): [number, number] => [
      -inward * Math.sin(degrees * RAD),
      Math.cos(degrees * RAD),
    ];
    // The cut runs down from the shoulder through the gap between the
    // sleeve and the body: scanning inwards from the arm, the first angle
    // at which a ray beside the lower arm crosses mostly empty canvas. (Not
    // simply the emptiest ray: that may run down a slit in a skirt.)
    /**
     * How much of a ray from the shoulder, along the lower arm, lies on body art.
     *
     * @param degrees - The ray's angle from straight down, outwards positive.
     * @returns 0 to 1.
     */
    const coverage = (degrees: number) => {
      const [ux, uy] = towards(degrees);
      let hits = 0;
      for (let j = 0; j <= 20; j++) {
        const r = (0.6 + (0.5 * j) / 20) * length;
        const x = shoulder[0] + ux * r;
        const y = shoulder[1] + uy * r;
        if (frozen.some((b) => covers(b.mesh.indices, b.positions, x, y))) hits++;
      }
      return hits / 21;
    };
    let cutAngle = 0.55 * armAngle;
    let gap: [number, number] | null = null;
    for (let angle = armAngle; angle >= 0.15 * armAngle; angle -= 0.5) {
      if (coverage(angle) < 0.5) gap = [gap?.[0] ?? angle, angle];
      else if (gap) break;
    }
    if (gap) cutAngle = (gap[0] + gap[1]) / 2;
    const elbow: [number, number] = [shoulder[0] + dx / 2, shoulder[1] + dy / 2];
    const lines: [[number, number], [number, number]][] = [
      [shoulder, towards(cutAngle)],
      [shoulder, towards(SHOULDER_CUT_ANGLE)],
      [elbow, [-dy, dx]],
    ];
    const upper: Id[] = [];
    const fore: Id[] = [];
    for (const body of frozen) {
      let mesh = body.mesh;
      let positions = body.positions;
      for (const [[px, py], [ux, uy]] of lines)
        ({ mesh, positions } = sliceMesh(mesh, positions, [px, py], [px + ux, py + uy]));
      const n = positions.length / 2;
      const along = new Float64Array(n);
      for (let i = 0; i < n; i++)
        along[i] =
          ((positions[i * 2]! - shoulder[0]) * dx + (positions[i * 2 + 1]! - shoulder[1]) * dy) /
          length2;
      const triangles = mesh.indices.length / 3;
      const groups = new Int32Array(triangles);
      for (let t = 0; t < triangles; t++) {
        const v = [0, 1, 2].map((k) => mesh.indices[t * 3 + k]!);
        const rx = v.reduce((sum, i) => sum + positions[i * 2]!, 0) / 3 - shoulder[0];
        const ry = v.reduce((sum, i) => sum + positions[i * 2 + 1]!, 0) / 3 - shoulder[1];
        const angle = Math.atan2(-inward * rx, ry) / RAD;
        const inArm =
          angle > cutAngle && angle < SHOULDER_CUT_ANGLE && Math.hypot(rx, ry) < ARM_REACH * length;
        groups[t] = !inArm ? 0 : (rx * dx + ry * dy) / length2 < 0.5 ? 1 : 2;
      }
      // Only arm pieces that reach down the arm are the sleeve; specks go
      // back. So does a bulge of the body past the cut (a full skirt beside
      // the sleeve): it hangs on the body and lies off the arm's line.
      const onBody = new Set<number>();
      for (let t = 0; t < triangles; t++)
        if (groups[t] === 0) for (let k = 0; k < 3; k++) onBody.add(mesh.indices[t * 3 + k]!);
      const armTriangles: number[] = [];
      for (let t = 0; t < triangles; t++) if (groups[t]! > 0) armTriangles.push(t);
      const flat = armTriangles.flatMap((t) => [0, 1, 2].map((k) => mesh.indices[t * 3 + k]!));
      for (const island of meshIslands(flat, n)) {
        const set = new Set(island);
        const own = armTriangles.filter((t) => set.has(mesh.indices[t * 3]!));
        if (island.some((i) => along[i]! > 0.6)) {
          if (!island.some((i) => onBody.has(i))) continue;
          const indices = own.flatMap((t) => [0, 1, 2].map((k) => mesh.indices[t * 3 + k]!));
          if (
            ARM_LINE.some((f) =>
              covers(indices, positions, shoulder[0] + dx * f, shoulder[1] + dy * f),
            )
          )
            continue;
        }
        for (const t of own) groups[t] = 0;
      }
      // Body fragments left wholly beside the arm (a sleeve's tip past the
      // reach above) would hang in the air: they go with the arm too.
      const bodyTriangles: number[] = [];
      for (let t = 0; t < triangles; t++) if (groups[t] === 0) bodyTriangles.push(t);
      const bodyIslands = meshIslands(
        bodyTriangles.flatMap((t) => [0, 1, 2].map((k) => mesh.indices[t * 3 + k]!)),
        n,
      );
      for (const island of bodyIslands) {
        const beside = island.every((i) => {
          const rx = positions[i * 2]! - shoulder[0];
          const ry = positions[i * 2 + 1]! - shoulder[1];
          const angle = Math.atan2(-inward * rx, ry) / RAD;
          return angle >= cutAngle - 1e-6 && angle <= SHOULDER_CUT_ANGLE + 1e-6;
        });
        if (!beside || island.length === n) continue;
        const set = new Set(island);
        for (const t of bodyTriangles)
          if (set.has(mesh.indices[t * 3]!)) groups[t] = along[mesh.indices[t * 3]!]! < 0.5 ? 1 : 2;
      }
      if (!groups.some((g) => g > 0)) continue;
      const pieces = [
        { id: mesh.id, name: mesh.name },
        { id: fresh(`${mesh.id}_Arm${s}`, taken), name: `${mesh.name} Arm ${s}` },
        { id: fresh(`${mesh.id}_Forearm${s}`, taken), name: `${mesh.name} Forearm ${s}` },
      ];
      const cut = cutMesh(mesh, groups, pieces);
      meshes.splice(meshes.indexOf(body.mesh), 1, ...cut.meshes);
      torsos.add(mesh.id);
      // Glue made by an earlier cut of this mesh follows its renumbering;
      // pairs whose vertex left the mesh go. (Slicing only adds vertices.)
      const kept = cut.meshes[0]?.id === mesh.id ? cut.origins[0]! : [];
      const renumber = new Map(kept.map((old, i) => [old, i]));
      for (let g = 0; g < glue.length; g++) {
        const side = glue[g]!.meshes.indexOf(mesh.id);
        if (side < 0) continue;
        const old = glue[g]!;
        const pairs: number[] = [];
        const weights: number[] = [];
        for (let k = 0; k * 2 + 1 < old.pairs.length; k++) {
          const pair = [old.pairs[k * 2]!, old.pairs[k * 2 + 1]!];
          const moved = renumber.get(pair[side]!);
          if (moved === undefined) continue;
          pair[side] = moved;
          pairs.push(...pair);
          weights.push(old.weights[k] ?? 0.5);
        }
        glue[g] = { ...old, pairs: Uint16Array.from(pairs), weights: Float32Array.from(weights) };
      }
      const made = cut.meshes.map((m) => m.id);
      for (const m of cut.meshes.slice(1)) {
        out.set(m.id, 'arm');
        (m.id === pieces[1]!.id ? upper : fore).push(m.id);
      }
      // A mesh clipped to the body is clipped to all of it.
      meshes = meshes.map((m) =>
        m.masks.includes(mesh.id)
          ? { ...m, masks: [...m.masks, ...made.filter((id) => id !== mesh.id)] }
          : m,
      );
      // The seams are glued where they hold the arm on: at the shoulder,
      // and across the elbow. Further down, the sleeve hangs free of the body.
      const torso = cut.meshes[0]?.id === mesh.id ? 0 : -1;
      for (let a = 0; a < cut.meshes.length; a++)
        for (let b = a + 1; b < cut.meshes.length; b++) {
          let pairs = seamPairs(cut.origins[a]!, cut.origins[b]!);
          if (a === torso) {
            const first = cut.origins[a]!;
            const kept: number[] = [];
            for (let k = 0; k + 1 < pairs.length; k += 2) {
              const old = first[pairs[k]!]!;
              const r = Math.hypot(
                positions[old * 2]! - shoulder[0],
                positions[old * 2 + 1]! - shoulder[1],
              );
              if (r <= SHOULDER_GLUE_REACH * length) kept.push(pairs[k]!, pairs[k + 1]!);
            }
            pairs = kept;
          }
          if (!pairs.length) continue;
          const first = cut.meshes[a]!;
          const second = cut.meshes[b]!;
          glue.push({
            id: fresh('Glue', glueIds),
            name: `${first.name} + ${second.name}`,
            meshes: [first.id, second.id],
            pairs: Uint16Array.from(pairs),
            weights: new Float32Array(pairs.length / 2).fill(0.5),
            intensity: 1,
          });
        }
    }
    if (upper.length + fore.length === 0) continue;
    // Stray paint on the hand's layer, above the elbow, is no part of the
    // hand: it stays with the upper arm or the body, whichever it lies on.
    for (const id of hands) {
      const mesh = meshes.find((m) => m.id === id)!;
      const p = rest.get(id)!;
      const groups = new Int32Array(mesh.indices.length / 3);
      for (const island of meshIslands(mesh.indices, p.length / 2)) {
        const centre = [0, 1].map(
          (k) => island.reduce((sum, i) => sum + p[i * 2 + k]!, 0) / island.length,
        );
        const rx = centre[0]! - shoulder[0];
        const ry = centre[1]! - shoulder[1];
        // The hand itself was measured without such specks, so it lies below.
        if (centre[1]! >= hb.minY || (rx * dx + ry * dy) / length2 >= 0.5) continue;
        const angle = Math.atan2(-inward * rx, ry) / RAD;
        const set = new Set(island);
        for (let t = 0; t < groups.length; t++)
          if (set.has(mesh.indices[t * 3]!))
            groups[t] = angle > cutAngle && angle < SHOULDER_CUT_ANGLE ? 1 : 2;
      }
      if (!groups.some((g) => g > 0) || !groups.some((g) => g === 0)) continue;
      const pieces = [
        { id, name: mesh.name },
        { id: fresh(`${id}_Arm${s}`, taken), name: `${mesh.name} specks, arm` },
        { id: fresh(`${id}_Body${s}`, taken), name: `${mesh.name} specks, body` },
      ];
      const cut = cutMesh(mesh, groups, pieces);
      meshes.splice(meshes.indexOf(mesh), 1, ...cut.meshes);
      for (const m of cut.meshes.slice(1)) {
        const onArm = m.id === pieces[1]!.id;
        out.set(m.id, onArm ? 'arm' : 'body');
        if (onArm) upper.push(m.id);
        else torsos.add(m.id);
      }
    }
    arms.set(s, { shoulder, elbow, wrist, upper, fore, hands, skin: new Map() });
    cuts.set(s, { cutAngle, length });
  }
  // The body beside each armpit bends with the arm: fully at the cut near
  // the shoulder, fading inwards and down to nothing where the sleeve
  // hangs free. Weighed once every cut is made, on the final meshes.
  for (const [s, arm] of arms) {
    const { cutAngle, length } = cuts.get(s)!;
    const inward = s === 'L' ? 1 : -1;
    const band = Math.max(8, 0.6 * cutAngle);
    for (const mesh of meshes) {
      if (!torsos.has(mesh.id)) continue;
      const p = mesh.keyforms.forms[0]!.positions;
      const weights = new Float32Array(p.length / 2);
      for (let i = 0; i < weights.length; i++) {
        const rx = p[i * 2]! - arm.shoulder[0];
        const ry = p[i * 2 + 1]! - arm.shoulder[1];
        const angle = Math.atan2(-inward * rx, ry) / RAD;
        const across =
          angle <= cutAngle
            ? smoothstep(cutAngle - band, cutAngle, angle)
            : angle >= SHOULDER_CUT_ANGLE
              ? 1 - smoothstep(SHOULDER_CUT_ANGLE, SHOULDER_CUT_ANGLE + band, angle)
              : 1;
        const r = Math.hypot(rx, ry);
        weights[i] = across * (1 - smoothstep(SKIN_REACH[0] * length, SKIN_REACH[1] * length, r));
      }
      if (weights.some((w) => w > 0)) arm.skin.set(mesh.id, weights);
    }
  }
  return { model: { ...model, meshes, glue }, roles: out, arms };
}

/** Where the elbow of an arm drawn in one piece is, from shoulder (0) to fingertips (1). */
export const WHOLE_ARM_ELBOW = 0.45;
/** Where the wrist of an arm drawn in one piece is, from shoulder (0) to fingertips (1). */
export const WHOLE_ARM_WRIST = 0.78;
/** How long, in face heights, an arm layer must be to be an arm and not just a hand. */
export const WHOLE_ARM_MIN_LENGTH = 1.5;

/**
 * Finds arms drawn in one piece, shoulder to fingertips, on a layer of their
 * own (a sleeve with the hand, say), and cuts each into an upper arm, a
 * forearm and a hand: straight across at the elbow and the wrist, found
 * along the arm's middle. The seams are glued, so the joints bend without
 * opening. Sides with a forearm or a hand drawn apart are left alone (they
 * are rigged from their own pieces), as are short layers (a hand alone).
 *
 * Meshes must be frozen (one keyform, in canvas space).
 *
 * @param model - The model, its rigged meshes frozen.
 * @param roles - Each mesh's role.
 * @param skip - Sides already handled (arms painted into the body).
 * @returns The new model, roles, and the joints and pieces of each arm cut.
 */
export function cutWholeArms(
  model: Model,
  roles: ReadonlyMap<Id, RigRole>,
  skip: ReadonlySet<'L' | 'R'> = new Set(),
): PaintedArmsResult {
  const out = new Map(roles);
  const arms = new Map<'L' | 'R', PaintedArm>();
  const rest = restPositions(model);
  const faceIds = model.meshes.filter((m) => roles.get(m.id) === 'face').map((m) => m.id);
  if (faceIds.length === 0) return { model, roles: out, arms };
  const face = boundsOf(rest, faceIds);
  const [faceX] = centreOf(face);
  const faceHeight = Math.max(face.maxY - face.minY, 1e-6);
  const taken = new Set([...model.meshes.map((m) => m.id), ...model.deformers.map((d) => d.id)]);
  const glueIds = new Set((model.glue ?? []).map((g) => g.id));
  /**
   * An id nothing has, built from a base.
   *
   * @param base - The wanted id.
   * @param used - Ids already taken.
   * @returns It, or it with a number added.
   */
  const fresh = (base: Id, used: Set<Id>): Id => {
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}${n}`;
    used.add(id);
    return id;
  };
  let meshes = [...model.meshes];
  const glue = [...(model.glue ?? [])];
  for (const s of ['L', 'R'] as const) {
    if (skip.has(s)) continue;
    const side = meshes.filter(
      (m) =>
        roles.get(m.id) === 'arm' &&
        m.keyforms.forms.length === 1 &&
        centreOf(boundsOf(rest, [m.id]))[0] < faceX === (s === 'L'),
    );
    if (side.length === 0) continue;
    const ids = side.map((m) => m.id);
    const hands = ids.filter((id) => isHand(model, id));
    // Pieces drawn apart are rigged from themselves.
    if (ids.some((id) => isForearm(model, id))) continue;
    if (hands.length > 0 && hands.length < ids.length) continue;
    const box = boundsOf(rest, ids);
    const inward = s === 'L' ? 1 : -1;
    const shoulder: [number, number] = [
      (box.minX + box.maxX) / 2 + inward * 0.25 * (box.maxX - box.minX),
      box.minY + 0.05 * (box.maxY - box.minY),
    ];
    // The fingertips: the point furthest from the shoulder.
    let tip: [number, number] = shoulder;
    for (const id of ids) {
      const p = rest.get(id)!;
      for (let i = 0; i + 1 < p.length; i += 2)
        if (
          Math.hypot(p[i]! - shoulder[0], p[i + 1]! - shoulder[1]) >
          Math.hypot(tip[0] - shoulder[0], tip[1] - shoulder[1])
        )
          tip = [p[i]!, p[i + 1]!];
    }
    const length = Math.hypot(tip[0] - shoulder[0], tip[1] - shoulder[1]);
    if (length < WHOLE_ARM_MIN_LENGTH * faceHeight) continue;
    const ax = (tip[0] - shoulder[0]) / length;
    const ay = (tip[1] - shoulder[1]) / length;
    /**
     * The middle of the arm across, a fraction of the way to the fingertips.
     *
     * @param t - 0 at the shoulder, 1 at the fingertips.
     * @returns The point.
     */
    const middle = (t: number): [number, number] => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const id of ids) {
        const p = rest.get(id)!;
        for (let i = 0; i + 1 < p.length; i += 2) {
          const rx = p[i]! - shoulder[0];
          const ry = p[i + 1]! - shoulder[1];
          if (Math.abs(rx * ax + ry * ay - t * length) > 0.1 * length) continue;
          const across = -rx * ay + ry * ax;
          lo = Math.min(lo, across);
          hi = Math.max(hi, across);
        }
      }
      const c = Number.isFinite(lo) ? (lo + hi) / 2 : 0;
      return [shoulder[0] + ax * t * length - ay * c, shoulder[1] + ay * t * length + ax * c];
    };
    const elbow = middle(WHOLE_ARM_ELBOW);
    const wrist = middle(WHOLE_ARM_WRIST);
    // Each cut is straight across the arm where it is: square to the bone.
    const upperDir: [number, number] = [wrist[0] - shoulder[0], wrist[1] - shoulder[1]];
    const lowerDir: [number, number] = [tip[0] - elbow[0], tip[1] - elbow[1]];
    const cuts: [[number, number], [number, number]][] = [
      [elbow, upperDir],
      [wrist, lowerDir],
    ];
    const upper: Id[] = [];
    const fore: Id[] = [];
    const hand: Id[] = [];
    for (const original of side) {
      let mesh = original;
      let positions = rest.get(mesh.id)!;
      for (const [[px, py], [dx, dy]] of cuts)
        ({ mesh, positions } = sliceMesh(mesh, positions, [px, py], [px - dy, py + dx]));
      const triangles = mesh.indices.length / 3;
      const groups = new Int32Array(triangles);
      for (let t = 0; t < triangles; t++) {
        const v = [0, 1, 2].map((k) => mesh.indices[t * 3 + k]!);
        const cx = v.reduce((sum, i) => sum + positions[i * 2]!, 0) / 3;
        const cy = v.reduce((sum, i) => sum + positions[i * 2 + 1]!, 0) / 3;
        /**
         * Whether the triangle's centre lies past a cut, towards the fingertips.
         *
         * @param cut - A point on the cut and the arm's direction there.
         * @returns True past it.
         */
        const past = ([[px, py], [dx, dy]]: [[number, number], [number, number]]) =>
          (cx - px) * dx + (cy - py) * dy > 0;
        groups[t] = past(cuts[1]!) ? 2 : past(cuts[0]!) ? 1 : 0;
      }
      if (!groups.some((g) => g === 1) || !groups.some((g) => g === 2)) continue;
      const pieces = [
        // The upper arm keeps the layer; its name says it is no longer the hand.
        { id: mesh.id, name: `${mesh.name} upper arm` },
        { id: fresh(`${mesh.id}_Forearm`, taken), name: `${mesh.name} forearm` },
        { id: fresh(`${mesh.id}_Hand`, taken), name: `${mesh.name} hand` },
      ];
      const cut = cutMesh(mesh, groups, pieces);
      meshes.splice(meshes.indexOf(original), 1, ...cut.meshes);
      for (const m of cut.meshes) {
        out.set(m.id, 'arm');
        const list = m.id === pieces[0]!.id ? upper : m.id === pieces[1]!.id ? fore : hand;
        list.push(m.id);
      }
      const made = cut.meshes.map((m) => m.id);
      // A mesh clipped to the arm is clipped to all of it.
      meshes = meshes.map((m) =>
        m.masks.includes(mesh.id)
          ? { ...m, masks: [...m.masks, ...made.filter((id) => id !== mesh.id)] }
          : m,
      );
      // Glue the elbow and the wrist shut.
      for (let a = 0; a + 1 < cut.meshes.length; a++) {
        const pairs = seamPairs(cut.origins[a]!, cut.origins[a + 1]!);
        if (!pairs.length) continue;
        const first = cut.meshes[a]!;
        const second = cut.meshes[a + 1]!;
        glue.push({
          id: fresh('Glue', glueIds),
          name: `${first.name} + ${second.name}`,
          meshes: [first.id, second.id],
          pairs: Uint16Array.from(pairs),
          weights: new Float32Array(pairs.length / 2).fill(0.5),
          intensity: 1,
        });
      }
    }
    if (upper.length === 0) continue;
    arms.set(s, { shoulder, elbow, wrist, upper, fore, hands: hand, skin: new Map() });
  }
  return { model: { ...model, meshes, glue }, roles: out, arms };
}

/**
 * Whether a warp lattice is a plain regular grid: the art inside it is as
 * painted, neither bent nor squashed.
 *
 * @param rows - Lattice rows.
 * @param columns - Lattice columns.
 * @param points - Lattice points, row by row.
 * @returns True for a regular grid.
 */
export function isRegularLattice(rows: number, columns: number, points: Float32Array): boolean {
  const stride = columns + 1;
  /**
   * Reads a lattice point.
   *
   * @param r - Row.
   * @param c - Column.
   * @returns x and y.
   */
  const at = (r: number, c: number): [number, number] => [
    points[(r * stride + c) * 2] ?? 0,
    points[(r * stride + c) * 2 + 1] ?? 0,
  ];
  const [x0, y0] = at(0, 0);
  const [xc, yc] = at(0, columns);
  const [xr, yr] = at(rows, 0);
  const ux = (xc - x0) / columns;
  const uy = (yc - y0) / columns;
  const vx = (xr - x0) / rows;
  const vy = (yr - y0) / rows;
  const tolerance = 1e-4 * (Math.hypot(ux, uy) + Math.hypot(vx, vy));
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= columns; c++) {
      const [x, y] = at(r, c);
      if (Math.abs(x - (x0 + c * ux + r * vx)) + Math.abs(y - (y0 + c * uy + r * vy)) > tolerance)
        return false;
    }
  return true;
}

/**
 * The parameter values that show a mesh as painted. Usually the defaults, but
 * a rig may deform the art at rest: a mouth painted open is closed at rest,
 * and only fully open as painted. Wherever a warp above the mesh is bent at
 * the defaults, its key with a regular lattice is used instead.
 *
 * @param model - The model.
 * @param mesh - The mesh.
 * @param defaults - Default parameter values.
 * @returns Parameter values that differ from the defaults.
 */
export function artPoseValues(
  model: Model,
  mesh: ArtMesh,
  defaults: ReadonlyMap<Id, number>,
): Map<Id, number> {
  const byId = new Map(model.deformers.map((d) => [d.id, d]));
  const values = new Map<Id, number>();
  /**
   * Current value of a parameter.
   *
   * @param id - Parameter id.
   * @returns The override, else the default.
   */
  const valueOf = (id: Id) => values.get(id) ?? defaults.get(id) ?? 0;
  for (let id = mesh.parentDeformer; id; id = byId.get(id)?.parentDeformer ?? null) {
    const d = byId.get(id);
    if (!d || d.kind !== 'warp') continue;
    const grid = d.keyforms;
    const atRest = grid.forms[restFormIndex(grid.parameters, grid.keys, valueOf)];
    if (!atRest || isRegularLattice(d.rows, d.columns, atRest.points)) continue;
    const painted = grid.forms.findIndex((f) => isRegularLattice(d.rows, d.columns, f.points));
    if (painted < 0) continue;
    for (const [p, v] of formParameterValues(grid, painted))
      if (!values.has(p) && v !== (defaults.get(p) ?? 0)) values.set(p, v);
  }
  return values;
}

/**
 * Freezes the meshes being rigged on the canvas as painted (see
 * {@link artPoseValues}; usually their rest pose), and removes deformers that
 * are left empty.
 *
 * @param model - The model.
 * @param rigged - Meshes to freeze.
 * @param warnings - Receives a note when an old rig is replaced.
 * @returns The new model.
 */
function freeze(model: Model, rigged: ReadonlySet<Id>, warnings: string[]): Model {
  const defaults = createDefaultParameterValues(model);
  /**
   * Looks up a default.
   *
   * @param id - Parameter id.
   * @returns Its default.
   */
  const valueOf = (id: Id) => defaults.get(id) ?? 0;
  const pose = poseRig(model, valueOf);
  // Poses away from the defaults, shared by the meshes that need the same one.
  const artPoses = new Map<string, ReturnType<typeof poseRig>>();
  /**
   * A mesh's positions as painted.
   *
   * @param m - The mesh.
   * @returns Canvas positions, if posed.
   */
  const paintedPositions = (m: ArtMesh) => {
    const values = artPoseValues(model, m, defaults);
    if (values.size === 0) return pose.meshes.get(m.id);
    const key = JSON.stringify([...values].sort());
    let art = artPoses.get(key);
    if (!art) {
      art = poseRig(model, (id) => values.get(id) ?? valueOf(id));
      artPoses.set(key, art);
    }
    return art.meshes.get(m.id);
  };
  let replaced = 0;
  const meshes = model.meshes.map((m): ArtMesh => {
    if (!rigged.has(m.id)) return m;
    if (m.parentDeformer === null && m.keyforms.parameters.length === 0) return m;
    replaced++;
    const grid = m.keyforms;
    const form =
      grid.forms[restFormIndex(grid.parameters, grid.keys, valueOf)] ?? (grid.forms[0] as never);
    return {
      ...m,
      parentDeformer: null,
      keyforms: {
        parameters: [],
        keys: [],
        forms: [{ ...form, positions: paintedPositions(m) ?? form.positions }],
      },
    };
  });
  if (replaced > 0) warnings.push(`Replaced the existing rig of ${replaced} meshes.`);
  let next: Model = { ...model, meshes };
  // Drop deformers that no longer hold anything, innermost first.
  for (;;) {
    const holding = new Set<Id>();
    for (const m of next.meshes) if (m.parentDeformer) holding.add(m.parentDeformer);
    for (const d of next.deformers) if (d.parentDeformer) holding.add(d.parentDeformer);
    const keep = next.deformers.filter((d) => holding.has(d.id));
    if (keep.length === next.deformers.length) break;
    next = { ...next, deformers: keep };
  }
  return next;
}

/**
 * The form nearest the rest values, for keeping opacity and draw order.
 *
 * @param parameters - Bound parameters.
 * @param keys - Their keys.
 * @param valueOf - Rest values.
 * @returns A form index.
 */
function restFormIndex(
  parameters: readonly Id[],
  keys: readonly (readonly number[])[],
  valueOf: (id: Id) => number,
): number {
  let index = 0;
  let stride = 1;
  parameters.forEach((p, dim) => {
    const list = keys[dim] ?? [0];
    const v = valueOf(p);
    let best = 0;
    list.forEach((k, i) => {
      if (Math.abs(k - v) < Math.abs((list[best] ?? 0) - v)) best = i;
    });
    index += best * stride;
    stride *= Math.max(1, list.length);
  });
  return index;
}

/**
 * Adds the standard parameters the rig uses. Existing parameters with the
 * same id are reused, with their range widened to cover the keys.
 *
 * @param model - The model.
 * @param used - Parameter ids the rig uses.
 * @param rigged - Meshes being rigged.
 * @returns The new model.
 * @throws AutoRigError when a parameter already drives objects outside the rig.
 */
function addParameters(model: Model, used: ReadonlySet<Id>, rigged: ReadonlySet<Id>): Model {
  const conflicts = [
    ...model.meshes.filter((m) => !rigged.has(m.id)),
    ...model.deformers,
    ...model.parts,
  ].filter((o) => o.keyforms.parameters.some((p) => used.has(p)));
  if (conflicts.length > 0)
    throw new AutoRigError(
      `${conflicts[0]?.name ?? ''} is already driven by a standard parameter; give it a role or remove its keys first.`,
    );
  const parameters = model.parameters.map((p) => {
    const std = RIG_PARAMETERS[p.id];
    if (!std || !used.has(p.id)) return p;
    return {
      ...p,
      min: Math.min(p.min, std.min),
      max: Math.max(p.max, std.max),
      default: std.default,
      // Keep a group the model already gives it (an imported model's own).
      ...((p.group ?? std.group) ? { group: (p.group ?? std.group) as Id } : {}),
    };
  });
  // New parameters are listed in the standard order.
  for (const id of Object.keys(RIG_PARAMETERS)) {
    const std = RIG_PARAMETERS[id];
    if (std && used.has(id) && !parameters.some((p) => p.id === id)) parameters.push({ ...std });
  }
  return { ...model, parameters };
}

/**
 * Adds every key and computes every keyform. Lattice points are moved on
 * the canvas, with the whole rig at rest, and mapped back into each warp's
 * parent space.
 *
 * @param model - The model with the hierarchy built.
 * @param warps - Warp movements.
 * @param rotations - Rotation movements.
 * @param skins - Meshes bent by their own keyforms.
 * @returns The new model.
 */
function applyKeys(
  model: Model,
  warps: readonly WarpRig[],
  rotations: readonly RotationRig[],
  skins: readonly SkinRig[] = [],
): Model {
  const defaults = createDefaultParameterValues(model);
  /**
   * Looks up a default.
   *
   * @param id - Parameter id.
   * @returns Its default.
   */
  const rest = (id: Id) => defaults.get(id) ?? 0;
  const posed = poseDeformers(model, rest);
  const lattices = poseRig(model, rest).lattices;
  let next = model;

  for (const w of warps) {
    const deformer = next.deformers.find((d) => d.id === w.id);
    if (!deformer || deformer.kind !== 'warp') continue;
    const toCanvas = spaceTransform(posed, deformer.parentDeformer);
    const restLocal = deformer.keyforms.forms[0]?.points ?? new Float32Array();
    const restCanvas = lattices.get(w.id) ?? new Float32Array();
    for (const [p, values] of w.keys)
      for (const value of values) next = addObjectKey(next, w.id, p, value);
    next = updateDeformer(next, w.id, (d) => {
      if (d.kind !== 'warp') return d;
      let grid = d.keyforms;
      grid.forms.forEach((form, i) => {
        const values = formParameterValues(grid, i);
        /**
         * Parameter value at this form.
         *
         * @param id - Parameter id.
         * @returns The value.
         */
        const value = (id: Id) => values.get(id) ?? rest(id);
        const points = new Float32Array(restLocal.length);
        for (let j = 0; j + 1 < restLocal.length; j += 2) {
          const x = restCanvas[j] as number;
          const y = restCanvas[j + 1] as number;
          const [mx, my] = w.move(x, y, value);
          const guess: [number, number] = [restLocal[j] as number, restLocal[j + 1] as number];
          const moved =
            Math.abs(mx - x) + Math.abs(my - y) < 1e-12
              ? guess
              : invertPoint(toCanvas, [mx, my], guess);
          points[j] = moved[0];
          points[j + 1] = moved[1];
        }
        grid = setForm(grid, i, { ...form, points, opacity: w.opacity?.(value) ?? form.opacity });
      });
      return { ...d, keyforms: grid };
    });
  }

  const restMeshes = poseRig(model, rest).meshes;
  for (const k of skins) {
    const mesh = next.meshes.find((m) => m.id === k.id);
    const restCanvas = restMeshes.get(k.id);
    if (!mesh || !restCanvas || mesh.keyforms.forms.length !== 1) continue;
    const toCanvas = spaceTransform(posed, mesh.parentDeformer);
    const restLocal = mesh.keyforms.forms[0]!.positions;
    for (const [p, values] of k.keys)
      for (const value of values) next = addObjectKey(next, k.id, p, value);
    next = updateMesh(next, k.id, (m) => {
      let grid = m.keyforms;
      grid.forms.forEach((form, i) => {
        const values = formParameterValues(grid, i);
        /**
         * Parameter value at this form.
         *
         * @param id - Parameter id.
         * @returns The value.
         */
        const value = (id: Id) => values.get(id) ?? rest(id);
        const positions = new Float32Array(restLocal.length);
        for (let j = 0; j + 1 < restLocal.length; j += 2) {
          const x = restCanvas[j]!;
          const y = restCanvas[j + 1]!;
          const [mx, my] = k.move(j / 2, x, y, value);
          const guess: [number, number] = [restLocal[j]!, restLocal[j + 1]!];
          const moved =
            Math.abs(mx - x) + Math.abs(my - y) < 1e-12
              ? guess
              : invertPoint(toCanvas, [mx, my], guess);
          positions[j] = moved[0];
          positions[j + 1] = moved[1];
        }
        grid = setForm(grid, i, { ...form, positions });
      });
      return { ...m, keyforms: grid };
    });
  }

  for (const r of rotations) {
    for (const value of r.keys) next = addObjectKey(next, r.id, r.parameter, value);
    const deformer = next.deformers.find((d) => d.id === r.id);
    if (!deformer) continue;
    const grid = deformer.keyforms;
    for (let i = 0; i < grid.forms.length; i++) {
      const value = formParameterValues(grid, i).get(r.parameter) ?? 0;
      next = setRotationForm(next, r.id, i, {
        angle: raisingAngle(value, r.degreesPerUnit, r.raised),
      });
    }
  }
  return next;
}

/**
 * Adds the eye-blink and lip-sync parameter sets, unless the model has them.
 *
 * @param model - The model.
 * @param used - Parameters the rig uses.
 * @returns The new model.
 */
function addParameterSets(model: Model, used: ReadonlySet<Id>): Model {
  const sets = [...(model.parameterSets ?? [])];
  const blink = ['ParamEyeLOpen', 'ParamEyeROpen'].filter((id) => used.has(id));
  if (blink.length && !sets.some((s) => s.name === 'EyeBlink'))
    sets.push({ name: 'EyeBlink', ids: blink });
  if (used.has('ParamMouthOpenY') && !sets.some((s) => s.name === 'LipSync'))
    sets.push({ name: 'LipSync', ids: ['ParamMouthOpenY'] });
  return { ...model, parameterSets: sets };
}

/** Weight of the body's lean on an arm, forearm or hand pendulum (hair takes 100). */
export const LIMB_INPUT_WEIGHT = 30;
/** Output scale of an arm, forearm or hand pendulum, whose parameters run to 10 and over. */
export const LIMB_OUTPUT_SCALE = 0.5;
/**
 * Output scale of a hair, accessory or tail pendulum, whose parameters run
 * from -1 to 1. A talking avatar swings these by up to eight degrees or so:
 * much more than this and they spend their time stuck at the limit.
 */
export const SWAY_OUTPUT_SCALE = 0.12;
/** Weight of the tail's wag on its pendulum: a playful wag just reaches the limit. */
export const TAIL_WAG_WEIGHT = 30;

/**
 * Adds a pendulum for each rigged hair layer, pushed by the head and body,
 * and for each arm, pushed by the body.
 *
 * @param model - The model.
 * @param used - Parameters the rig uses.
 * @param heights - Height of the art on each sway parameter, in face heights.
 * @returns The new model.
 */
function addPhysics(
  model: Model,
  used: ReadonlySet<Id>,
  heights: ReadonlyMap<Id, number> = new Map(),
): Model {
  /**
   * Output, name, pendulum length, moved by the head, whether positive
   * values swing to the left (a left arm swings out to the left), and the
   * art's usual height in face heights (the length scales from there).
   */
  type Chain = [Id, string, number, boolean, boolean, number?];
  const chains: Chain[] = [
    // Each extra strand group hangs a little longer, so it lags differently.
    ...(
      [
        ['ParamHairFront', 'Hair Front', 8, 0.35],
        ['ParamHairSide', 'Hair Side', 12, 0.8],
        ['ParamHairBack', 'Hair Back', 16, 1.2],
      ] as const
    ).flatMap(([id, name, length, usual]) =>
      [1, 2, 3].map((n): Chain => [
        n === 1 ? id : `${id}${n}`,
        n === 1 ? name : `${name} ${n}`,
        length * (1 + 0.25 * (n - 1)),
        true,
        false,
        usual,
      ]),
    ),
    ['ParamHeadSway', 'Head Accessories', 10, true, false, 0.25],
    // Ears and ahoge are short and springy.
    ['ParamHeadUpright', 'Ears and Ahoge', 6, true, false, 0.2],
    ['ParamBodySway', 'Body Accessories', 14, false, false, 0.6],
    ['ParamTail', 'Tail', 14, false, false],
    ['ParamArmLA', 'Arm L', 10, false, true],
    ['ParamArmRA', 'Arm R', 10, false, false],
    // Forearms and hands hang further from the shoulder, so they trail the arm.
    ['ParamForearmL', 'Forearm L', 13, false, true],
    ['ParamForearmR', 'Forearm R', 13, false, false],
    ['ParamHandL', 'Hand L', 16, false, true],
    ['ParamHandR', 'Hand R', 16, false, false],
  ];
  const physics = model.physics ?? { gravity: [0, 1], wind: [0, 0], settings: [] };
  const settings = [...physics.settings];
  for (const [output, name, base, withHead, leftward, usual] of chains) {
    const height = heights.get(output);
    // A pendulum's period goes with the square root of its length, so scale
    // gently, and within limits.
    const length = usual && height ? base * clamp(Math.sqrt(height / usual), 0.7, 1.6) : base;
    if (!used.has(output) || settings.some((s) => s.outputs.some((o) => o.parameter === output)))
      continue;
    // Arms are heavy and stack (the hand turns with the forearm, the forearm
    // with the arm), so they answer the body far more gently than hair.
    const limb = /^Param(Arm|Forearm|Hand)/.test(output);
    const bodyWeight = withHead ? 40 : limb ? LIMB_INPUT_WEIGHT : 100;
    const setting: PhysicsSetting = {
      id: `Physics${output.replace(/^Param/, '')}`,
      name,
      inputs: [
        { parameter: 'ParamAngleX', type: 'x', weight: 60, reflect: false },
        { parameter: 'ParamAngleZ', type: 'angle', weight: 60, reflect: false },
        { parameter: 'ParamBodyAngleX', type: 'x', weight: bodyWeight, reflect: false },
        { parameter: 'ParamBodyAngleZ', type: 'angle', weight: bodyWeight, reflect: false },
        // The tail also swings to its own wag parameter.
        ...(output === 'ParamTail'
          ? [{ parameter: 'ParamTailWag', type: 'x', weight: TAIL_WAG_WEIGHT, reflect: false }]
          : []),
      ].filter(
        (i) => used.has(i.parameter) && (withHead || !i.parameter.startsWith('ParamAngle')),
      ) as PhysicsSetting['inputs'],
      outputs: [
        {
          parameter: output,
          particle: 1,
          type: 'angle',
          scale: limb ? LIMB_OUTPUT_SCALE : SWAY_OUTPUT_SCALE,
          weight: 100,
          reflect: leftward,
          // Limbs are posed by gestures too: the sway goes on top of the pose.
          ...(limb && { additive: true }),
        },
      ],
      particles: [
        { position: [0, 0], mobility: 1, delay: 1, acceleration: 1, radius: 0 },
        { position: [0, length], mobility: 0.95, delay: 0.85, acceleration: 1.5, radius: length },
      ],
      positionRange: { minimum: -10, default: 0, maximum: 10 },
      angleRange: { minimum: -10, default: 0, maximum: 10 },
    };
    settings.push(setting);
  }
  return { ...model, physics: { ...physics, settings } };
}

/** Expressions the auto-rig adds: name, then parameter, value and blend. */
export const EXPRESSIONS: readonly (readonly [
  string,
  readonly (readonly [Id, number, 'add' | 'multiply'])[],
  // Only added when the rig has this parameter.
  Id?,
])[] = [
  [
    'happy',
    [
      ['ParamEarForm', 0.4, 'add'],
      ['ParamMouthForm', 1, 'add'],
      ['ParamEyeLSmile', 0.6, 'add'],
      ['ParamEyeRSmile', 0.6, 'add'],
      ['ParamBrowLY', 0.3, 'add'],
      ['ParamBrowRY', 0.3, 'add'],
      ['ParamCheek', 0.4, 'add'],
      ['ParamBrowLForm', 0.5, 'add'],
      ['ParamBrowRForm', 0.5, 'add'],
    ],
  ],
  [
    'sad',
    [
      ['ParamEarForm', -0.8, 'add'],
      ['ParamMouthForm', -0.7, 'add'],
      ['ParamBrowLAngle', 0.8, 'add'],
      ['ParamBrowRAngle', 0.8, 'add'],
      ['ParamBrowLY', -0.2, 'add'],
      ['ParamBrowRY', -0.2, 'add'],
      ['ParamEyeLOpen', 0.8, 'multiply'],
      ['ParamEyeROpen', 0.8, 'multiply'],
      ['ParamShoulderY', -3, 'add'],
      ['ParamBrowLX', 0.3, 'add'],
      ['ParamBrowRX', 0.3, 'add'],
    ],
  ],
  [
    'angry',
    [
      ['ParamMouthForm', -0.5, 'add'],
      ['ParamBrowLAngle', -0.9, 'add'],
      ['ParamBrowRAngle', -0.9, 'add'],
      ['ParamBrowLY', -0.4, 'add'],
      ['ParamBrowRY', -0.4, 'add'],
      ['ParamAnger', 1, 'add'],
      ['ParamBrowLX', 0.6, 'add'],
      ['ParamBrowRX', 0.6, 'add'],
      ['ParamBrowLForm', -0.6, 'add'],
      ['ParamBrowRForm', -0.6, 'add'],
    ],
  ],
  [
    'surprised',
    [
      ['ParamEarForm', 1, 'add'],
      ['ParamBrowLY', 1, 'add'],
      ['ParamBrowRY', 1, 'add'],
      ['ParamMouthOpenY', 0.5, 'add'],
      ['ParamEyeLOpen', 1.4, 'multiply'],
      ['ParamEyeROpen', 1.4, 'multiply'],
      ['ParamBrowLForm', 0.8, 'add'],
      ['ParamBrowRForm', 0.8, 'add'],
      ['ParamEyeBallForm', -0.6, 'add'],
    ],
  ],
  [
    'smug',
    [
      ['ParamMouthForm', 0.6, 'add'],
      ['ParamEyeLOpen', 0.7, 'multiply'],
      ['ParamEyeROpen', 0.7, 'multiply'],
      ['ParamBrowLAngle', -0.3, 'add'],
      ['ParamBrowRAngle', -0.3, 'add'],
    ],
  ],
  [
    'embarrassed',
    [
      ['ParamCheek', 1, 'add'],
      ['ParamMouthForm', -0.2, 'add'],
      ['ParamBrowLAngle', 0.5, 'add'],
      ['ParamBrowRAngle', 0.5, 'add'],
      ['ParamEyeLOpen', 0.85, 'multiply'],
      ['ParamEyeROpen', 0.85, 'multiply'],
      ['ParamEyeBallY', -0.4, 'add'],
      ['ParamSweat', 0.6, 'add'],
      ['ParamShoulderY', 3, 'add'],
    ],
  ],
  [
    // One brow up, the other down: puzzled.
    'confused',
    [
      ['ParamBrowLY', 0.6, 'add'],
      ['ParamBrowLAngle', 0.3, 'add'],
      ['ParamBrowRY', -0.3, 'add'],
      ['ParamBrowRAngle', -0.5, 'add'],
      ['ParamMouthForm', -0.3, 'add'],
      ['ParamEyeROpen', 0.85, 'multiply'],
      ['ParamShoulderY', 5, 'add'],
    ],
  ],
  [
    'sleepy',
    [
      ['ParamEarForm', -0.6, 'add'],
      ['ParamEyeLOpen', 0.45, 'multiply'],
      ['ParamEyeROpen', 0.45, 'multiply'],
      ['ParamBrowLY', -0.3, 'add'],
      ['ParamBrowRY', -0.3, 'add'],
      ['ParamBrowLAngle', 0.3, 'add'],
      ['ParamBrowRAngle', 0.3, 'add'],
      ['ParamMouthForm', -0.1, 'add'],
    ],
  ],
  [
    'excited',
    [
      ['ParamEarForm', 0.8, 'add'],
      ['ParamMouthForm', 1, 'add'],
      ['ParamMouthOpenY', 0.4, 'add'],
      ['ParamEyeLOpen', 1.25, 'multiply'],
      ['ParamEyeROpen', 1.25, 'multiply'],
      ['ParamBrowLY', 0.6, 'add'],
      ['ParamBrowRY', 0.6, 'add'],
      ['ParamCheek', 0.3, 'add'],
      ['ParamEyeBallForm', 0.5, 'add'],
    ],
  ],
  [
    // The screen-right eye closes into a smiling arc.
    'wink',
    [
      ['ParamEyeROpen', 0, 'multiply'],
      ['ParamEyeRSmile', 1, 'add'],
      ['ParamBrowRY', -0.2, 'add'],
      ['ParamMouthForm', 0.6, 'add'],
    ],
  ],
  [
    // Eyes shut in happy arcs, mouth open.
    'laughing',
    [
      ['ParamEyeLOpen', 0, 'multiply'],
      ['ParamEyeROpen', 0, 'multiply'],
      ['ParamEyeLSmile', 1, 'add'],
      ['ParamEyeRSmile', 1, 'add'],
      ['ParamMouthForm', 1, 'add'],
      ['ParamMouthOpenY', 0.6, 'add'],
      ['ParamBrowLY', 0.3, 'add'],
      ['ParamBrowRY', 0.3, 'add'],
      ['ParamCheek', 0.5, 'add'],
    ],
  ],
  [
    // Sulking: a frown, puffed pink cheeks, looking away.
    'pout',
    [
      ['ParamMouthForm', -0.6, 'add'],
      ['ParamCheek', 0.4, 'add'],
      ['ParamBrowLAngle', -0.3, 'add'],
      ['ParamBrowRAngle', -0.3, 'add'],
      ['ParamEyeBallX', 0.6, 'add'],
    ],
  ],
  [
    'determined',
    [
      ['ParamBrowLAngle', -0.5, 'add'],
      ['ParamBrowRAngle', -0.5, 'add'],
      ['ParamBrowLY', -0.2, 'add'],
      ['ParamBrowRY', -0.2, 'add'],
      ['ParamEyeLOpen', 0.9, 'multiply'],
      ['ParamEyeROpen', 0.9, 'multiply'],
      ['ParamMouthForm', 0.2, 'add'],
      ['ParamBrowLX', 0.4, 'add'],
      ['ParamBrowRX', 0.4, 'add'],
    ],
  ],
  [
    'nervous',
    [
      ['ParamEarForm', -0.4, 'add'],
      ['ParamSweat', 1, 'add'],
      ['ParamMouthForm', -0.3, 'add'],
      ['ParamBrowLAngle', 0.5, 'add'],
      ['ParamBrowRAngle', 0.5, 'add'],
      ['ParamEyeBallX', 0.4, 'add'],
      ['ParamShoulderY', 4, 'add'],
      ['ParamEyeBallForm', -0.4, 'add'],
    ],
  ],
  [
    'crying',
    [
      ['ParamEarForm', -1, 'add'],
      ['ParamTear', 1, 'add'],
      ['ParamMouthForm', -0.8, 'add'],
      ['ParamBrowLAngle', 0.9, 'add'],
      ['ParamBrowRAngle', 0.9, 'add'],
      ['ParamEyeLOpen', 0.6, 'multiply'],
      ['ParamEyeROpen', 0.6, 'multiply'],
    ],
    'ParamTear',
  ],
  [
    // Worried for someone: inner brow ends up and drawn together.
    'concerned',
    [
      ['ParamEarForm', -0.5, 'add'],
      ['ParamBrowLAngle', 0.6, 'add'],
      ['ParamBrowRAngle', 0.6, 'add'],
      ['ParamBrowLX', 0.3, 'add'],
      ['ParamBrowRX', 0.3, 'add'],
      ['ParamMouthForm', -0.3, 'add'],
      ['ParamEyeLOpen', 0.95, 'multiply'],
      ['ParamEyeROpen', 0.95, 'multiply'],
    ],
  ],
  [
    // Interested: one brow up, eyes a little wide, head tilted.
    'curious',
    [
      ['ParamEarForm', 0.7, 'add'],
      ['ParamBrowLY', 0.5, 'add'],
      ['ParamBrowLForm', 0.4, 'add'],
      ['ParamEyeLOpen', 1.15, 'multiply'],
      ['ParamEyeROpen', 1.15, 'multiply'],
      ['ParamEyeBallForm', 0.2, 'add'],
      ['ParamMouthForm', 0.2, 'add'],
      ['ParamAngleZ', 8, 'add'],
    ],
  ],
  [
    // Concentrating: brows low and together, eyes narrowed.
    'focused',
    [
      ['ParamBrowLX', 0.4, 'add'],
      ['ParamBrowRX', 0.4, 'add'],
      ['ParamBrowLY', -0.2, 'add'],
      ['ParamBrowRY', -0.2, 'add'],
      ['ParamBrowLAngle', -0.2, 'add'],
      ['ParamBrowRAngle', -0.2, 'add'],
      ['ParamEyeLOpen', 0.85, 'multiply'],
      ['ParamEyeROpen', 0.85, 'multiply'],
      ['ParamEyeBallForm', -0.2, 'add'],
    ],
  ],
  [
    'scared',
    [
      ['ParamEarForm', -1, 'add'],
      ['ParamBrowLY', 0.7, 'add'],
      ['ParamBrowRY', 0.7, 'add'],
      ['ParamBrowLAngle', 0.8, 'add'],
      ['ParamBrowRAngle', 0.8, 'add'],
      ['ParamBrowLX', 0.4, 'add'],
      ['ParamBrowRX', 0.4, 'add'],
      ['ParamEyeLOpen', 1.3, 'multiply'],
      ['ParamEyeROpen', 1.3, 'multiply'],
      ['ParamEyeBallForm', -0.6, 'add'],
      ['ParamMouthForm', -0.6, 'add'],
      ['ParamMouthOpenY', 0.3, 'add'],
      ['ParamShoulderY', 6, 'add'],
      ['ParamSweat', 0.5, 'add'],
    ],
  ],
  [
    // Half-lidded, looking away, slumped.
    'bored',
    [
      ['ParamEarForm', -0.5, 'add'],
      ['ParamEyeLOpen', 0.6, 'multiply'],
      ['ParamEyeROpen', 0.6, 'multiply'],
      ['ParamBrowLY', -0.2, 'add'],
      ['ParamBrowRY', -0.2, 'add'],
      ['ParamMouthForm', -0.2, 'add'],
      ['ParamEyeBallX', -0.5, 'add'],
      ['ParamShoulderY', -3, 'add'],
    ],
  ],
];

/** Fade in and out times of the expressions the auto-rig adds, in seconds. */
const EXPRESSION_FADE = 0.4;

/**
 * Whether an expression is one the auto-rig made and nobody has changed since:
 * it has the fades the auto-rig gives, and every value it sets is one from the
 * built-in expression of that name. Such an expression is rebuilt on a re-rig.
 *
 * @param expression - The expression.
 * @param values - The built-in expression's parameter, value and blend triples.
 * @returns True when the expression is untouched.
 */
export function isAutoExpression(
  expression: Expression,
  values: readonly (readonly [Id, number, 'add' | 'multiply'])[],
): boolean {
  if (expression.fadeIn !== EXPRESSION_FADE || expression.fadeOut !== EXPRESSION_FADE) return false;
  return expression.parameters.every((p) =>
    values.some(([id, value, blend]) => id === p.id && value === p.value && blend === p.blend),
  );
}

/**
 * Adds the standard expressions, using only the parameters the rig has. A
 * built-in expression left as the auto-rig made it is rebuilt for this rig, or
 * removed when the rig no longer has what it needs; one the user has changed,
 * or any other expression, is kept as it is.
 *
 * @param model - The model.
 * @param used - Parameters the rig uses.
 * @returns The new model.
 */
function addExpressions(model: Model, used: ReadonlySet<Id>): Model {
  const expressions = [...(model.expressions ?? [])];
  for (const [name, values, requires] of EXPRESSIONS) {
    const at = expressions.findIndex((e) => e.name.toLowerCase() === name);
    const old = expressions[at];
    if (old && !isAutoExpression(old, values)) continue;
    const parameters = values
      .filter(([id]) => used.has(id))
      .map(([id, value, blend]) => ({ id, value, blend }));
    const fresh: Expression | null =
      parameters.length === 0 || (requires && !used.has(requires))
        ? null
        : {
            name: old?.name ?? name,
            fadeIn: EXPRESSION_FADE,
            fadeOut: EXPRESSION_FADE,
            parameters,
          };
    if (old && fresh) expressions[at] = fresh;
    else if (old) expressions.splice(at, 1);
    else if (fresh) expressions.push(fresh);
  }
  return { ...model, expressions };
}

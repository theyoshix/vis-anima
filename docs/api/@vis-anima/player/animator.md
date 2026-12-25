[Vis Anima API](../../README.md) / [@vis-anima/player](README.md) / animator

# animator

The animator owns a model's parameter values. Each frame it builds them in
layers, later layers on top of earlier ones:

1. base: values set by commands, with eased transitions;
2. motions: authored animations such as a wave, fading in and out;
3. expression: the current facial expression, cross-faded on change;
4. gestures and liveliness: built-in nods and tilts, ambient drift and eye
   movement, and posture for the conversational state, all added on top;
5. lip-sync: mouth opening from audio or text, or chatter while talking
   with neither;
6. physics: hair and accessories swinging in response to the above;
7. idle: breathing and blinking.

It also gives part opacities for motions and part switching. It has no
browser dependencies.

## Classes

### Animator

Defined in: [packages/player/src/animator.ts:196](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L196)

Holds and animates a model's parameter values.

#### Constructors

##### Constructor

```ts
new Animator(model, options?): Animator;
```

Defined in: [packages/player/src/animator.ts:250](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L250)

Creates an animator with every parameter at its default.

###### Parameters

###### model

  \| [`AnimatorModel`](#animatormodel)
  \| readonly [`ParameterDef`](../core/model.md#parameterdef)[]

The model, or just its parameter list.

###### options?

[`AnimatorOptions`](#animatoroptions) = `{}`

Idle and randomness options.

###### Returns

[`Animator`](#animator)

#### Properties

##### chatter

```ts
chatter: boolean;
```

Defined in: [packages/player/src/animator.ts:207](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L207)

When true, the mouth babbles while the state is `talking` and nothing
else (audio, text speech) is driving it, so an app that only sets the
state still gets a talking avatar.

##### idle

```ts
idle: boolean;
```

Defined in: [packages/player/src/animator.ts:201](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L201)

When true, breathing, blinking, drift, eye movement and the state's
posture are layered over the set values. Gestures play either way.

#### Accessors

##### expressionNames

###### Get Signature

```ts
get expressionNames(): string[];
```

Defined in: [packages/player/src/animator.ts:287](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L287)

Names of the model's expressions.

###### Returns

`string`[]

Expression names.

##### motionNames

###### Get Signature

```ts
get motionNames(): string[];
```

Defined in: [packages/player/src/animator.ts:305](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L305)

Names of the model's motions.

###### Returns

`string`[]

Motion names.

##### parameterIds

###### Get Signature

```ts
get parameterIds(): string[];
```

Defined in: [packages/player/src/animator.ts:296](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L296)

Ids of the model's parameters.

###### Returns

`string`[]

Parameter ids.

##### state

###### Get Signature

```ts
get state(): AvatarState;
```

Defined in: [packages/player/src/animator.ts:314](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L314)

The conversational state.

###### Returns

[`AvatarState`](index.md#avatarstate)

The state most recently set; `idle` at first.

#### Methods

##### apply()

```ts
apply(command): boolean;
```

Defined in: [packages/player/src/animator.ts:455](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L455)

Applies a bridge command.

###### Parameters

###### command

[`BridgeCommand`](index.md#bridgecommand)

The validated command.

###### Returns

`boolean`

False when the model has nothing to act on, such as an
  expression or motion it does not have.

##### partOpacity()

```ts
partOpacity(part): number;
```

Defined in: [packages/player/src/animator.ts:420](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L420)

Gets a part's opacity multiplier from motions and part switching, as of the last update.

###### Parameters

###### part

`string`

Part id.

###### Returns

`number`

From 0 to 1.

##### playMotion()

```ts
playMotion(name, loop?): boolean;
```

Defined in: [packages/player/src/animator.ts:373](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L373)

Plays a named motion, fading out any motion already playing. When the
model has no motion of that name, plays the built-in gesture of that name
(such as `nod`) instead, on top of whatever is playing.

###### Parameters

###### name

`string`

Motion name, `group:name`, a group name (plays its first motion), or a gesture.

###### loop?

`boolean`

Overrides the motion's own looping. Gestures never loop.

###### Returns

`boolean`

False when there is no such motion or gesture.

##### setExpression()

```ts
setExpression(
   name, 
   durationMs?, 
   intensity?
): boolean;
```

Defined in: [packages/player/src/animator.ts:338](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L338)

Switches to a named expression.

###### Parameters

###### name

`string`

Expression name; `neutral` (or an empty string, or a word
  such as `calm` the model has no expression for) clears the expression. A name the model lacks falls back to a synonym it has
  (`concerned` to `worried` or `sad`), see `EXPRESSION_SYNONYMS`.

###### durationMs?

`number`

Cross-fade time; omitted uses the expression's own fades.

###### intensity?

`number` = `1`

Strength from 0 to 1; defaults to 1.

###### Returns

`boolean`

False when the model has no expression of that name or a synonym.

##### setLipSync()

```ts
setLipSync(open): void;
```

Defined in: [packages/player/src/animator.ts:410](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L410)

Drives the mouth from lip-sync, overriding motions and expressions.

###### Parameters

###### open

`number` \| `null`

How open the mouth is, from 0 to 1, or null to hand the mouth back.

###### Returns

`void`

##### setParameter()

```ts
setParameter(
   id, 
   value, 
   durationMs?
): void;
```

Defined in: [packages/player/src/animator.ts:431](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L431)

Sets a parameter, optionally easing to it.

###### Parameters

###### id

`string`

Parameter id. Unknown ids are ignored.

###### value

`number`

Target value; constrained to the parameter's range.

###### durationMs?

`number` = `0`

Ease time; 0 for instant.

###### Returns

`void`

##### setState()

```ts
setState(state): void;
```

Defined in: [packages/player/src/animator.ts:324](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L324)

Changes the conversational state, which sets the posture, gaze and how
lively the idle movement is. Cross-fades over about half a second.

###### Parameters

###### state

[`AvatarState`](index.md#avatarstate)

The new state.

###### Returns

`void`

##### showPart()

```ts
showPart(part): boolean;
```

Defined in: [packages/player/src/animator.ts:401](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L401)

Shows a part from a part switching group, hiding the others in its group.

###### Parameters

###### part

`string`

Part id.

###### Returns

`boolean`

False when the part is in no group.

##### stopMotions()

```ts
stopMotions(): void;
```

Defined in: [packages/player/src/animator.ts:391](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L391)

Fades out every playing motion.

###### Returns

`void`

##### update()

```ts
update(timeMs): void;
```

Defined in: [packages/player/src/animator.ts:488](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L488)

Advances to a point in time and computes the current values.

###### Parameters

###### timeMs

`number`

Current time in milliseconds (any steadily increasing clock).

###### Returns

`void`

##### valueOf()

```ts
valueOf(id): number;
```

Defined in: [packages/player/src/animator.ts:588](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L588)

Gets a parameter's current value, as of the last [Animator.update](#update).

###### Parameters

###### id

`string`

Parameter id.

###### Returns

`number`

The value, or 0 for an unknown parameter.

## Interfaces

### AnimatorOptions

Defined in: [packages/player/src/animator.ts:186](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L186)

Options for [Animator](#animator).

#### Properties

##### chatter?

```ts
chatter?: boolean;
```

Defined in: [packages/player/src/animator.ts:192](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L192)

Whether the mouth babbles while `talking` with no lip-sync. Defaults to true.

##### idle?

```ts
idle?: boolean;
```

Defined in: [packages/player/src/animator.ts:188](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L188)

Whether idle movement (breathing, blinking, drift, eye movement) starts enabled. Defaults to true.

##### random?

```ts
random?: () => number;
```

Defined in: [packages/player/src/animator.ts:190](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L190)

Random number source from 0 to 1, replaceable for tests. Defaults to `Math.random`.

###### Returns

`number`

## Type Aliases

### AnimatorModel

```ts
type AnimatorModel = Pick<Model, "parameters"> & Partial<Pick<Model, 
  | "expressions"
  | "motions"
  | "physics"
  | "partSwitching"
| "parameterSets">>;
```

Defined in: [packages/player/src/animator.ts:138](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L138)

The parts of a model the animator uses. Only `parameters` is required.

## Variables

### BLINK\_DURATION\_MS

```ts
const BLINK_DURATION_MS: 220 = 220;
```

Defined in: [packages/player/src/animator.ts:123](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L123)

Length of one blink, in milliseconds.

***

### BOTH\_EARS\_CHANCE

```ts
const BOTH_EARS_CHANCE: 0.3 = 0.3;
```

Defined in: [packages/player/src/animator.ts:167](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L167)

Chance that both ears twitch together.

***

### BREATH\_PERIOD\_MS

```ts
const BREATH_PERIOD_MS: 3500 = 3500;
```

Defined in: [packages/player/src/animator.ts:102](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L102)

Length of one breath, in milliseconds.

***

### DOUBLE\_BLINK\_CHANCE

```ts
const DOUBLE_BLINK_CHANCE: 0.15 = 0.15;
```

Defined in: [packages/player/src/animator.ts:151](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L151)

Chance that a blink is followed by a second one.

***

### EAR\_PARAMETERS

```ts
const EAR_PARAMETERS: readonly Id[];
```

Defined in: [packages/player/src/animator.ts:156](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L156)

Ear twitch parameters (animal ears), left and right, from 0 (rest) to 1.

***

### EAR\_TWITCH\_MS

```ts
const EAR_TWITCH_MS: 280 = 280;
```

Defined in: [packages/player/src/animator.ts:158](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L158)

How long an ear twitch takes, in milliseconds.

***

### EAR\_TWITCH\_PERIOD

```ts
const EAR_TWITCH_PERIOD: Readonly<Record<AvatarState, number>>;
```

Defined in: [packages/player/src/animator.ts:160](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L160)

Average seconds between idle ear twitches, by state: perkier when listening.

***

### EXPRESSION\_BLINK\_CHANCE

```ts
const EXPRESSION_BLINK_CHANCE: 0.5 = 0.5;
```

Defined in: [packages/player/src/animator.ts:149](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L149)

Chance that changing expression brings a blink, as faces often change around one.

***

### EYE\_BLINK\_SET

```ts
const EYE_BLINK_SET: "EyeBlink" = 'EyeBlink';
```

Defined in: [packages/player/src/animator.ts:142](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L142)

Name of the parameter set listing the eyelid parameters that blinking closes.

***

### GAZE\_BLINK\_GAP\_MS

```ts
const GAZE_BLINK_GAP_MS: 600 = 600;
```

Defined in: [packages/player/src/animator.ts:153](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L153)

A glance never brings a blink within this many milliseconds of another.

***

### IDLE\_WAG

```ts
const IDLE_WAG: 0.35 = 0.35;
```

Defined in: [packages/player/src/animator.ts:179](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L179)

How far a contented tail wags, in half-ranges of `ParamTailWag`.

***

### IDLE\_WAG\_HZ

```ts
const IDLE_WAG_HZ: 1.3 = 1.3;
```

Defined in: [packages/player/src/animator.ts:181](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L181)

Wags per second of a contented tail.

***

### LIP\_SYNC\_SET

```ts
const LIP_SYNC_SET: "LipSync" = 'LipSync';
```

Defined in: [packages/player/src/animator.ts:144](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L144)

Name of the parameter set listing the mouth parameters lip-sync opens.

***

### LOOK\_DURATION\_MS

```ts
const LOOK_DURATION_MS: 250 = 250;
```

Defined in: [packages/player/src/animator.ts:100](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L100)

How long `look_at` takes to turn, in milliseconds.

***

### STANDARD\_PARAMETERS

```ts
const STANDARD_PARAMETERS: object;
```

Defined in: [packages/player/src/animator.ts:44](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L44)

Conventional parameter ids that commands and idle behaviour drive.

#### Type Declaration

##### angleX

```ts
readonly angleX: "ParamAngleX" = 'ParamAngleX';
```

Head turn left/right.

##### angleY

```ts
readonly angleY: "ParamAngleY" = 'ParamAngleY';
```

Head tilt up/down.

##### angleZ

```ts
readonly angleZ: "ParamAngleZ" = 'ParamAngleZ';
```

Head roll.

##### armL

```ts
readonly armL: "ParamArmLA" = 'ParamArmLA';
```

The arm on the left of the screen, swinging out (above 0) or in.

##### armR

```ts
readonly armR: "ParamArmRA" = 'ParamArmRA';
```

The arm on the right of the screen, swinging out (above 0) or in.

##### bodyAngleX

```ts
readonly bodyAngleX: "ParamBodyAngleX" = 'ParamBodyAngleX';
```

Body turn left/right.

##### bodyAngleY

```ts
readonly bodyAngleY: "ParamBodyAngleY" = 'ParamBodyAngleY';
```

Body lean forwards/back (or up/down).

##### bodyAngleZ

```ts
readonly bodyAngleZ: "ParamBodyAngleZ" = 'ParamBodyAngleZ';
```

Body roll.

##### breath

```ts
readonly breath: "ParamBreath" = 'ParamBreath';
```

Breathing cycle.

##### browLY

```ts
readonly browLY: "ParamBrowLY" = 'ParamBrowLY';
```

Left brow height.

##### browRY

```ts
readonly browRY: "ParamBrowRY" = 'ParamBrowRY';
```

Right brow height.

##### earForm

```ts
readonly earForm: "ParamEarForm" = 'ParamEarForm';
```

Animal ears drooping (below 0) or pricked up (above 0).

##### earL

```ts
readonly earL: "ParamEarL" = 'ParamEarL';
```

Left animal ear twitch.

##### earR

```ts
readonly earR: "ParamEarR" = 'ParamEarR';
```

Right animal ear twitch.

##### eyeBallX

```ts
readonly eyeBallX: "ParamEyeBallX" = 'ParamEyeBallX';
```

Eyes left/right.

##### eyeBallY

```ts
readonly eyeBallY: "ParamEyeBallY" = 'ParamEyeBallY';
```

Eyes up/down.

##### eyeLOpen

```ts
readonly eyeLOpen: "ParamEyeLOpen" = 'ParamEyeLOpen';
```

Left eye openness.

##### eyeROpen

```ts
readonly eyeROpen: "ParamEyeROpen" = 'ParamEyeROpen';
```

Right eye openness.

##### forearmL

```ts
readonly forearmL: "ParamForearmL" = 'ParamForearmL';
```

The left forearm, bending out and up at the elbow (above 0) or in.

##### forearmR

```ts
readonly forearmR: "ParamForearmR" = 'ParamForearmR';
```

The right forearm, bending out and up at the elbow (above 0) or in.

##### handL

```ts
readonly handL: "ParamHandL" = 'ParamHandL';
```

The left hand, turning out at the wrist (above 0) or in.

##### handR

```ts
readonly handR: "ParamHandR" = 'ParamHandR';
```

The right hand, turning out at the wrist (above 0) or in.

##### mouthForm

```ts
readonly mouthForm: "ParamMouthForm" = 'ParamMouthForm';
```

Mouth shape.

##### mouthOpen

```ts
readonly mouthOpen: "ParamMouthOpenY" = 'ParamMouthOpenY';
```

Mouth openness.

##### shoulderY

```ts
readonly shoulderY: "ParamShoulderY" = 'ParamShoulderY';
```

Shoulders up (a shrug) or down.

##### tailWag

```ts
readonly tailWag: "ParamTailWag" = 'ParamTailWag';
```

Tail wag, an input to the tail's physics.

***

### STATE\_BLINK\_SCALE

```ts
const STATE_BLINK_SCALE: Readonly<Record<AvatarState, number>>;
```

Defined in: [packages/player/src/animator.ts:114](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L114)

How the wait between blinks stretches in each state: people blink less
while concentrating and more while talking.

***

### STATE\_BREATH\_MS

```ts
const STATE_BREATH_MS: Readonly<Record<AvatarState, number>>;
```

Defined in: [packages/player/src/animator.ts:104](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L104)

Length of one breath in each state: slower and calmer while listening or thinking.

***

### WAGGING\_EXPRESSIONS

```ts
const WAGGING_EXPRESSIONS: readonly string[];
```

Defined in: [packages/player/src/animator.ts:170](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L170)

Expressions during which a tail wags gently on its own (lower case).

## Functions

### easeInOut()

```ts
function easeInOut(t): number;
```

Defined in: [packages/player/src/animator.ts:733](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L733)

Smoothstep easing.

#### Parameters

##### t

`number`

Progress from 0 to 1.

#### Returns

`number`

Eased progress from 0 to 1.

***

### isParameterList()

```ts
function isParameterList(value): value is readonly ParameterDef[];
```

Defined in: [packages/player/src/animator.ts:721](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/animator.ts#L721)

Tells a bare parameter list from a model.

#### Parameters

##### value

  \| [`AnimatorModel`](#animatormodel)
  \| readonly [`ParameterDef`](../core/model.md#parameterdef)[]

What the animator was given.

#### Returns

`value is readonly ParameterDef[]`

True for a parameter list.

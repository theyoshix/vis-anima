[Vis Anima API](../../README.md) / [@vis-anima/player](README.md) / gestures

# gestures

Built-in gestures: short movements (nod, head shake, tilt, wave…) that
every model can do without authored motions, because they only move the
standard head, body, shoulder, arm, eye and brow parameters. A model's own motion of the
same name takes precedence.

Gestures add offsets on top of whatever else is going on, so a nod while
looking left still looks left. Offsets are in units of half the
parameter's range: 1 moves a -30..30 head angle by 30.

No browser dependencies.

## Classes

### GesturePlayer

Defined in: [packages/player/src/gestures.ts:570](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L570)

Plays built-in gestures, several at once if asked.

#### Constructors

##### Constructor

```ts
new GesturePlayer(): GesturePlayer;
```

###### Returns

[`GesturePlayer`](#gestureplayer)

#### Accessors

##### playing

###### Get Signature

```ts
get playing(): boolean;
```

Defined in: [packages/player/src/gestures.ts:590](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L590)

Whether any gesture is playing.

###### Returns

`boolean`

True while one is.

#### Methods

##### apply()

```ts
apply(time, sink): void;
```

Defined in: [packages/player/src/gestures.ts:600](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L600)

Gives every playing gesture's offsets at a time.

###### Parameters

###### time

`number`

The current time in seconds.

###### sink

[`ChannelSink`](#channelsink)

Receives each offset.

###### Returns

`void`

##### play()

```ts
play(
   name, 
   time, 
   intensity?
): void;
```

Defined in: [packages/player/src/gestures.ts:580](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L580)

Starts a gesture. Starting one that is already playing restarts it.

###### Parameters

###### name

  \| `"nod"`
  \| `"shake"`
  \| `"tilt"`
  \| `"bounce"`
  \| `"sigh"`
  \| `"lean_in"`
  \| `"double_take"`
  \| `"shrug"`
  \| `"bow"`
  \| `"perk"`
  \| `"wag"`
  \| `"wave"`
  \| `"cheer"`
  \| `"open_arms"`

The gesture.

###### time

`number`

The current time in seconds.

###### intensity?

`number` = `1`

Strength multiplier; 1 is the normal size.

###### Returns

`void`

## Interfaces

### ActiveGesture

Defined in: [packages/player/src/gestures.ts:557](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L557)

A gesture being played.

#### Properties

##### intensity

```ts
intensity: number;
```

Defined in: [packages/player/src/gestures.ts:563](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L563)

Strength multiplier.

##### name

```ts
name: 
  | "nod"
  | "shake"
  | "tilt"
  | "bounce"
  | "sigh"
  | "lean_in"
  | "double_take"
  | "shrug"
  | "bow"
  | "perk"
  | "wag"
  | "wave"
  | "cheer"
  | "open_arms";
```

Defined in: [packages/player/src/gestures.ts:559](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L559)

Which gesture.

##### start

```ts
start: number;
```

Defined in: [packages/player/src/gestures.ts:561](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L561)

When it started, in seconds.

***

### GestureShape

Defined in: [packages/player/src/gestures.ts:48](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L48)

A built-in gesture's movement.

#### Properties

##### duration

```ts
duration: number;
```

Defined in: [packages/player/src/gestures.ts:50](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L50)

Length in seconds.

##### tracks

```ts
tracks: Partial<Record<MotionChannel, readonly GestureKey[]>>;
```

Defined in: [packages/player/src/gestures.ts:52](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L52)

Offset keys per channel; each track starts and ends at 0.

## Type Aliases

### ChannelSink

```ts
type ChannelSink = (channel, amount) => void;
```

Defined in: [packages/player/src/gestures.ts:567](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L567)

Receives an offset for a channel, in half-ranges of its parameter.

#### Parameters

##### channel

[`MotionChannel`](#motionchannel)

##### amount

`number`

#### Returns

`void`

***

### GestureKey

```ts
type GestureKey = readonly [time: number, amount: number];
```

Defined in: [packages/player/src/gestures.ts:45](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L45)

A key in a gesture track: seconds from the start, and offset in half-ranges.

***

### MotionChannel

```ts
type MotionChannel = 
  | "angleX"
  | "angleY"
  | "angleZ"
  | "bodyAngleX"
  | "bodyAngleY"
  | "bodyAngleZ"
  | "eyeBallX"
  | "eyeBallY"
  | "eyeLOpen"
  | "eyeROpen"
  | "browLY"
  | "browRY"
  | "shoulderY"
  | "earL"
  | "earR"
  | "earForm"
  | "tailWag"
  | "armL"
  | "armR"
  | "forearmL"
  | "forearmR"
  | "handL"
  | "handR";
```

Defined in: [packages/player/src/gestures.ts:19](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L19)

Parameters a gesture or the liveliness layer can move, by role.

## Variables

### GESTURE\_SHAPES

```ts
const GESTURE_SHAPES: Readonly<Record<GestureName, GestureShape>>;
```

Defined in: [packages/player/src/gestures.ts:87](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L87)

The movement of each built-in gesture.

## Functions

### BOTH()

```ts
function BOTH(part, keys): Partial<Record<MotionChannel, readonly GestureKey[]>>;
```

Defined in: [packages/player/src/gestures.ts:78](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L78)

The same track for both arms (or forearms, or hands), which move
mirror-wise: positive is outwards on each side.

#### Parameters

##### part

`"arm"` \| `"forearm"` \| `"hand"`

Which part of the arm.

##### keys

readonly [`GestureKey`](#gesturekey)[]

The track.

#### Returns

`Partial`\<`Record`\<[`MotionChannel`](#motionchannel), readonly [`GestureKey`](#gesturekey)[]\>\>

Tracks for the left and right one.

***

### BROWS()

```ts
function BROWS(keys): object;
```

Defined in: [packages/player/src/gestures.ts:68](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L68)

The same track for both brows, for gestures that raise or lower them.

#### Parameters

##### keys

readonly [`GestureKey`](#gesturekey)[]

The track.

#### Returns

`object`

Tracks for the left and right brow.

##### browLY

```ts
browLY: readonly GestureKey[] = keys;
```

##### browRY

```ts
browRY: readonly GestureKey[] = keys;
```

***

### EYES()

```ts
function EYES(keys): object;
```

Defined in: [packages/player/src/gestures.ts:61](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L61)

The same track for both eyes, for gestures that widen or narrow them.

#### Parameters

##### keys

readonly [`GestureKey`](#gesturekey)[]

The track.

#### Returns

`object`

Tracks for the left and right eye.

##### eyeLOpen

```ts
eyeLOpen: readonly GestureKey[] = keys;
```

##### eyeROpen

```ts
eyeROpen: readonly GestureKey[] = keys;
```

***

### gestureOffset()

```ts
function gestureOffset(keys, time): number;
```

Defined in: [packages/player/src/gestures.ts:543](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gestures.ts#L543)

Reads a gesture track at a time, easing between keys.

#### Parameters

##### keys

readonly [`GestureKey`](#gesturekey)[]

The track's keys, in time order.

##### time

`number`

Seconds from the gesture's start.

#### Returns

`number`

The offset; 0 outside the track.

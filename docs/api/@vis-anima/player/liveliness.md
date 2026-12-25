[Vis Anima API](../../README.md) / [@vis-anima/player](README.md) / liveliness

# liveliness

Liveliness: the small, never-repeating movement that keeps an avatar from
looking like a statue between commands. The head and body drift, the eyes
dart about, and the posture follows the conversation:

- `idle`: relaxed drift and wandering eyes;
- `listening`: steadier, head slightly tilted, eyes on the viewer, ears up;
- `thinking`: looks up and away, brows raised, little movement;
- `talking`: livelier head movement, plus a bob that follows the voice.

States cross-fade, so switching is never abrupt. Offsets are in half-ranges
of each parameter, like gestures. No browser dependencies; randomness comes
from an injectable source so tests are repeatable.

## Classes

### Liveliness

Defined in: [packages/player/src/liveliness.ts:152](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L152)

Produces the ambient movement for the current state.

#### Constructors

##### Constructor

```ts
new Liveliness(random?): Liveliness;
```

Defined in: [packages/player/src/liveliness.ts:176](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L176)

Creates the layer in the `idle` state.

###### Parameters

###### random?

() => `number`

Random number source from 0 to 1.

###### Returns

[`Liveliness`](#liveliness)

#### Accessors

##### state

###### Get Signature

```ts
get state(): AvatarState;
```

Defined in: [packages/player/src/liveliness.ts:185](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L185)

The current state.

###### Returns

[`AvatarState`](index.md#avatarstate)

The state most recently set.

#### Methods

##### setState()

```ts
setState(state): void;
```

Defined in: [packages/player/src/liveliness.ts:195](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L195)

Changes state; the old state's posture fades out over about half a second.
A state that looks somewhere quite different may bring a blink.

###### Parameters

###### state

[`AvatarState`](index.md#avatarstate)

The new state.

###### Returns

`void`

##### takeBlinkCue()

```ts
takeBlinkCue(): boolean;
```

Defined in: [packages/player/src/liveliness.ts:289](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L289)

Whether a long gaze jump asked for a blink since the last call; asking
clears it.

###### Returns

`boolean`

True once per such jump.

##### update()

```ts
update(
   time, 
   voice, 
   sink
): void;
```

Defined in: [packages/player/src/liveliness.ts:217](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L217)

Gives this frame's offsets.

###### Parameters

###### time

`number`

The current time in seconds.

###### voice

`number`

Mouth opening from speech, 0 to 1 (0 when silent).

###### sink

[`ChannelSink`](gestures.md#channelsink)

Receives each offset.

###### Returns

`void`

## Interfaces

### DriftChannel

Defined in: [packages/player/src/liveliness.ts:140](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L140)

One drifting value: eases from its last target to a new random one.

#### Properties

##### duration

```ts
duration: number;
```

Defined in: [packages/player/src/liveliness.ts:148](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L148)

How long the move takes, in seconds.

##### from

```ts
from: number;
```

Defined in: [packages/player/src/liveliness.ts:142](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L142)

Value it is leaving.

##### start

```ts
start: number;
```

Defined in: [packages/player/src/liveliness.ts:146](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L146)

When it left, in seconds.

##### to

```ts
to: number;
```

Defined in: [packages/player/src/liveliness.ts:144](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L144)

Value it is heading to, from -1 to 1.

***

### StateProfile

Defined in: [packages/player/src/liveliness.ts:21](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L21)

How one state moves.

#### Properties

##### drift

```ts
drift: number;
```

Defined in: [packages/player/src/liveliness.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L23)

Size of the head and body drift, as a multiplier.

##### driftPeriod

```ts
driftPeriod: number;
```

Defined in: [packages/player/src/liveliness.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L25)

Average seconds between drift targets.

##### gaze

```ts
gaze: readonly [number, number];
```

Defined in: [packages/player/src/liveliness.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L29)

Where the eyes rest, from -1 to 1 on each axis.

##### pose

```ts
pose: Partial<Record<MotionChannel, number>>;
```

Defined in: [packages/player/src/liveliness.ts:27](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L27)

Held posture offsets.

##### saccade

```ts
saccade: number;
```

Defined in: [packages/player/src/liveliness.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L31)

How far the eyes dart from the resting point.

##### saccadePeriod

```ts
saccadePeriod: number;
```

Defined in: [packages/player/src/liveliness.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L33)

Average seconds between eye movements.

## Variables

### DRIFT\_SCALE

```ts
const DRIFT_SCALE: Readonly<Partial<Record<MotionChannel, number>>>;
```

Defined in: [packages/player/src/liveliness.ts:68](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L68)

How far each drifting channel moves at a drift of 1, in half-ranges.

***

### GAZE\_BLINK\_CHANCE

```ts
const GAZE_BLINK_CHANCE: 0.6 = 0.6;
```

Defined in: [packages/player/src/liveliness.ts:93](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L93)

Chance that a long gaze jump brings a blink, as people blink when they look away.

***

### GAZE\_BLINK\_DISTANCE

```ts
const GAZE_BLINK_DISTANCE: 0.5 = 0.5;
```

Defined in: [packages/player/src/liveliness.ts:91](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L91)

A gaze jump at least this long (in -1..1 units) may bring a blink with it.

***

### GLANCE\_CHANCE

```ts
const GLANCE_CHANCE: 0.12 = 0.12;
```

Defined in: [packages/player/src/liveliness.ts:95](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L95)

Chance that an idle eye movement is a longer glance away, as at something in the room.

***

### GLANCE\_DISTANCE

```ts
const GLANCE_DISTANCE: readonly [min: number, max: number];
```

Defined in: [packages/player/src/liveliness.ts:97](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L97)

How far a glance away goes, least and most (in -1..1 units).

***

### GLANCE\_SECONDS

```ts
const GLANCE_SECONDS: readonly [min: number, max: number];
```

Defined in: [packages/player/src/liveliness.ts:99](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L99)

How long a glance away lasts, least and most, in seconds.

***

### HEAD\_FOLLOW\_RATE

```ts
const HEAD_FOLLOW_RATE: 3 = 3;
```

Defined in: [packages/player/src/liveliness.ts:103](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L103)

How quickly the head catches up with the eyes, in 1/seconds: much slower than they move.

***

### HEAD\_FOLLOWS\_EYES

```ts
const HEAD_FOLLOWS_EYES: 0.25 = 0.25;
```

Defined in: [packages/player/src/liveliness.ts:101](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L101)

How far the head turns after the eyes, as a fraction of the eyes' offset (in half-ranges).

***

### SACCADE\_RATE

```ts
const SACCADE_RATE: 30 = 30;
```

Defined in: [packages/player/src/liveliness.ts:105](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L105)

How quickly the eyes reach a new target, in 1/seconds.

***

### SPEECH\_BOB

```ts
const SPEECH_BOB: 0.12 = 0.12;
```

Defined in: [packages/player/src/liveliness.ts:85](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L85)

How far the head nods with the voice at full loudness, in half-ranges.

***

### SPEECH\_BROW

```ts
const SPEECH_BROW: 0.25 = 0.25;
```

Defined in: [packages/player/src/liveliness.ts:89](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L89)

How far the brows lift on a stressed syllable, in half-ranges.

***

### STATE\_PROFILES

```ts
const STATE_PROFILES: Readonly<Record<AvatarState, StateProfile>>;
```

Defined in: [packages/player/src/liveliness.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L37)

The movement of each state.

***

### STATE\_RATE

```ts
const STATE_RATE: 2.5 = 2.5;
```

Defined in: [packages/player/src/liveliness.ts:87](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L87)

How quickly states cross-fade, in 1/seconds.

## Functions

### pick()

```ts
function pick(range, t): number;
```

Defined in: [packages/player/src/liveliness.ts:135](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L135)

A value in a range.

#### Parameters

##### range

readonly \[`number`, `number`\]

Least and most.

##### t

`number`

From 0 to 1.

#### Returns

`number`

The value that far along.

***

### sided()

```ts
function sided(profile, side): StateProfile;
```

Defined in: [packages/player/src/liveliness.ts:114](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/liveliness.ts#L114)

A state's movement mirrored to one side.

#### Parameters

##### profile

[`StateProfile`](#stateprofile)

The movement, as for looking right.

##### side

`number`

1 for as it is, -1 for mirrored.

#### Returns

[`StateProfile`](#stateprofile)

The movement for that side.

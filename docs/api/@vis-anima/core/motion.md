[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / motion

# motion

Motion playback: evaluating motion curves at a time, and fading a playing
motion in and out. Times are in seconds.

## Classes

### MotionPlayback

Defined in: [packages/core/src/motion.ts:124](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L124)

A motion being played, with its own start time and fades.

#### Constructors

##### Constructor

```ts
new MotionPlayback(
   motion, 
   startTime, 
   options?
): MotionPlayback;
```

Defined in: [packages/core/src/motion.ts:140](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L140)

Starts playing a motion.

###### Parameters

###### motion

[`Motion`](behaviour.md#motion)

The motion.

###### startTime

`number`

The current time in seconds.

###### options?

[`MotionPlaybackOptions`](#motionplaybackoptions) = `{}`

Looping override.

###### Returns

[`MotionPlayback`](#motionplayback)

#### Properties

##### loop

```ts
readonly loop: boolean;
```

Defined in: [packages/core/src/motion.ts:130](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L130)

Whether the motion repeats.

##### motion

```ts
readonly motion: Motion;
```

Defined in: [packages/core/src/motion.ts:126](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L126)

The motion.

##### startTime

```ts
readonly startTime: number;
```

Defined in: [packages/core/src/motion.ts:128](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L128)

When playback started, in seconds on the caller's clock.

#### Methods

##### isFinished()

```ts
isFinished(time): boolean;
```

Defined in: [packages/core/src/motion.ts:161](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L161)

Checks whether the motion has finished, including its fade out.

###### Parameters

###### time

`number`

The current time in seconds.

###### Returns

`boolean`

True once nothing more will be produced.

##### sample()

```ts
sample(time, sink): void;
```

Defined in: [packages/core/src/motion.ts:172](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L172)

Gives the motion's value for every curve at a time.

###### Parameters

###### time

`number`

The current time in seconds.

###### sink

[`MotionSink`](#motionsink)

Called once per curve with its value and fade weight (0 to 1).

###### Returns

`void`

##### stop()

```ts
stop(time): void;
```

Defined in: [packages/core/src/motion.ts:151](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L151)

Begins fading the motion out, for example because another motion replaces it.

###### Parameters

###### time

`number`

The current time in seconds.

###### Returns

`void`

## Interfaces

### MotionPlaybackOptions

Defined in: [packages/core/src/motion.ts:118](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L118)

Options for [MotionPlayback](#motionplayback).

#### Properties

##### loop?

```ts
loop?: boolean;
```

Defined in: [packages/core/src/motion.ts:120](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L120)

Overrides the motion's own `loop` flag.

## Type Aliases

### MotionSink

```ts
type MotionSink = (target, id, value, weight) => void;
```

Defined in: [packages/core/src/motion.ts:115](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L115)

Receives the values a motion produces each frame.

#### Parameters

##### target

[`MotionTarget`](behaviour.md#motiontarget)

##### id

[`Id`](model.md#id-6)

##### value

`number`

##### weight

`number`

#### Returns

`void`

## Functions

### bezierValueAt()

```ts
function bezierValueAt(
   p0, 
   p1, 
   p2, 
   p3, 
   time
): number;
```

Defined in: [packages/core/src/motion.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L65)

Evaluates a cubic bezier curve whose x axis is time: finds where the curve
reaches `time` and returns the value there. Control point times are kept
within the segment so the curve never runs backwards in time.

#### Parameters

##### p0

[`CurvePoint`](behaviour.md#curvepoint)

Start point.

##### p1

[`CurvePoint`](behaviour.md#curvepoint)

First control point.

##### p2

[`CurvePoint`](behaviour.md#curvepoint)

Second control point.

##### p3

[`CurvePoint`](behaviour.md#curvepoint)

End point.

##### time

`number`

A time from `p0.time` to `p3.time`.

#### Returns

`number`

The value.

***

### cubic()

```ts
function cubic(
   a, 
   b, 
   c, 
   d, 
   t
): number;
```

Defined in: [packages/core/src/motion.ts:98](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L98)

One coordinate of a cubic bezier.

#### Parameters

##### a

`number`

Start.

##### b

`number`

First control.

##### c

`number`

Second control.

##### d

`number`

End.

##### t

`number`

Curve parameter from 0 to 1.

#### Returns

`number`

The coordinate at `t`.

***

### evaluateCurve()

```ts
function evaluateCurve(curve, time): number;
```

Defined in: [packages/core/src/motion.ts:18](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L18)

Evaluates a motion curve.

#### Parameters

##### curve

[`MotionCurve`](behaviour.md#motioncurve)

The curve.

##### time

`number`

Seconds from the start of the motion. Times before the first
  point give its value; times after the last point give the last value.

#### Returns

`number`

The curve's value.

***

### evaluateSegment()

```ts
function evaluateSegment(
   start, 
   segment, 
   time
): number;
```

Defined in: [packages/core/src/motion.ts:36](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L36)

Evaluates one segment at a time inside it.

#### Parameters

##### start

[`CurvePoint`](behaviour.md#curvepoint)

The point the segment starts from.

##### segment

[`CurveSegment`](behaviour.md#curvesegment)

The segment.

##### time

`number`

A time from `start.time` to `segment.end.time`.

#### Returns

`number`

The value.

***

### fadeEase()

```ts
function fadeEase(k): number;
```

Defined in: [packages/core/src/motion.ts:109](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L109)

Sine ease used for all fades.

#### Parameters

##### k

`number`

Progress; clamped to 0..1.

#### Returns

`number`

Eased progress from 0 to 1.

***

### findMotion()

```ts
function findMotion(motions, name): Motion | undefined;
```

Defined in: [packages/core/src/motion.ts:255](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L255)

Finds a motion by name, ignoring case. A `group:name` or bare group name
also matches, the latter picking the group's first motion.

#### Parameters

##### motions

readonly [`Motion`](behaviour.md#motion)[]

The model's motions.

##### name

`string`

Name to look up.

#### Returns

[`Motion`](behaviour.md#motion) \| `undefined`

The motion, or undefined.

***

### longestFadeOut()

```ts
function longestFadeOut(motion): number;
```

Defined in: [packages/core/src/motion.ts:241](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/motion.ts#L241)

Finds the longest fade out of a motion and its curves.

#### Parameters

##### motion

[`Motion`](behaviour.md#motion)

The motion.

#### Returns

`number`

Seconds.

[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / behaviour

# behaviour

Data types for what a model does over time: expressions, motions, physics,
part switching and named parameter sets. These describe authored data
only; the code that plays them lives in the runtime modules.

Times in this file are in seconds.

## Interfaces

### BezierSegment

Defined in: [packages/core/src/behaviour.ts:70](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L70)

A cubic bezier from the previous point to `end`.

#### Properties

##### control1

```ts
control1: CurvePoint;
```

Defined in: [packages/core/src/behaviour.ts:74](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L74)

First control point.

##### control2

```ts
control2: CurvePoint;
```

Defined in: [packages/core/src/behaviour.ts:76](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L76)

Second control point.

##### end

```ts
end: CurvePoint;
```

Defined in: [packages/core/src/behaviour.ts:78](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L78)

End point.

##### type

```ts
type: "bezier";
```

Defined in: [packages/core/src/behaviour.ts:72](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L72)

Discriminator.

***

### CurvePoint

Defined in: [packages/core/src/behaviour.ts:54](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L54)

A point on a motion curve.

#### Properties

##### time

```ts
time: number;
```

Defined in: [packages/core/src/behaviour.ts:56](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L56)

Time in seconds from the start of the motion.

##### value

```ts
value: number;
```

Defined in: [packages/core/src/behaviour.ts:58](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L58)

Value at that time.

***

### Expression

Defined in: [packages/core/src/behaviour.ts:35](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L35)

A named facial expression, such as `happy`.

#### Properties

##### fadeIn

```ts
fadeIn: number;
```

Defined in: [packages/core/src/behaviour.ts:39](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L39)

Seconds to fade in.

##### fadeOut

```ts
fadeOut: number;
```

Defined in: [packages/core/src/behaviour.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L41)

Seconds to fade out.

##### name

```ts
name: string;
```

Defined in: [packages/core/src/behaviour.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L37)

Name used by the `set_expression` command.

##### parameters

```ts
parameters: ExpressionParameter[];
```

Defined in: [packages/core/src/behaviour.ts:43](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L43)

The parameter changes.

***

### ExpressionParameter

Defined in: [packages/core/src/behaviour.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L25)

One parameter change within an expression.

#### Properties

##### blend

```ts
blend: ExpressionBlend;
```

Defined in: [packages/core/src/behaviour.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L31)

How it is combined.

##### id

```ts
id: string;
```

Defined in: [packages/core/src/behaviour.ts:27](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L27)

Parameter id.

##### value

```ts
value: number;
```

Defined in: [packages/core/src/behaviour.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L29)

The value to combine.

***

### InverseSteppedSegment

Defined in: [packages/core/src/behaviour.ts:90](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L90)

Jumps to `end`'s value immediately, then holds it until its time.

#### Properties

##### end

```ts
end: CurvePoint;
```

Defined in: [packages/core/src/behaviour.ts:94](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L94)

End point.

##### type

```ts
type: "inverseStepped";
```

Defined in: [packages/core/src/behaviour.ts:92](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L92)

Discriminator.

***

### LinearSegment

Defined in: [packages/core/src/behaviour.ts:62](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L62)

A straight line from the previous point to `end`.

#### Properties

##### end

```ts
end: CurvePoint;
```

Defined in: [packages/core/src/behaviour.ts:66](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L66)

End point.

##### type

```ts
type: "linear";
```

Defined in: [packages/core/src/behaviour.ts:64](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L64)

Discriminator.

***

### Motion

Defined in: [packages/core/src/behaviour.ts:125](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L125)

A body motion such as a wave or nod.

#### Properties

##### curves

```ts
curves: MotionCurve[];
```

Defined in: [packages/core/src/behaviour.ts:139](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L139)

The animated values.

##### duration

```ts
duration: number;
```

Defined in: [packages/core/src/behaviour.ts:131](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L131)

Length in seconds.

##### events

```ts
events: MotionEvent[];
```

Defined in: [packages/core/src/behaviour.ts:141](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L141)

Markers.

##### fadeIn

```ts
fadeIn: number;
```

Defined in: [packages/core/src/behaviour.ts:135](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L135)

Seconds to fade in.

##### fadeOut

```ts
fadeOut: number;
```

Defined in: [packages/core/src/behaviour.ts:137](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L137)

Seconds to fade out.

##### group

```ts
group: string;
```

Defined in: [packages/core/src/behaviour.ts:129](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L129)

Group the motion belongs to, such as `Idle` or `TapBody`.

##### loop

```ts
loop: boolean;
```

Defined in: [packages/core/src/behaviour.ts:133](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L133)

Whether the motion repeats.

##### name

```ts
name: string;
```

Defined in: [packages/core/src/behaviour.ts:127](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L127)

Name used by the `play_motion` command.

##### sound?

```ts
sound?: string;
```

Defined in: [packages/core/src/behaviour.ts:143](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L143)

Path of a sound to play with the motion, relative to the model file.

***

### MotionCurve

Defined in: [packages/core/src/behaviour.ts:101](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L101)

An animated value over the length of a motion.

#### Properties

##### fadeIn?

```ts
fadeIn?: number;
```

Defined in: [packages/core/src/behaviour.ts:111](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L111)

Seconds to fade this curve in, overriding the motion's fade.

##### fadeOut?

```ts
fadeOut?: number;
```

Defined in: [packages/core/src/behaviour.ts:113](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L113)

Seconds to fade this curve out, overriding the motion's fade.

##### id

```ts
id: string;
```

Defined in: [packages/core/src/behaviour.ts:105](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L105)

Parameter or part id.

##### segments

```ts
segments: CurveSegment[];
```

Defined in: [packages/core/src/behaviour.ts:109](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L109)

Segments following `start`, in time order.

##### start

```ts
start: CurvePoint;
```

Defined in: [packages/core/src/behaviour.ts:107](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L107)

First point.

##### target

```ts
target: MotionTarget;
```

Defined in: [packages/core/src/behaviour.ts:103](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L103)

What the curve animates.

***

### MotionEvent

Defined in: [packages/core/src/behaviour.ts:117](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L117)

A named marker at a time in a motion, for syncing sounds or effects.

#### Properties

##### time

```ts
time: number;
```

Defined in: [packages/core/src/behaviour.ts:119](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L119)

Time in seconds.

##### value

```ts
value: string;
```

Defined in: [packages/core/src/behaviour.ts:121](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L121)

Event text.

***

### ParameterSet

Defined in: [packages/core/src/behaviour.ts:260](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L260)

A named list of parameters with a role, such as `EyeBlink` or `LipSync`.

#### Properties

##### ids

```ts
ids: string[];
```

Defined in: [packages/core/src/behaviour.ts:264](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L264)

Parameter ids.

##### name

```ts
name: string;
```

Defined in: [packages/core/src/behaviour.ts:262](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L262)

Role name.

***

### PartGroup

Defined in: [packages/core/src/behaviour.ts:246](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L246)

Parts of which only one should be visible at a time, such as alternative arm poses.

#### Properties

##### entries

```ts
entries: PartGroupEntry[];
```

Defined in: [packages/core/src/behaviour.ts:248](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L248)

The options.

***

### PartGroupEntry

Defined in: [packages/core/src/behaviour.ts:238](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L238)

One option in a part group, and parts that show and hide with it.

#### Properties

##### linked

```ts
linked: string[];
```

Defined in: [packages/core/src/behaviour.ts:242](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L242)

Parts that follow this part's visibility.

##### part

```ts
part: string;
```

Defined in: [packages/core/src/behaviour.ts:240](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L240)

The part.

***

### PartSwitching

Defined in: [packages/core/src/behaviour.ts:252](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L252)

Part switching setup.

#### Properties

##### fadeTime

```ts
fadeTime: number;
```

Defined in: [packages/core/src/behaviour.ts:254](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L254)

Seconds to cross-fade between options.

##### groups

```ts
groups: PartGroup[];
```

Defined in: [packages/core/src/behaviour.ts:256](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L256)

The groups.

***

### PhysicsInput

Defined in: [packages/core/src/behaviour.ts:150](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L150)

A parameter that pushes a physics chain.

#### Properties

##### parameter

```ts
parameter: string;
```

Defined in: [packages/core/src/behaviour.ts:152](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L152)

Source parameter id.

##### reflect

```ts
reflect: boolean;
```

Defined in: [packages/core/src/behaviour.ts:158](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L158)

Inverts the direction.

##### type

```ts
type: PhysicsComponent;
```

Defined in: [packages/core/src/behaviour.ts:154](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L154)

Which component it drives.

##### weight

```ts
weight: number;
```

Defined in: [packages/core/src/behaviour.ts:156](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L156)

Influence from 0 to 100.

***

### PhysicsOutput

Defined in: [packages/core/src/behaviour.ts:162](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L162)

A parameter that a physics chain drives.

#### Properties

##### additive?

```ts
additive?: boolean;
```

Defined in: [packages/core/src/behaviour.ts:180](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L180)

Adds the swing to the parameter's animated value instead of swinging it
about its default, so a gesture that raises an arm keeps its pose while
the arm still sways. Omitted means false.

##### parameter

```ts
parameter: string;
```

Defined in: [packages/core/src/behaviour.ts:164](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L164)

Destination parameter id.

##### particle

```ts
particle: number;
```

Defined in: [packages/core/src/behaviour.ts:166](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L166)

Index of the chain particle that drives it.

##### reflect

```ts
reflect: boolean;
```

Defined in: [packages/core/src/behaviour.ts:174](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L174)

Inverts the direction.

##### scale

```ts
scale: number;
```

Defined in: [packages/core/src/behaviour.ts:170](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L170)

Multiplier applied to the result.

##### type

```ts
type: PhysicsComponent;
```

Defined in: [packages/core/src/behaviour.ts:168](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L168)

Which component of that particle's motion is read.

##### weight

```ts
weight: number;
```

Defined in: [packages/core/src/behaviour.ts:172](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L172)

Influence from 0 to 100.

***

### PhysicsParticle

Defined in: [packages/core/src/behaviour.ts:184](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L184)

One particle of a pendulum chain.

#### Properties

##### acceleration

```ts
acceleration: number;
```

Defined in: [packages/core/src/behaviour.ts:192](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L192)

Acceleration multiplier.

##### delay

```ts
delay: number;
```

Defined in: [packages/core/src/behaviour.ts:190](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L190)

Time scale of its motion, from 0 to 1; lower values follow more slowly.

##### mobility

```ts
mobility: number;
```

Defined in: [packages/core/src/behaviour.ts:188](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L188)

Share of its speed kept from one step to the next, from 0 (stops at once) to 1 (never slows).

##### position

```ts
position: Vec2;
```

Defined in: [packages/core/src/behaviour.ts:186](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L186)

Rest position relative to the chain's root, in model space (y down).

##### radius

```ts
radius: number;
```

Defined in: [packages/core/src/behaviour.ts:194](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L194)

Distance from the previous particle.

***

### PhysicsRange

Defined in: [packages/core/src/behaviour.ts:198](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L198)

A value range used to normalise physics inputs and outputs.

#### Properties

##### default

```ts
default: number;
```

Defined in: [packages/core/src/behaviour.ts:202](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L202)

Rest value.

##### maximum

```ts
maximum: number;
```

Defined in: [packages/core/src/behaviour.ts:204](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L204)

Highest value.

##### minimum

```ts
minimum: number;
```

Defined in: [packages/core/src/behaviour.ts:200](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L200)

Lowest value.

***

### PhysicsRig

Defined in: [packages/core/src/behaviour.ts:226](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L226)

All physics for a model.

#### Properties

##### fps?

```ts
fps?: number;
```

Defined in: [packages/core/src/behaviour.ts:232](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L232)

Simulation steps per second; omitted means follow the frame rate.

##### gravity

```ts
gravity: Vec2;
```

Defined in: [packages/core/src/behaviour.ts:228](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L228)

The direction particles hang in, in model space with y pointing down; `[0, 1]` is straight down. Its length scales the pull.

##### settings

```ts
settings: PhysicsSetting[];
```

Defined in: [packages/core/src/behaviour.ts:234](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L234)

The chains.

##### wind

```ts
wind: Vec2;
```

Defined in: [packages/core/src/behaviour.ts:230](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L230)

Constant wind, in the same space as `gravity`.

***

### PhysicsSetting

Defined in: [packages/core/src/behaviour.ts:208](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L208)

One pendulum chain, such as a strand of hair.

#### Properties

##### angleRange

```ts
angleRange: PhysicsRange;
```

Defined in: [packages/core/src/behaviour.ts:222](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L222)

Range of the chain's swing angle, in degrees.

##### id

```ts
id: string;
```

Defined in: [packages/core/src/behaviour.ts:210](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L210)

Identifier.

##### inputs

```ts
inputs: PhysicsInput[];
```

Defined in: [packages/core/src/behaviour.ts:214](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L214)

Parameters that push the chain.

##### name

```ts
name: string;
```

Defined in: [packages/core/src/behaviour.ts:212](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L212)

Display name.

##### outputs

```ts
outputs: PhysicsOutput[];
```

Defined in: [packages/core/src/behaviour.ts:216](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L216)

Parameters the chain drives.

##### particles

```ts
particles: PhysicsParticle[];
```

Defined in: [packages/core/src/behaviour.ts:218](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L218)

The chain, root first.

##### positionRange

```ts
positionRange: PhysicsRange;
```

Defined in: [packages/core/src/behaviour.ts:220](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L220)

Range of the chain's sideways movement.

***

### SteppedSegment

Defined in: [packages/core/src/behaviour.ts:82](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L82)

Holds the previous value, then jumps to `end` at its time.

#### Properties

##### end

```ts
end: CurvePoint;
```

Defined in: [packages/core/src/behaviour.ts:86](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L86)

End point.

##### type

```ts
type: "stepped";
```

Defined in: [packages/core/src/behaviour.ts:84](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L84)

Discriminator.

## Type Aliases

### CurveSegment

```ts
type CurveSegment = 
  | LinearSegment
  | BezierSegment
  | SteppedSegment
  | InverseSteppedSegment;
```

Defined in: [packages/core/src/behaviour.ts:98](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L98)

One piece of a motion curve.

***

### ExpressionBlend

```ts
type ExpressionBlend = "add" | "multiply" | "overwrite";
```

Defined in: [packages/core/src/behaviour.ts:16](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L16)

How an expression combines its value with the parameter's current value.

***

### MotionTarget

```ts
type MotionTarget = "parameter" | "partOpacity";
```

Defined in: [packages/core/src/behaviour.ts:47](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L47)

What a motion curve animates.

***

### PhysicsComponent

```ts
type PhysicsComponent = "x" | "y" | "angle";
```

Defined in: [packages/core/src/behaviour.ts:147](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L147)

Which component of a physics input or output is used.

***

### Vec2

```ts
type Vec2 = [x: number, y: number];
```

Defined in: [packages/core/src/behaviour.ts:13](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/behaviour.ts#L13)

An x, y pair.

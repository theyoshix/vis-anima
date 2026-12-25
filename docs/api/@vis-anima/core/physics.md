[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / physics

# physics

Pendulum physics: chains of particles (hair strands, ribbons, earrings)
pushed by parameters such as head angle, and driving other parameters in
turn. The simulation runs at a fixed time step so it behaves the same at
any frame rate. Times are in seconds.

Model: each chain's root particle sits at the input translation. Every other
particle is pulled along gravity (rotated by the input angle, so a head tilt
makes hair swing), keeps `mobility` of its speed per step, moves at a
`delay` time scale, and is held at `radius` from the particle before it.
Outputs read a particle's swing angle (degrees, against its rest direction)
or its sideways offset from rest.

## Classes

### PhysicsSimulation

Defined in: [packages/core/src/physics.ts:44](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L44)

Runs a model's physics rig.

#### Constructors

##### Constructor

```ts
new PhysicsSimulation(rig, parameters): PhysicsSimulation;
```

Defined in: [packages/core/src/physics.ts:57](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L57)

Creates the simulation with every chain at rest.

###### Parameters

###### rig

[`PhysicsRig`](behaviour.md#physicsrig)

The physics rig.

###### parameters

readonly [`ParameterDef`](model.md#parameterdef)[]

The model's parameters, for ranges.

###### Returns

[`PhysicsSimulation`](#physicssimulation)

#### Methods

##### particles()

```ts
particles(index): readonly ParticleState[];
```

Defined in: [packages/core/src/physics.ts:82](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L82)

Particle states of a chain, for drawing debug overlays.

###### Parameters

###### index

`number`

Chain index in `rig.settings`.

###### Returns

readonly [`ParticleState`](#particlestate)[]

The particles, root first, or an empty list.

##### reset()

```ts
reset(): void;
```

Defined in: [packages/core/src/physics.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L65)

Puts every chain back at rest.

###### Returns

`void`

##### update()

```ts
update(
   elapsed, 
   get, 
   set
): void;
```

Defined in: [packages/core/src/physics.ts:93](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L93)

Advances the simulation and writes its outputs.

###### Parameters

###### elapsed

`number`

Seconds since the last update.

###### get

(`id`) => `number`

Reads a parameter's current value.

###### set

(`id`, `value`) => `void`

Writes a parameter's new value.

###### Returns

`void`

## Interfaces

### ChainInput

Defined in: [packages/core/src/physics.ts:215](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L215)

Combined effect of a chain's inputs.

#### Properties

##### angle

```ts
angle: number;
```

Defined in: [packages/core/src/physics.ts:221](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L221)

Rotation in degrees.

##### x

```ts
x: number;
```

Defined in: [packages/core/src/physics.ts:217](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L217)

Root offset along x.

##### y

```ts
y: number;
```

Defined in: [packages/core/src/physics.ts:219](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L219)

Root offset along y.

***

### ChainState

Defined in: [packages/core/src/physics.ts:36](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L36)

Moving state of one chain.

#### Properties

##### particles

```ts
particles: ParticleState[];
```

Defined in: [packages/core/src/physics.ts:40](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L40)

Particle states, root first.

##### setting

```ts
setting: PhysicsSetting;
```

Defined in: [packages/core/src/physics.ts:38](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L38)

The chain's settings.

***

### ParticleState

Defined in: [packages/core/src/physics.ts:28](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L28)

Moving state of one particle.

#### Properties

##### position

```ts
position: Vec2;
```

Defined in: [packages/core/src/physics.ts:30](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L30)

Current position.

##### velocity

```ts
velocity: Vec2;
```

Defined in: [packages/core/src/physics.ts:32](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L32)

Current velocity per second.

## Variables

### PHYSICS\_DEFAULT\_FPS

```ts
const PHYSICS_DEFAULT_FPS: 60 = 60;
```

Defined in: [packages/core/src/physics.ts:21](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L21)

Default simulation rate when the rig does not set one.

***

### PHYSICS\_GRAVITY\_SCALE

```ts
const PHYSICS_GRAVITY_SCALE: 100 = 100;
```

Defined in: [packages/core/src/physics.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L23)

Acceleration, in model units per second squared, for a gravity vector of length 1.

***

### PHYSICS\_MAX\_GAP

```ts
const PHYSICS_MAX_GAP: 0.25 = 0.25;
```

Defined in: [packages/core/src/physics.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L25)

Longest gap simulated in one update; longer pauses (a background tab) are skipped.

## Functions

### clamp01()

```ts
function clamp01(v): number;
```

Defined in: [packages/core/src/physics.ts:282](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L282)

Clamps to 0..1.

#### Parameters

##### v

`number`

Any number.

#### Returns

`number`

The clamped number.

***

### inputAmount()

```ts
function inputAmount(input, n): number;
```

Defined in: [packages/core/src/physics.ts:248](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L248)

Applies an input's weight and reflection.

#### Parameters

##### input

[`PhysicsInput`](behaviour.md#physicsinput)

The input.

##### n

`number`

The parameter, normalised to -1..1.

#### Returns

`number`

The weighted amount.

***

### readInputs()

```ts
function readInputs(setting, normalized): ChainInput;
```

Defined in: [packages/core/src/physics.ts:231](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L231)

Sums a chain's inputs, mapping each from -1..1 onto the chain's ranges.

#### Parameters

##### setting

[`PhysicsSetting`](behaviour.md#physicssetting)

The chain.

##### normalized

(`id`) => `number`

Reads a parameter as -1..1 around its default.

#### Returns

[`ChainInput`](#chaininput)

Root offset and rotation.

***

### scaleToRange()

```ts
function scaleToRange(n, range): number;
```

Defined in: [packages/core/src/physics.ts:259](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L259)

Maps -1..1 onto a range around its default.

#### Parameters

##### n

`number`

Normalised amount.

##### range

[`PhysicsRange`](behaviour.md#physicsrange)

The range.

#### Returns

`number`

The value, relative to the range's default.

***

### signedAngle()

```ts
function signedAngle(from, to): number;
```

Defined in: [packages/core/src/physics.ts:270](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/physics.ts#L270)

Measures the angle from one direction to another.

#### Parameters

##### from

[`Vec2`](behaviour.md#vec2)

Starting direction.

##### to

[`Vec2`](behaviour.md#vec2)

Ending direction.

#### Returns

`number`

Degrees from -180 to 180; positive is clockwise on screen (y down).

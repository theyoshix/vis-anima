[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / pose

# pose

Posing: turning parameter values into final mesh vertices, opacity, tint and
draw order, ready for a renderer.

Each deformer becomes a function that maps points from its own space into
canvas units. Deformers are evaluated parents first, so a child's lattice or
pivot is placed by its parent before the child moves its own contents.

## Interfaces

### BlendedRotation

Defined in: [packages/core/src/pose.ts:311](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L311)

Blended transform of a rotation deformer.

#### Properties

##### angle

```ts
angle: number;
```

Defined in: [packages/core/src/pose.ts:317](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L317)

Rotation in degrees.

##### baseAngle

```ts
baseAngle: number;
```

Defined in: [packages/core/src/pose.ts:327](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L327)

Angle the children were authored at.

##### flipX

```ts
flipX: boolean;
```

Defined in: [packages/core/src/pose.ts:323](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L323)

Horizontal mirror.

##### flipY

```ts
flipY: boolean;
```

Defined in: [packages/core/src/pose.ts:325](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L325)

Vertical mirror.

##### opacity

```ts
opacity: number;
```

Defined in: [packages/core/src/pose.ts:321](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L321)

Opacity.

##### originX

```ts
originX: number;
```

Defined in: [packages/core/src/pose.ts:313](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L313)

Pivot x in the parent's space.

##### originY

```ts
originY: number;
```

Defined in: [packages/core/src/pose.ts:315](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L315)

Pivot y in the parent's space.

##### scale

```ts
scale: number;
```

Defined in: [packages/core/src/pose.ts:319](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L319)

Uniform scale.

***

### EvaluateOptions

Defined in: [packages/core/src/pose.ts:66](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L66)

Extra inputs to [PoseEvaluator.evaluate](#evaluate).

#### Properties

##### partOpacity?

```ts
partOpacity?: (id) => number;
```

Defined in: [packages/core/src/pose.ts:71](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L71)

Opacity multiplier for a part, from motions or part switching. It applies
to the part's meshes and to its child parts. Omitted means 1 for every part.

###### Parameters

###### id

`string`

###### Returns

`number`

***

### Pose

Defined in: [packages/core/src/pose.ts:46](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L46)

A posed model.

#### Properties

##### byId

```ts
byId: Map<string, PosedMesh>;
```

Defined in: [packages/core/src/pose.ts:50](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L50)

Posed meshes by id, including ones not drawn (hidden or fully transparent), for masking.

##### meshes

```ts
meshes: PosedMesh[];
```

Defined in: [packages/core/src/pose.ts:48](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L48)

Visible meshes, back to front.

***

### PosedDeformer

Defined in: [packages/core/src/pose.ts:120](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L120)

State of one deformer after posing.

#### Properties

##### affine?

```ts
affine?: boolean;
```

Defined in: [packages/core/src/pose.ts:132](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L132)

True when the transform is affine (every rotation deformer): child
rotation deformers then compose with it exactly. Omitted means false
(warp deformers bend space).

##### color

```ts
color: KeyformColor;
```

Defined in: [packages/core/src/pose.ts:126](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L126)

Accumulated tint.

##### opacity

```ts
opacity: number;
```

Defined in: [packages/core/src/pose.ts:124](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L124)

Accumulated opacity.

##### transform

```ts
transform: PointTransform;
```

Defined in: [packages/core/src/pose.ts:122](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L122)

Maps the deformer's child space into canvas units.

***

### PosedMesh

Defined in: [packages/core/src/pose.ts:30](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L30)

One mesh, posed and ready to draw.

#### Properties

##### drawOrder

```ts
drawOrder: number;
```

Defined in: [packages/core/src/pose.ts:38](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L38)

Blended draw order.

##### mesh

```ts
mesh: ArtMesh;
```

Defined in: [packages/core/src/pose.ts:32](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L32)

The source mesh (UVs, indices, texture, blend mode, masks).

##### multiply

```ts
multiply: Rgb;
```

Defined in: [packages/core/src/pose.ts:40](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L40)

Final multiply tint.

##### opacity

```ts
opacity: number;
```

Defined in: [packages/core/src/pose.ts:36](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L36)

Final opacity from 0 to 1, including parent deformers.

##### positions

```ts
positions: Float32Array;
```

Defined in: [packages/core/src/pose.ts:34](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L34)

Vertex positions as x, y pairs in canvas units.

##### screen

```ts
screen: Rgb;
```

Defined in: [packages/core/src/pose.ts:42](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L42)

Final screen tint.

***

### PoseEvaluator

Defined in: [packages/core/src/pose.ts:54](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L54)

Evaluates poses for one model, reusing its buffers between frames.

#### Methods

##### evaluate()

```ts
evaluate(valueOf, options?): Pose;
```

Defined in: [packages/core/src/pose.ts:62](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L62)

Poses the model.

###### Parameters

###### valueOf

(`id`) => `number`

Current value of a parameter by id.

###### options?

[`EvaluateOptions`](#evaluateoptions)

Optional part opacity overrides.

###### Returns

[`Pose`](#pose)

The pose. Its arrays are reused by the next call.

***

### Tintable

Defined in: [packages/core/src/pose.ts:493](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L493)

A keyform that may carry a colour tint.

#### Properties

##### color?

```ts
color?: KeyformColor;
```

Defined in: [packages/core/src/pose.ts:495](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L495)

The tint, when there is one.

## Type Aliases

### PointTransform

```ts
type PointTransform = (x, y) => [number, number];
```

Defined in: [packages/core/src/pose.ts:27](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L27)

Maps a point from one space into canvas units.

#### Parameters

##### x

`number`

##### y

`number`

#### Returns

\[`number`, `number`\]

## Variables

### IDENTITY

```ts
const IDENTITY: PointTransform;
```

Defined in: [packages/core/src/pose.ts:142](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L142)

The transform that leaves points unchanged.

#### Param

**x**

X coordinate.

#### Param

**y**

Y coordinate.

#### Returns

The same point.

***

### NO\_TINT

```ts
const NO_TINT: KeyformColor;
```

Defined in: [packages/core/src/pose.ts:145](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L145)

A tint that changes nothing.

## Functions

### applyTransform()

```ts
function applyTransform(transform, xy): void;
```

Defined in: [packages/core/src/pose.ts:541](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L541)

Transforms x, y pairs in place.

#### Parameters

##### transform

[`PointTransform`](#pointtransform)

The transform.

##### xy

`Float32Array`

Coordinates, overwritten with the result.

#### Returns

`void`

***

### blendColor()

```ts
function blendColor<T>(grid, weights): KeyformColor;
```

Defined in: [packages/core/src/pose.ts:505](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L505)

Blends the colour tint across keyforms. Forms without a tint count as no tint.

#### Type Parameters

##### T

`T` *extends* [`Tintable`](#tintable)

#### Parameters

##### grid

[`KeyformGrid`](model.md#keyformgrid)\<`T`\>

Keyform grid whose forms may carry a `color`.

##### weights

readonly [`KeyformWeight`](keyform.md#keyformweight)[]

Keyform weights.

#### Returns

[`KeyformColor`](model.md#keyformcolor)

The blended tint.

***

### blendNumber()

```ts
function blendNumber<T>(
   grid, 
   weights, 
   pick
): number;
```

Defined in: [packages/core/src/pose.ts:479](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L479)

Blends one number across keyforms.

#### Type Parameters

##### T

`T`

#### Parameters

##### grid

[`KeyformGrid`](model.md#keyformgrid)\<`T`\>

Keyform grid.

##### weights

readonly [`KeyformWeight`](keyform.md#keyformweight)[]

Keyform weights.

##### pick

(`form`) => `number`

Selects the number from a form.

#### Returns

`number`

The weighted sum.

***

### blendPositions()

```ts
function blendPositions<T>(
   grid, 
   weights, 
   pick, 
   out
): void;
```

Defined in: [packages/core/src/pose.ts:442](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L442)

Writes the weighted blend of each form's coordinate array into `out`.

#### Type Parameters

##### T

`T`

#### Parameters

##### grid

[`KeyformGrid`](model.md#keyformgrid)\<`T`\>

Keyform grid.

##### weights

readonly [`KeyformWeight`](keyform.md#keyformweight)[]

Keyform weights.

##### pick

(`form`) => `Float32Array`

Selects the coordinate array of a form.

##### out

`Float32Array`

Destination; its length decides how many values are blended.

#### Returns

`void`

***

### blendRotation()

```ts
function blendRotation(deformer, weights): BlendedRotation;
```

Defined in: [packages/core/src/pose.ts:337](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L337)

Blends a rotation deformer's keyforms.

#### Parameters

##### deformer

[`RotationDeformer`](model.md#rotationdeformer)

The deformer.

##### weights

readonly [`KeyformWeight`](keyform.md#keyformweight)[]

Keyform weights.

#### Returns

[`BlendedRotation`](#blendedrotation)

The blended transform. Flips come from the heaviest keyform.

***

### combineColors()

```ts
function combineColors(parent, child): KeyformColor;
```

Defined in: [packages/core/src/pose.ts:528](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L528)

Combines a parent's tint with a child's.

#### Parameters

##### parent

[`KeyformColor`](model.md#keyformcolor)

Outer tint.

##### child

[`KeyformColor`](model.md#keyformcolor)

Inner tint.

#### Returns

[`KeyformColor`](model.md#keyformcolor)

Multiplies multiplied together; screens screened together.

***

### createPoseEvaluator()

```ts
function createPoseEvaluator(model): PoseEvaluator;
```

Defined in: [packages/core/src/pose.ts:153](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L153)

Creates a pose evaluator for a model.

#### Parameters

##### model

[`Model`](model.md#model)

The model to pose.

#### Returns

[`PoseEvaluator`](#poseevaluator)

The evaluator.

***

### createRotationTransform()

```ts
function createRotationTransform(
   form, 
   parent, 
   parentIsAffine?
): PointTransform;
```

Defined in: [packages/core/src/pose.ts:375](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L375)

Builds the transform of a rotation deformer.

Children are rotated by the deformer's angle minus its base angle (the
angle of the parent's space when the children were placed), scaled and
mirrored, around the pivot.

- On the canvas, that is the whole transform.
- Inside another rotation deformer (an affine parent), the result is then
  mapped through the parent, so the parent's rotation, scale and mirroring
  all carry through exactly.
- Inside a warp deformer, the children stay rigid: the pivot follows the
  warp, and the warp's local rotation at the pivot is measured and added,
  but the warp's stretching does not distort them.

#### Parameters

##### form

[`BlendedRotation`](#blendedrotation)

Blended rotation.

##### parent

[`PointTransform`](#pointtransform)

Parent transform into canvas units.

##### parentIsAffine?

`boolean` = `false`

True when the parent is a rotation deformer.

#### Returns

[`PointTransform`](#pointtransform)

The transform.

***

### createWarpTransform()

```ts
function createWarpTransform(deformer, points): PointTransform;
```

Defined in: [packages/core/src/pose.ts:267](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L267)

Builds the transform of a warp deformer from its posed lattice.

Child points are given as 0 to 1 across the lattice: x along the columns,
y along the rows. Points outside that range are extrapolated from the
nearest edge cell.

#### Parameters

##### deformer

`Pick`\<[`WarpDeformer`](model.md#warpdeformer), `"rows"` \| `"columns"` \| `"quadTransform"`\>

The warp deformer (for its size and interpolation mode).

##### points

`Float32Array`

Posed lattice points in canvas units, row by row.

#### Returns

[`PointTransform`](#pointtransform)

The transform.

***

### poseDeformer()

```ts
function poseDeformer(
   deformer, 
   parent, 
   valueOf
): PosedDeformer;
```

Defined in: [packages/core/src/pose.ts:224](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L224)

Poses one deformer.

#### Parameters

##### deformer

[`Deformer`](model.md#deformer)

The deformer.

##### parent

[`PosedDeformer`](#poseddeformer) \| `undefined`

Its posed parent, or undefined when it sits in canvas space.

##### valueOf

(`id`) => `number`

Current parameter values.

#### Returns

[`PosedDeformer`](#poseddeformer)

The posed deformer.

***

### posePartOpacities()

```ts
function posePartOpacities(
   parts, 
   valueOf, 
   override?
): Map<string, number>;
```

Defined in: [packages/core/src/pose.ts:83](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L83)

Computes every part's accumulated opacity: its keyform opacity, times any
override, times its parent part's opacity.

#### Parameters

##### parts

readonly [`Part`](model.md#part-1)[]

The model's parts.

##### valueOf

(`id`) => `number`

Current value of a parameter by id.

##### override?

(`id`) => `number`

Optional per-part multiplier.

#### Returns

`Map`\<`string`, `number`\>

Opacity by part id.

***

### roundDrawOrder()

```ts
function roundDrawOrder(value): number;
```

Defined in: [packages/core/src/pose.ts:467](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L467)

Removes floating-point noise from a blended draw order.

Blending equal draw orders (say 500 and 500) can give 499.99999999999994 or
500.00000000000006 depending on the weights. Many meshes usually share a
draw order, so that noise would flip their stacking from frame to frame.

#### Parameters

##### value

`number`

Blended draw order.

#### Returns

`number`

The value rounded to six decimal places.

***

### sortDeformersParentsFirst()

```ts
function sortDeformersParentsFirst(deformers): Deformer[];
```

Defined in: [packages/core/src/pose.ts:413](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/pose.ts#L413)

Orders deformers so that every parent comes before its children.

#### Parameters

##### deformers

readonly [`Deformer`](model.md#deformer)[]

Deformers in any order.

#### Returns

[`Deformer`](model.md#deformer)[]

A new array, parents first. Deformers with a missing parent are treated as top-level.

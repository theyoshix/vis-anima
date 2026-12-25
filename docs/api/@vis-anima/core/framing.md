[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / framing

# framing

Framing: working out which part of a model to show, such as just the face
for a chat portrait. Regions are in model units, like posed positions.

The head is found by behaviour rather than by name: the meshes that move
when the head-turn parameter changes are the head (face, hair,
accessories). That works for any rig that has the standard head
parameters, whatever its parts are called.

## Interfaces

### Region

Defined in: [packages/core/src/framing.ts:16](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L16)

A rectangle in model units; y grows downwards, like posed positions.

#### Properties

##### height

```ts
height: number;
```

Defined in: [packages/core/src/framing.ts:24](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L24)

Height.

##### width

```ts
width: number;
```

Defined in: [packages/core/src/framing.ts:22](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L22)

Width.

##### x

```ts
x: number;
```

Defined in: [packages/core/src/framing.ts:18](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L18)

Left edge.

##### y

```ts
y: number;
```

Defined in: [packages/core/src/framing.ts:20](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L20)

Top edge.

## Type Aliases

### Framing

```ts
type Framing = "full" | "portrait" | "face";
```

Defined in: [packages/core/src/framing.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L33)

Named framings:
- `full`: the whole model;
- `portrait`: head and shoulders;
- `face`: the face, tightly.

## Variables

### HEAD\_PARAMETERS

```ts
const HEAD_PARAMETERS: readonly ["ParamAngleX", "ParamAngleZ", "ParamAngleY"];
```

Defined in: [packages/core/src/framing.ts:36](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L36)

Parameters tried, in order, to find the head.

## Functions

### centredBox()

```ts
function centredBox(
   cx, 
   cy, 
   width, 
   height
): Region;
```

Defined in: [packages/core/src/framing.ts:148](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L148)

Makes a box around a centre.

#### Parameters

##### cx

`number`

Centre x.

##### cy

`number`

Centre y.

##### width

`number`

Width.

##### height

`number`

Height.

#### Returns

[`Region`](#region)

The box.

***

### findHeadMeshes()

```ts
function findHeadMeshes(model, evaluator): Set<string>;
```

Defined in: [packages/core/src/framing.ts:74](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L74)

Finds the meshes that make up the head: those that move when a head
parameter goes from its default to its maximum.

#### Parameters

##### model

[`Model`](model.md#model)

The model.

##### evaluator

[`PoseEvaluator`](pose.md#poseevaluator)

A pose evaluator for it.

#### Returns

`Set`\<`string`\>

Head mesh ids; empty when the model has no head parameter that moves anything.

***

### framingRegion()

```ts
function framingRegion(
   framing, 
   pose, 
   head
): Region;
```

Defined in: [packages/core/src/framing.ts:119](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L119)

Works out the region for a framing.

#### Parameters

##### framing

[`Framing`](#framing)

Which framing.

##### pose

[`Pose`](pose.md#pose)

The pose being framed.

##### head

`ReadonlySet`\<`string`\>

Head mesh ids from [findHeadMeshes](#findheadmeshes).

#### Returns

[`Region`](#region)

The region; for a model without a recognisable head, `portrait`
  and `face` use the top of the model.

***

### pad()

```ts
function pad(region, fraction): Region;
```

Defined in: [packages/core/src/framing.ts:159](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L159)

Grows a box on every side.

#### Parameters

##### region

[`Region`](#region)

The box.

##### fraction

`number`

Margin as a fraction of the larger side.

#### Returns

[`Region`](#region)

The bigger box.

***

### poseBounds()

```ts
function poseBounds(pose, include?): Region | null;
```

Defined in: [packages/core/src/framing.ts:45](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/framing.ts#L45)

Finds the bounding box of the visible meshes in a pose.

#### Parameters

##### pose

[`Pose`](pose.md#pose)

The pose.

##### include?

(`id`) => `boolean`

Only meshes this accepts; all when omitted.

#### Returns

[`Region`](#region) \| `null`

The box, or null when nothing visible is included.

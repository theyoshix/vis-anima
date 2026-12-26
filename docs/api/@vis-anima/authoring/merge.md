[Vis Anima API](../../README.md) / [@vis-anima/authoring](README.md) / merge

# merge

Merging: combines two models into one. The first ("base") model keeps its
ids, canvas and settings; everything from the second ("added") model is
renamed into a namespace, placed onto the base canvas, and drawn on top.
Shared parameters can be unified, parts with the same id can be joined,
and both models' textures are repacked into one new atlas.

## Interfaces

### MergeIdMap

Defined in: [merge.ts:108](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L108)

How each id of the added model was renamed.

#### Properties

##### deformers

```ts
deformers: Map<string, string>;
```

Defined in: [merge.ts:114](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L114)

Deformer ids.

##### meshes

```ts
meshes: Map<string, string>;
```

Defined in: [merge.ts:116](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L116)

Art mesh ids.

##### parameters

```ts
parameters: Map<string, string>;
```

Defined in: [merge.ts:110](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L110)

Parameter ids.

##### parts

```ts
parts: Map<string, string>;
```

Defined in: [merge.ts:112](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L112)

Part ids.

***

### MergeOptions

Defined in: [merge.ts:73](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L73)

Options for [mergeModels](#mergemodels).

#### Properties

##### atlas?

```ts
atlas?: PackOptions;
```

Defined in: [merge.ts:102](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L102)

Atlas settings for the repacked textures.

##### namespace?

```ts
namespace?: string;
```

Defined in: [merge.ts:75](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L75)

Prefix for the added model's ids, joined with a dot. Defaults to `merged`.

##### parameters?

```ts
parameters?: "unify" | "unify-standard" | "separate";
```

Defined in: [merge.ts:84](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L84)

What to do with parameters both models have:
- `unify` (default): every shared id becomes one parameter.
- `unify-standard`: only ids in `standardParameterIds` are unified.
- `separate`: none are; the added model's are namespaced.

Unified parameters keep the base default and widen to cover both ranges.

##### parts?

```ts
parts?: "separate" | "merge";
```

Defined in: [merge.ts:92](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L92)

What to do with parts both models have (same id):
- `separate` (default): the added model's part is namespaced.
- `merge`: its contents join the base model's part.

##### placement?

```ts
placement?: MergePlacement;
```

Defined in: [merge.ts:100](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L100)

Where the added model goes. Defaults to the same pixel position as on its own canvas.

##### standardParameterIds?

```ts
standardParameterIds?: readonly string[];
```

Defined in: [merge.ts:86](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L86)

Ids treated as standard by `unify-standard`. Defaults to [STANDARD\_PARAMETER\_IDS](#standard_parameter_ids).

##### texturePath?

```ts
texturePath?: (index) => string;
```

Defined in: [merge.ts:104](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L104)

Path for repacked atlas page `index`. Defaults to `textures/texture_00.png` and so on.

###### Parameters

###### index

`number`

###### Returns

`string`

##### wrapPart?

```ts
wrapPart?: string | false;
```

Defined in: [merge.ts:98](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L98)

Put everything from the added model that is not in a part (and its
top-level parts) into a new part with this name. `false` leaves them at
the top level. Defaults to the namespace.

***

### MergePlacement

Defined in: [merge.ts:63](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L63)

Where the added model goes on the base canvas.

#### Properties

##### scale?

```ts
scale?: number;
```

Defined in: [merge.ts:69](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L69)

Size of one added-canvas pixel in base-canvas pixels. Defaults to 1.

##### x?

```ts
x?: number;
```

Defined in: [merge.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L65)

Base canvas x, in pixels, of the added canvas's left edge. Defaults to 0.

##### y?

```ts
y?: number;
```

Defined in: [merge.ts:67](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L67)

Base canvas y, in pixels, of the added canvas's top edge. Defaults to 0.

***

### MergeResult

Defined in: [merge.ts:120](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L120)

Result of [mergeModels](#mergemodels).

#### Properties

##### idMap

```ts
idMap: MergeIdMap;
```

Defined in: [merge.ts:126](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L126)

How the added model's ids were renamed.

##### model

```ts
model: Model;
```

Defined in: [merge.ts:122](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L122)

The combined model.

##### textures?

```ts
textures?: ModelTexture[];
```

Defined in: [merge.ts:124](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L124)

Repacked atlas pages, present when both sources had texture pixels.

##### warnings

```ts
warnings: string[];
```

Defined in: [merge.ts:128](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L128)

Conflicts that were resolved and anything approximated.

***

### ModelSource

Defined in: [merge.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L29)

A model together with its texture pixels.

#### Properties

##### model

```ts
model: Model;
```

Defined in: [merge.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L31)

The model.

##### textures?

```ts
textures?: readonly RgbaImage[];
```

Defined in: [merge.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L33)

Pixels of each texture, in [Model.textures](../core/model.md#textures) order. Without them, textures are not repacked.

***

### TextureRegion

Defined in: [merge.ts:590](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L590)

A rectangle of one source texture.

#### Properties

##### rect

```ts
rect: Rect;
```

Defined in: [merge.ts:594](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L594)

Area in that texture's pixels.

##### texture

```ts
texture: number;
```

Defined in: [merge.ts:592](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L592)

Index of the source texture.

***

### UnitTransform

Defined in: [merge.ts:167](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L167)

A linear map from added-model units to base-model units: `k * u + c`.

#### Properties

##### cx

```ts
cx: number;
```

Defined in: [merge.ts:171](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L171)

Offset in x.

##### cy

```ts
cy: number;
```

Defined in: [merge.ts:173](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L173)

Offset in y.

##### k

```ts
k: number;
```

Defined in: [merge.ts:169](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L169)

Scale.

## Variables

### STANDARD\_PARAMETER\_IDS

```ts
const STANDARD_PARAMETER_IDS: readonly Id[];
```

Defined in: [merge.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L41)

Parameter ids that mean the same thing in every model built on the common
parameter naming conventions. With `parameters: 'unify-standard'` only
these are unified.

## Functions

### mergeBehaviour()

```ts
function mergeBehaviour(
   out, 
   a, 
   b, 
   ns, 
   idMap, 
   warnings
): void;
```

Defined in: [merge.ts:437](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L437)

Merges expressions, motions, physics, part switching, parameter sets and
glue of two models into `out`.

#### Parameters

##### out

[`Model`](../core/model.md#model)

The merged model; behaviour fields are set on it.

##### a

[`Model`](../core/model.md#model)

Base model.

##### b

[`Model`](../core/model.md#model)

Added model.

##### ns

`string`

Namespace for renamed items.

##### idMap

[`MergeIdMap`](#mergeidmap)

Id renames of the added model.

##### warnings

`string`[]

Receives notes about renames.

#### Returns

`void`

***

### mergeModels()

```ts
function mergeModels(
   base, 
   added, 
   options?
): MergeResult;
```

Defined in: [merge.ts:210](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L210)

Combines two models into one.

Everything in `base` keeps its id. Every id in `added` is renamed to
`namespace.id` (unless a parameter is unified or a part merged), and all
references (parts, parent deformers, masks, keyform parameters, motions,
expressions, physics, part switching, parameter sets, glue) follow the rename.
The added model's meshes are drawn after (on top of) the base model's.

When both sources carry texture pixels, the region of every mesh is cut
out of its texture and all regions are packed into a new atlas; otherwise
the texture lists are concatenated.

#### Parameters

##### base

[`ModelSource`](#modelsource)

The model whose ids, canvas and settings are kept.

##### added

[`ModelSource`](#modelsource)

The model merged into it.

##### options?

[`MergeOptions`](#mergeoptions) = `{}`

Namespacing, conflict rules, placement and atlas settings.

#### Returns

[`MergeResult`](#mergeresult)

The merged model, textures, id renames and warnings.

***

### namespacedId()

```ts
function namespacedId(
   taken, 
   namespace, 
   id
): string;
```

Defined in: [merge.ts:139](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L139)

Hands out namespaced ids that do not clash with ids already taken.

#### Parameters

##### taken

`Set`\<`string`\>

Ids already in use; new ids are added to it.

##### namespace

`string`

Prefix.

##### id

`string`

Original id.

#### Returns

`string`

The new id.

***

### remapGrid()

```ts
function remapGrid<T>(
   grid, 
   params, 
   mapForm
): KeyformGrid<T>;
```

Defined in: [merge.ts:154](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L154)

Copies a keyform grid, renaming its parameters and transforming each form.

#### Type Parameters

##### T

`T`

#### Parameters

##### grid

[`KeyformGrid`](../core/model.md#keyformgrid)\<`T`\>

The grid.

##### params

`Map`\<`string`, `string`\>

Parameter id renames.

##### mapForm

(`form`) => `T`

Copies or transforms one form.

#### Returns

[`KeyformGrid`](../core/model.md#keyformgrid)\<`T`\>

The new grid.

***

### repackTextures()

```ts
function repackTextures(
   model, 
   images, 
   options?
): ModelTexture[];
```

Defined in: [merge.ts:607](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L607)

Cuts each mesh's region out of its texture, packs all regions into a new
atlas, and rewrites the model's texture list, mesh texture indices and
uvs to match. Meshes that share an identical region share the copy.

#### Parameters

##### model

[`Model`](../core/model.md#model)

The model; modified in place.

##### images

readonly [`RgbaImage`](image.md#rgbaimage)[]

Pixels of each entry in `model.textures`.

##### options?

[`MergeOptions`](#mergeoptions) = `{}`

Atlas settings and texture paths.

#### Returns

[`ModelTexture`](psd.md#modeltexture)[]

The new atlas pages.

***

### transformPoints()

```ts
function transformPoints(points, t): Float32Array;
```

Defined in: [merge.ts:183](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L183)

Applies a [UnitTransform](#unittransform) to x, y pairs.

#### Parameters

##### points

`Float32Array`

Pairs to transform.

##### t

[`UnitTransform`](#unittransform)

The transform.

#### Returns

`Float32Array`

New, transformed pairs.

***

### uniqueName()

```ts
function uniqueName(
   taken, 
   namespace, 
   name, 
   warnings, 
   what
): string;
```

Defined in: [merge.ts:410](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L410)

Picks a name not yet used, adding the namespace when it clashes.

#### Parameters

##### taken

`Set`\<`string`\>

Names in use; the result is added.

##### namespace

`string`

Prefix for a clashing name.

##### name

`string`

Wanted name.

##### warnings

`string`[]

Receives a note when the name is changed.

##### what

`string`

Description used in the note, such as `Motion`.

#### Returns

`string`

The name to use.

***

### uvBounds()

```ts
function uvBounds(
   uvs, 
   width, 
   height
): Rect | null;
```

Defined in: [merge.ts:569](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/merge.ts#L569)

Finds the pixel rectangle a mesh's texture coordinates cover, grown by
one pixel for filtering and clamped to the texture.

#### Parameters

##### uvs

`Float32Array`

The mesh's u, v pairs.

##### width

`number`

Texture width.

##### height

`number`

Texture height.

#### Returns

[`Rect`](image.md#rect) \| `null`

The rectangle, or `null` for a mesh without vertices.

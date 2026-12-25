[Vis Anima API](../../README.md) / [@vis-anima/authoring](README.md) / psd

# psd

PSD import: decodes a layered PSD file into a plain layer tree, then turns
that tree into a [Model](../core/model.md#model) with one auto-meshed art mesh per layer,
one part per group, and the layer pixels packed into texture atlases.

The two halves are separate so the Studio (or a test) can build a model
from layers it already has in memory: [decodePsd](#decodepsd) reads the file,
[layersToModel](#layerstomodel) does the rest, and [importPsd](#importpsd) runs both and
optionally encodes the atlas pages.

## Classes

### IdAllocator

Defined in: [psd.ts:294](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L294)

Makes ids that are unique within one model from free-form names.

#### Constructors

##### Constructor

```ts
new IdAllocator(): IdAllocator;
```

###### Returns

[`IdAllocator`](#idallocator)

#### Properties

##### used

```ts
readonly used: Set<string>;
```

Defined in: [psd.ts:296](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L296)

Ids handed out so far.

#### Methods

##### allocate()

```ts
allocate(prefix, name): string;
```

Defined in: [psd.ts:305](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L305)

Returns a fresh id built from a prefix and a name.

###### Parameters

###### prefix

`string`

Kind prefix such as `part` or `mesh`.

###### name

`string`

Name to slugify.

###### Returns

`string`

An id not handed out before.

## Interfaces

### BlendMapping

Defined in: [psd.ts:254](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L254)

A supported blend mode standing in for a PSD one.

#### Properties

##### exact

```ts
exact: boolean;
```

Defined in: [psd.ts:258](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L258)

False when it only approximates the PSD mode.

##### mode

```ts
mode: BlendMode;
```

Defined in: [psd.ts:256](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L256)

The mode to use.

***

### GroupLayer

Defined in: [psd.ts:55](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L55)

A layer group.

#### Properties

##### blendMode

```ts
blendMode: string;
```

Defined in: [psd.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L65)

Blend mode name as the PSD stores it, usually `pass through`.

##### children

```ts
children: LayerNode[];
```

Defined in: [psd.ts:67](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L67)

Contents, bottom to top.

##### kind

```ts
kind: "group";
```

Defined in: [psd.ts:57](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L57)

Discriminator.

##### name

```ts
name: string;
```

Defined in: [psd.ts:59](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L59)

Group name.

##### opacity

```ts
opacity: number;
```

Defined in: [psd.ts:61](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L61)

Opacity from 0 to 1.

##### visible

```ts
visible: boolean;
```

Defined in: [psd.ts:63](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L63)

False when the group is hidden.

***

### ImageLayer

Defined in: [psd.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L33)

A layer with pixels.

#### Properties

##### blendMode

```ts
blendMode: string;
```

Defined in: [psd.ts:49](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L49)

Blend mode name as the PSD stores it, such as `normal` or `multiply`.

##### clipping

```ts
clipping: boolean;
```

Defined in: [psd.ts:51](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L51)

True when the layer is clipped to the nearest unclipped layer below it.

##### image

```ts
image: RgbaImage;
```

Defined in: [psd.ts:39](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L39)

Layer pixels, already multiplied by any layer mask.

##### kind

```ts
kind: "image";
```

Defined in: [psd.ts:35](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L35)

Discriminator.

##### left

```ts
left: number;
```

Defined in: [psd.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L41)

Left edge of `image` in document pixels.

##### name

```ts
name: string;
```

Defined in: [psd.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L37)

Layer name.

##### opacity

```ts
opacity: number;
```

Defined in: [psd.ts:45](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L45)

Opacity from 0 to 1 (layer opacity times fill opacity).

##### top

```ts
top: number;
```

Defined in: [psd.ts:43](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L43)

Top edge of `image` in document pixels.

##### visible

```ts
visible: boolean;
```

Defined in: [psd.ts:47](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L47)

False when the layer is hidden.

***

### ImportPsdOptions

Defined in: [psd.ts:491](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L491)

Options for [importPsd](#importpsd).

#### Extends

- [`PsdImportOptions`](#psdimportoptions)

#### Properties

##### atlas?

```ts
atlas?: PackOptions;
```

Defined in: [psd.ts:224](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L224)

Atlas settings. Padding defaults to 4 and is raised if needed to stay above the mesh margin.
The page size defaults to 2048, grown (up to [LARGEST\_ATLAS\_PAGE](#largest_atlas_page)) when a layer is
bigger than that.

###### Inherited from

[`PsdImportOptions`](#psdimportoptions).[`atlas`](#atlas-1)

##### encode?

```ts
encode?: ImageEncoder;
```

Defined in: [psd.ts:493](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L493)

Encodes each atlas page into [ModelTexture.data](#data), for example as PNG.

##### mesh?

```ts
mesh?: AutoMeshOptions;
```

Defined in: [psd.ts:218](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L218)

Auto-mesh settings for every layer.

###### Inherited from

[`PsdImportOptions`](#psdimportoptions).[`mesh`](#mesh-1)

##### pixelsPerUnit?

```ts
pixelsPerUnit?: number;
```

Defined in: [psd.ts:226](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L226)

Document pixels per model unit. Defaults to 1. The model origin is the document centre.

###### Inherited from

[`PsdImportOptions`](#psdimportoptions).[`pixelsPerUnit`](#pixelsperunit-1)

##### skipHidden?

```ts
skipHidden?: boolean;
```

Defined in: [psd.ts:228](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L228)

Skip hidden layers instead of importing them as hidden meshes. Defaults to false.

###### Inherited from

[`PsdImportOptions`](#psdimportoptions).[`skipHidden`](#skiphidden-1)

##### texturePath?

```ts
texturePath?: (index) => string;
```

Defined in: [psd.ts:230](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L230)

Path for atlas page `index`. Defaults to `textures/texture_00.png` and so on.

###### Parameters

###### index

`number`

###### Returns

`string`

###### Inherited from

[`PsdImportOptions`](#psdimportoptions).[`texturePath`](#texturepath-1)

***

### LayerDocument

Defined in: [psd.ts:74](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L74)

A decoded layered document.

#### Properties

##### children

```ts
children: LayerNode[];
```

Defined in: [psd.ts:80](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L80)

Top-level layers, bottom to top.

##### height

```ts
height: number;
```

Defined in: [psd.ts:78](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L78)

Document height in pixels.

##### width

```ts
width: number;
```

Defined in: [psd.ts:76](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L76)

Document width in pixels.

***

### ModelTexture

Defined in: [psd.ts:234](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L234)

One atlas page of an imported model.

#### Properties

##### data?

```ts
data?: Uint8Array<ArrayBufferLike>;
```

Defined in: [psd.ts:240](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L240)

Encoded file, present when an encoder was supplied.

##### image

```ts
image: RgbaImage;
```

Defined in: [psd.ts:238](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L238)

Page pixels.

##### path

```ts
path: string;
```

Defined in: [psd.ts:236](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L236)

Path stored in [Model.textures](../core/model.md#textures).

***

### PsdImportOptions

Defined in: [psd.ts:216](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L216)

Options for [layersToModel](#layerstomodel) and [importPsd](#importpsd).

#### Extended by

- [`ImportPsdOptions`](#importpsdoptions)

#### Properties

##### atlas?

```ts
atlas?: PackOptions;
```

Defined in: [psd.ts:224](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L224)

Atlas settings. Padding defaults to 4 and is raised if needed to stay above the mesh margin.
The page size defaults to 2048, grown (up to [LARGEST\_ATLAS\_PAGE](#largest_atlas_page)) when a layer is
bigger than that.

##### mesh?

```ts
mesh?: AutoMeshOptions;
```

Defined in: [psd.ts:218](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L218)

Auto-mesh settings for every layer.

##### pixelsPerUnit?

```ts
pixelsPerUnit?: number;
```

Defined in: [psd.ts:226](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L226)

Document pixels per model unit. Defaults to 1. The model origin is the document centre.

##### skipHidden?

```ts
skipHidden?: boolean;
```

Defined in: [psd.ts:228](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L228)

Skip hidden layers instead of importing them as hidden meshes. Defaults to false.

##### texturePath?

```ts
texturePath?: (index) => string;
```

Defined in: [psd.ts:230](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L230)

Path for atlas page `index`. Defaults to `textures/texture_00.png` and so on.

###### Parameters

###### index

`number`

###### Returns

`string`

***

### PsdImportResult

Defined in: [psd.ts:244](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L244)

Result of [layersToModel](#layerstomodel) and [importPsd](#importpsd).

#### Properties

##### model

```ts
model: Model;
```

Defined in: [psd.ts:246](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L246)

The model: one art mesh per layer, one part per group, no deformers or parameters yet.

##### textures

```ts
textures: ModelTexture[];
```

Defined in: [psd.ts:248](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L248)

Atlas pages, in [Model.textures](../core/model.md#textures) order.

##### warnings

```ts
warnings: string[];
```

Defined in: [psd.ts:250](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L250)

Things that were approximated or skipped.

## Type Aliases

### LayerNode

```ts
type LayerNode = ImageLayer | GroupLayer;
```

Defined in: [psd.ts:71](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L71)

Either kind of layer.

## Variables

### LARGEST\_ATLAS\_PAGE

```ts
const LARGEST_ATLAS_PAGE: 4096 = 4096;
```

Defined in: [psd.ts:213](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L213)

The largest atlas page an import makes on its own: big enough for layers of
tall full-body art, and supported by practically every WebGL2 device.

## Functions

### applyLayerMask()

```ts
function applyLayerMask(
   image, 
   left, 
   top, 
   mask
): void;
```

Defined in: [psd.ts:185](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L185)

Multiplies an image's alpha by a layer mask.

#### Parameters

##### image

[`RgbaImage`](image.md#rgbaimage)

Layer pixels; modified in place.

##### left

`number`

Layer left edge in document pixels.

##### top

`number`

Layer top edge in document pixels.

##### mask

`LayerMaskData`

The mask. Outside its rectangle its `defaultColor` applies.

#### Returns

`void`

***

### convertPsdLayer()

```ts
function convertPsdLayer(layer): LayerNode;
```

Defined in: [psd.ts:144](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L144)

Converts one ag-psd layer (and its children) to a [LayerNode](#layernode).

#### Parameters

##### layer

`Layer`

The ag-psd layer.

#### Returns

[`LayerNode`](#layernode)

The converted layer.

***

### decodePsd()

```ts
function decodePsd(bytes): LayerDocument;
```

Defined in: [psd.ts:123](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L123)

Reads a PSD file into a layer tree of 8-bit RGBA images. Layer masks are
applied to the pixels.

#### Parameters

##### bytes

`ArrayBuffer` \| `Uint8Array`\<`ArrayBufferLike`\>

The PSD file.

#### Returns

[`LayerDocument`](#layerdocument)

The document.

***

### importPsd()

```ts
function importPsd(bytes, options?): Promise<PsdImportResult>;
```

Defined in: [psd.ts:505](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L505)

Imports a PSD file as a model: [decodePsd](#decodepsd), then
[layersToModel](#layerstomodel), then encodes the atlas pages if an encoder is
given.

#### Parameters

##### bytes

`ArrayBuffer` \| `Uint8Array`\<`ArrayBufferLike`\>

The PSD file.

##### options?

[`ImportPsdOptions`](#importpsdoptions) = `{}`

Import options.

#### Returns

`Promise`\<[`PsdImportResult`](#psdimportresult)\>

The model, its textures and warnings.

***

### installPsdPixelHooks()

```ts
function installPsdPixelHooks(): void;
```

Defined in: [psd.ts:95](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L95)

Points ag-psd at plain pixel buffers instead of DOM canvases, so layer
pixels decode in workers, Node and tests. Canvases (needed only for rare
features such as thumbnails) use `OffscreenCanvas` where it exists.
Called automatically by [decodePsd](#decodepsd).

#### Returns

`void`

***

### layersToModel()

```ts
function layersToModel(doc, options?): PsdImportResult;
```

Defined in: [psd.ts:347](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L347)

Builds a model from a layer tree: groups become parts, layers with pixels
become auto-meshed art meshes (back to front in layer order), clipped
layers are masked by their base layer, and all pixels are packed into
atlas pages.

Hidden layers and layers inside hidden groups become meshes with
`visible: false`. Group opacity becomes the part's opacity.

#### Parameters

##### doc

[`LayerDocument`](#layerdocument)

The layers.

##### options?

[`PsdImportOptions`](#psdimportoptions) = `{}`

Meshing, atlas and placement options.

#### Returns

[`PsdImportResult`](#psdimportresult)

The model, its atlas pages, and warnings.

***

### mapBlendMode()

```ts
function mapBlendMode(mode): BlendMapping;
```

Defined in: [psd.ts:267](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/psd.ts#L267)

Maps a PSD blend mode onto the ones the renderer supports.

#### Parameters

##### mode

`string`

PSD blend mode name.

#### Returns

[`BlendMapping`](#blendmapping)

The closest supported mode, and whether it is exact.

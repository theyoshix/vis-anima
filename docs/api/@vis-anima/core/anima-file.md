[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / anima-file

# anima-file

Reading and writing `.anima` files, Vis Anima's own model format.

A `.anima` file is a ZIP archive holding:
- `meta.json`: format marker, version, and optional name, author and licence;
- `model.json`: the [Model](model.md#model), with every typed array replaced by a
  reference into `data.bin`;
- `data.bin`: the typed arrays (vertex positions, UVs, indices), packed and 4-byte aligned;
- `textures/N.png` (or `.jpg`, `.webp`): texture images, in `Model.textures` order.

Images are stored as encoded bytes, so this module needs no browser APIs.
See `docs/format/anima-format.md` for the full specification.

## Classes

### AnimaFormatError

Defined in: [packages/core/src/anima-file.ts:51](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L51)

Thrown when a file is not a readable `.anima` file.

#### Extends

- `Error`

#### Constructors

##### Constructor

```ts
new AnimaFormatError(message): AnimaFormatError;
```

Defined in: [packages/core/src/anima-file.ts:57](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L57)

Creates the error.

###### Parameters

###### message

`string`

What was wrong with the file.

###### Returns

[`AnimaFormatError`](#animaformaterror)

###### Overrides

`Error.constructor`

#### Properties

##### cause?

```ts
cause?: unknown;
```

Defined in: node\_modules/typescript/lib/lib.es2022.error.d.ts:24

###### Inherited from

`Error.cause`

##### message

```ts
message: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1075

###### Inherited from

`Error.message`

##### name

```ts
name: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1074

###### Inherited from

`Error.name`

##### stack?

```ts
stack?: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1076

###### Inherited from

`Error.stack`

## Interfaces

### AnimaContents

Defined in: [packages/core/src/anima-file.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L41)

A model with its texture images, as stored in a `.anima` file.

#### Properties

##### meta

```ts
meta: AnimaMeta;
```

Defined in: [packages/core/src/anima-file.ts:47](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L47)

Descriptive information.

##### model

```ts
model: Model;
```

Defined in: [packages/core/src/anima-file.ts:43](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L43)

The model. Its `textures` are the image paths inside the archive.

##### textures

```ts
textures: Uint8Array<ArrayBufferLike>[];
```

Defined in: [packages/core/src/anima-file.ts:45](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L45)

Encoded image files, indexed like `model.textures`.

***

### AnimaMeta

Defined in: [packages/core/src/anima-file.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L23)

Descriptive information stored in `meta.json`.

#### Extended by

- [`AnimaMetaFile`](#animametafile)

#### Properties

##### author?

```ts
author?: string;
```

Defined in: [packages/core/src/anima-file.ts:27](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L27)

Who made it.

##### license?

```ts
license?: string;
```

Defined in: [packages/core/src/anima-file.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L29)

Usage terms.

##### name?

```ts
name?: string;
```

Defined in: [packages/core/src/anima-file.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L25)

Model name.

***

### AnimaMetaFile

Defined in: [packages/core/src/anima-file.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L33)

Contents of `meta.json`.

#### Extends

- [`AnimaMeta`](#animameta)

#### Properties

##### author?

```ts
author?: string;
```

Defined in: [packages/core/src/anima-file.ts:27](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L27)

Who made it.

###### Inherited from

[`AnimaMeta`](#animameta).[`author`](#author)

##### format

```ts
format: string;
```

Defined in: [packages/core/src/anima-file.ts:35](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L35)

Always [ANIMA\_FORMAT\_MARKER](#anima_format_marker).

##### formatVersion

```ts
formatVersion: number;
```

Defined in: [packages/core/src/anima-file.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L37)

The model format version the file was written with.

##### license?

```ts
license?: string;
```

Defined in: [packages/core/src/anima-file.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L29)

Usage terms.

###### Inherited from

[`AnimaMeta`](#animameta).[`license`](#license)

##### name?

```ts
name?: string;
```

Defined in: [packages/core/src/anima-file.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L25)

Model name.

###### Inherited from

[`AnimaMeta`](#animameta).[`name`](#name-1)

***

### BinaryRef

Defined in: [packages/core/src/anima-file.ts:64](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L64)

How a typed array is referenced from `model.json`.

#### Properties

##### $bin

```ts
$bin: BinaryType;
```

Defined in: [packages/core/src/anima-file.ts:66](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L66)

Element type.

##### length

```ts
length: number;
```

Defined in: [packages/core/src/anima-file.ts:70](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L70)

Number of elements.

##### offset

```ts
offset: number;
```

Defined in: [packages/core/src/anima-file.ts:68](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L68)

Byte offset into `data.bin`.

## Type Aliases

### BinaryType

```ts
type BinaryType = "f32" | "u16" | "i32" | "u8";
```

Defined in: [packages/core/src/anima-file.ts:74](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L74)

Typed array kinds that can be stored.

## Variables

### ANIMA\_FORMAT\_MARKER

```ts
const ANIMA_FORMAT_MARKER: "vis-anima" = 'vis-anima';
```

Defined in: [packages/core/src/anima-file.ts:20](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L20)

The value of `meta.json`'s `format` field.

## Functions

### binaryTypeOf()

```ts
function binaryTypeOf(value): BinaryType | undefined;
```

Defined in: [packages/core/src/anima-file.ts:191](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L191)

Names the storable typed array kind of a value.

#### Parameters

##### value

`unknown`

Any value.

#### Returns

[`BinaryType`](#binarytype) \| `undefined`

The kind, or undefined when the value is not a storable typed array.

***

### imageExtension()

```ts
function imageExtension(bytes): "png" | "jpg" | "webp";
```

Defined in: [packages/core/src/anima-file.ts:254](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L254)

Detects an image format from its first bytes.

#### Parameters

##### bytes

`Uint8Array`

Encoded image.

#### Returns

`"png"` \| `"jpg"` \| `"webp"`

`png`, `jpg` or `webp`.

#### Throws

AnimaFormatError for any other format.

***

### isBinaryRef()

```ts
function isBinaryRef(value): value is BinaryRef;
```

Defined in: [packages/core/src/anima-file.ts:205](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L205)

Checks whether a parsed JSON value is a reference into `data.bin`.

#### Parameters

##### value

`unknown`

A parsed value.

#### Returns

`value is BinaryRef`

True for a [BinaryRef](#binaryref).

***

### readAnima()

```ts
function readAnima(bytes): AnimaContents;
```

Defined in: [packages/core/src/anima-file.ts:145](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L145)

Reads `.anima` bytes.

#### Parameters

##### bytes

`Uint8Array`

The archive.

#### Returns

[`AnimaContents`](#animacontents)

The model, its encoded textures, and descriptive information.

#### Throws

AnimaFormatError when the archive is not a `.anima` file, is from a newer version, or is incomplete.

***

### readBinary()

```ts
function readBinary(data, ref): 
  | Float32Array<ArrayBufferLike>
  | Uint16Array<ArrayBufferLike>
  | Uint8Array<ArrayBufferLike>
| Int32Array<ArrayBufferLike>;
```

Defined in: [packages/core/src/anima-file.ts:223](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L223)

Copies a typed array out of `data.bin`. Stored data is little-endian.

#### Parameters

##### data

`Uint8Array`

Contents of `data.bin`.

##### ref

[`BinaryRef`](#binaryref)

The reference.

#### Returns

  \| `Float32Array`\<`ArrayBufferLike`\>
  \| `Uint16Array`\<`ArrayBufferLike`\>
  \| `Uint8Array`\<`ArrayBufferLike`\>
  \| `Int32Array`\<`ArrayBufferLike`\>

A new typed array.

#### Throws

AnimaFormatError when the reference points outside the data.

***

### writeAnima()

```ts
function writeAnima(
   model, 
   textures, 
   meta?
): Uint8Array;
```

Defined in: [packages/core/src/anima-file.ts:85](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/anima-file.ts#L85)

Writes a model and its textures to `.anima` bytes.

#### Parameters

##### model

[`Model`](model.md#model)

The model.

##### textures

readonly `Uint8Array`\<`ArrayBufferLike`\>[]

Encoded image files (PNG, JPEG or WebP), indexed like `model.textures`.

##### meta?

[`AnimaMeta`](#animameta) = `{}`

Optional name, author and licence.

#### Returns

`Uint8Array`

The archive.

#### Throws

AnimaFormatError when the texture count doesn't match the model or an image format is unknown.

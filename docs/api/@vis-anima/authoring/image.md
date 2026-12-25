[Vis Anima API](../../README.md) / [@vis-anima/authoring](README.md) / image

# image

Plain RGBA pixel buffers and the few operations the authoring tools need
on them. Nothing here touches the DOM, so it runs in workers, Node and
tests alike.

## Interfaces

### AnyPixelData

Defined in: [image.ts:117](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L117)

Pixel data in any of the layouts a PSD decoder can produce.

#### Properties

##### data

```ts
data: 
  | Uint8ClampedArray<ArrayBufferLike>
  | Uint8Array<ArrayBufferLike>
  | Uint16Array<ArrayBufferLike>
| Float32Array<ArrayBufferLike>;
```

Defined in: [image.ts:123](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L123)

Four channels per pixel: 8-bit (0 to 255), 16-bit (0 to 65535) or float (0 to 1).

##### height

```ts
height: number;
```

Defined in: [image.ts:121](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L121)

Height in pixels.

##### width

```ts
width: number;
```

Defined in: [image.ts:119](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L119)

Width in pixels.

***

### EncodePngOptions

Defined in: [image.ts:216](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L216)

Options for [encodePng](#encodepng).

#### Properties

##### zlib?

```ts
zlib?: (raw) => Uint8Array;
```

Defined in: [image.ts:222](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L222)

Compresses the filtered scanlines into a zlib stream. Defaults to
[zlibStored](#zlibstored), which does not compress; pass a real deflate (such
as `zlib.deflateSync` in Node or `fflate.zlibSync`) for smaller files.

###### Parameters

###### raw

`Uint8Array`

###### Returns

`Uint8Array`

***

### Point

Defined in: [image.ts:280](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L280)

A position in pixels.

#### Properties

##### x

```ts
x: number;
```

Defined in: [image.ts:282](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L282)

Horizontal position.

##### y

```ts
y: number;
```

Defined in: [image.ts:284](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L284)

Vertical position, pointing down.

***

### Rect

Defined in: [image.ts:20](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L20)

An axis-aligned rectangle in pixels.

#### Extended by

- [`Placement`](atlas.md#placement)

#### Properties

##### height

```ts
height: number;
```

Defined in: [image.ts:28](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L28)

Height.

##### width

```ts
width: number;
```

Defined in: [image.ts:26](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L26)

Width.

##### x

```ts
x: number;
```

Defined in: [image.ts:22](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L22)

Left edge.

##### y

```ts
y: number;
```

Defined in: [image.ts:24](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L24)

Top edge.

***

### RgbaImage

Defined in: [image.ts:10](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L10)

An 8-bit-per-channel image, rows top to bottom, four bytes (r, g, b, a) per pixel, straight (not premultiplied) alpha.

#### Properties

##### data

```ts
data: Uint8ClampedArray;
```

Defined in: [image.ts:16](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L16)

Pixel bytes, `width * height * 4` of them.

##### height

```ts
height: number;
```

Defined in: [image.ts:14](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L14)

Height in pixels.

##### width

```ts
width: number;
```

Defined in: [image.ts:12](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L12)

Width in pixels.

## Type Aliases

### ImageEncoder

```ts
type ImageEncoder = (image) => Uint8Array | Promise<Uint8Array>;
```

Defined in: [image.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L37)

Turns an image into encoded file bytes, such as a PNG. Supplied by the
caller so the library stays free of browser and Node APIs; in a browser
this can wrap `OffscreenCanvas.convertToBlob`, in Node an image library,
or use [encodePng](#encodepng).

#### Parameters

##### image

[`RgbaImage`](#rgbaimage)

#### Returns

`Uint8Array` \| `Promise`\<`Uint8Array`\>

## Functions

### blitImage()

```ts
function blitImage(
   source, 
   target, 
   x, 
   y
): void;
```

Defined in: [image.ts:102](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L102)

Copies every pixel of `source` into `target` with its top-left corner at
(`x`, `y`), replacing what was there. Pixels falling outside `target` are
dropped.

#### Parameters

##### source

[`RgbaImage`](#rgbaimage)

Image to copy from.

##### target

[`RgbaImage`](#rgbaimage)

Image to copy into; modified in place.

##### x

`number`

Destination left edge in `target`.

##### y

`number`

Destination top edge in `target`.

#### Returns

`void`

***

### contentBounds()

```ts
function contentBounds(image, alphaThreshold?): Rect | null;
```

Defined in: [image.ts:58](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L58)

Finds the smallest rectangle holding every pixel whose alpha exceeds a
threshold.

#### Parameters

##### image

[`RgbaImage`](#rgbaimage)

The image to scan.

##### alphaThreshold?

`number` = `0`

Pixels with alpha above this value count as content.

#### Returns

[`Rect`](#rect) \| `null`

The bounds, or `null` when the image has no content.

***

### crc32()

```ts
function crc32(bytes): number;
```

Defined in: [image.ts:170](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L170)

Computes the CRC-32 checksum PNG uses.

#### Parameters

##### bytes

`Uint8Array`

Data to checksum.

#### Returns

`number`

The checksum as an unsigned 32-bit integer.

***

### createImage()

```ts
function createImage(width, height): RgbaImage;
```

Defined in: [image.ts:46](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L46)

Creates a fully transparent image.

#### Parameters

##### width

`number`

Width in pixels.

##### height

`number`

Height in pixels.

#### Returns

[`RgbaImage`](#rgbaimage)

The new image.

***

### cropImage()

```ts
function cropImage(image, rect): RgbaImage;
```

Defined in: [image.ts:86](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L86)

Copies a rectangle out of an image. Parts of the rectangle outside the
image come out transparent.

#### Parameters

##### image

[`RgbaImage`](#rgbaimage)

Source image.

##### rect

[`Rect`](#rect)

Area to copy.

#### Returns

[`RgbaImage`](#rgbaimage)

A new image of the rectangle's size.

***

### encodePng()

```ts
function encodePng(image, options?): Uint8Array;
```

Defined in: [image.ts:232](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L232)

Encodes an image as a PNG file without any platform API.

#### Parameters

##### image

[`RgbaImage`](#rgbaimage)

The image.

##### options?

[`EncodePngOptions`](#encodepngoptions) = `{}`

Compression hook.

#### Returns

`Uint8Array`

The PNG file bytes.

***

### makeCrcTable()

```ts
function makeCrcTable(): Uint32Array;
```

Defined in: [image.ts:151](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L151)

Builds the 256-entry CRC-32 lookup table used by PNG chunks.

#### Returns

`Uint32Array`

The table.

***

### pngChunk()

```ts
function pngChunk(type, body): Uint8Array;
```

Defined in: [image.ts:269](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L269)

Builds one PNG chunk: length, type, data and CRC.

#### Parameters

##### type

`string`

Four-letter chunk type.

##### body

`Uint8Array`

Chunk data.

#### Returns

`Uint8Array`

The chunk bytes.

***

### toRgbaImage()

```ts
function toRgbaImage(pixels): RgbaImage;
```

Defined in: [image.ts:133](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L133)

Converts 8-bit, 16-bit or floating-point RGBA data to an 8-bit
[RgbaImage](#rgbaimage). 8-bit data is copied.

#### Parameters

##### pixels

[`AnyPixelData`](#anypixeldata)

Source pixels.

#### Returns

[`RgbaImage`](#rgbaimage)

The converted image.

***

### zlibStored()

```ts
function zlibStored(raw): Uint8Array;
```

Defined in: [image.ts:184](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L184)

Wraps raw bytes in a zlib stream made of uncompressed ("stored") deflate
blocks. Valid everywhere, but not small.

#### Parameters

##### raw

`Uint8Array`

Bytes to wrap.

#### Returns

`Uint8Array`

The zlib stream.

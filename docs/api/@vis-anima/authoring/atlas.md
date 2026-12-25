[Vis Anima API](../../README.md) / [@vis-anima/authoring](README.md) / atlas

# atlas

Texture atlases: rectangle bin packing (MaxRects, best short side fit)
and assembling packed images into atlas pages.

## Classes

### MaxRectsBin

Defined in: [atlas.ts:45](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L45)

One page under construction, tracked as a list of maximal free
rectangles.

#### Constructors

##### Constructor

```ts
new MaxRectsBin(size, padding): MaxRectsBin;
```

Defined in: [atlas.ts:59](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L59)

Creates an empty bin.

###### Parameters

###### size

`number`

Bin width and height.

###### padding

`number`

Margin kept along the left and top edges; rectangles are inserted already grown by it on their right and bottom.

###### Returns

[`MaxRectsBin`](#maxrectsbin)

#### Properties

##### free

```ts
readonly free: Rect[];
```

Defined in: [atlas.ts:47](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L47)

Free areas; they may overlap each other.

##### padding

```ts
readonly padding: number;
```

Defined in: [atlas.ts:61](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L61)

Margin kept along the left and top edges; rectangles are inserted already grown by it on their right and bottom.

##### size

```ts
readonly size: number;
```

Defined in: [atlas.ts:60](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L60)

Bin width and height.

##### usedHeight

```ts
usedHeight: number = 0;
```

Defined in: [atlas.ts:51](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L51)

Bottommost used pixel (exclusive), including padding.

##### usedWidth

```ts
usedWidth: number = 0;
```

Defined in: [atlas.ts:49](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L49)

Rightmost used pixel (exclusive), including padding.

#### Methods

##### insert()

```ts
insert(width, height): Point | null;
```

Defined in: [atlas.ts:74](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L74)

Finds the free spot that leaves the smallest leftover on its shorter
side, and claims it.

###### Parameters

###### width

`number`

Width including padding.

###### height

`number`

Height including padding.

###### Returns

[`Point`](image.md#point) \| `null`

The top-left corner, or `null` when the rectangle does not fit.

##### split()

```ts
split(used): void;
```

Defined in: [atlas.ts:104](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L104)

Removes a newly used rectangle from the free list, replacing every free
rectangle it overlaps with the up to four pieces left around it.

###### Parameters

###### used

[`Rect`](image.md#rect)

The area just placed.

###### Returns

`void`

## Interfaces

### Atlas

Defined in: [atlas.ts:246](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L246)

Result of [buildAtlas](#buildatlas).

#### Properties

##### pages

```ts
pages: RgbaImage[];
```

Defined in: [atlas.ts:248](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L248)

The atlas page images.

##### placements

```ts
placements: Placement[];
```

Defined in: [atlas.ts:250](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L250)

Where each input image went, in input order.

***

### PackOptions

Defined in: [atlas.ts:18](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L18)

Options for [packRectangles](#packrectangles) and [buildAtlas](#buildatlas).

#### Properties

##### maxSize?

```ts
maxSize?: number;
```

Defined in: [atlas.ts:20](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L20)

Largest page width and height. Defaults to 2048.

##### padding?

```ts
padding?: number;
```

Defined in: [atlas.ts:22](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L22)

Empty pixels kept between rectangles and around each page's edges. Defaults to 2.

##### powerOfTwo?

```ts
powerOfTwo?: boolean;
```

Defined in: [atlas.ts:24](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L24)

Round page sizes up to powers of two. Defaults to true.

***

### PackResult

Defined in: [atlas.ts:34](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L34)

Result of [packRectangles](#packrectangles).

#### Properties

##### pages

```ts
pages: Size[];
```

Defined in: [atlas.ts:38](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L38)

Size of each page.

##### placements

```ts
placements: Placement[];
```

Defined in: [atlas.ts:36](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L36)

One placement per input size, in input order.

***

### Placement

Defined in: [atlas.ts:28](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L28)

Where one rectangle was placed.

#### Extends

- [`Rect`](image.md#rect)

#### Properties

##### height

```ts
height: number;
```

Defined in: [image.ts:28](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L28)

Height.

###### Inherited from

[`Rect`](image.md#rect).[`height`](image.md#height-1)

##### page

```ts
page: number;
```

Defined in: [atlas.ts:30](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L30)

Index of the page it is on.

##### width

```ts
width: number;
```

Defined in: [image.ts:26](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L26)

Width.

###### Inherited from

[`Rect`](image.md#rect).[`width`](image.md#width-1)

##### x

```ts
x: number;
```

Defined in: [image.ts:22](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L22)

Left edge.

###### Inherited from

[`Rect`](image.md#rect).[`x`](image.md#x-1)

##### y

```ts
y: number;
```

Defined in: [image.ts:24](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/image.ts#L24)

Top edge.

###### Inherited from

[`Rect`](image.md#rect).[`y`](image.md#y-1)

***

### Size

Defined in: [atlas.ts:10](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L10)

Width and height of something to pack.

#### Properties

##### height

```ts
height: number;
```

Defined in: [atlas.ts:14](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L14)

Height in pixels.

##### width

```ts
width: number;
```

Defined in: [atlas.ts:12](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L12)

Width in pixels.

## Functions

### atlasUvs()

```ts
function atlasUvs(
   positions, 
   placement, 
   page
): Float32Array;
```

Defined in: [atlas.ts:279](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L279)

Maps positions in an image's own pixel space to texture coordinates on the
atlas page it was packed onto.

#### Parameters

##### positions

`ArrayLike`\<`number`\>

x, y pairs in the source image's pixels.

##### placement

[`Rect`](image.md#rect)

Where the image sits on its page.

##### page

[`Size`](#size-1)

Size of that page.

#### Returns

`Float32Array`

u, v pairs from 0 to 1 across the page.

***

### buildAtlas()

```ts
function buildAtlas(images, options?): Atlas;
```

Defined in: [atlas.ts:260](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L260)

Packs images and draws them onto atlas pages.

#### Parameters

##### images

readonly [`RgbaImage`](image.md#rgbaimage)[]

Images to pack.

##### options?

[`PackOptions`](#packoptions) = `{}`

Page size, padding and rounding.

#### Returns

[`Atlas`](#atlas)

The pages and where each image went.

***

### nextPowerOfTwo()

```ts
function nextPowerOfTwo(n): number;
```

Defined in: [atlas.ts:170](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L170)

Rounds up to the next power of two.

#### Parameters

##### n

`number`

A positive number.

#### Returns

`number`

The smallest power of two not below `n`.

***

### packRectangles()

```ts
function packRectangles(sizes, options?): PackResult;
```

Defined in: [atlas.ts:187](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L187)

Packs rectangles onto as few pages as needed. Larger rectangles are placed
first; each page is filled with the MaxRects best-short-side-fit rule.
Rectangles never overlap, and at least `padding` empty pixels separate
them from each other and from the page edges.

#### Parameters

##### sizes

readonly [`Size`](#size-1)[]

Rectangles to place. Zero-sized entries get a zero-sized placement at the padding corner of page 0.

##### options?

[`PackOptions`](#packoptions) = `{}`

Page size, padding and rounding.

#### Returns

[`PackResult`](#packresult)

One placement per input, and the page sizes.

#### Throws

When a rectangle cannot fit on an empty page.

***

### rectContains()

```ts
function rectContains(outer, inner): boolean;
```

Defined in: [atlas.ts:155](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L155)

Tells whether `outer` fully contains `inner`.

#### Parameters

##### outer

[`Rect`](image.md#rect)

Possible container.

##### inner

[`Rect`](image.md#rect)

Possibly contained rectangle.

#### Returns

`boolean`

True when `inner` lies inside `outer`.

***

### rectsOverlap()

```ts
function rectsOverlap(a, b): boolean;
```

Defined in: [atlas.ts:144](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/atlas.ts#L144)

Tells whether two rectangles share any area.

#### Parameters

##### a

[`Rect`](image.md#rect)

First rectangle.

##### b

[`Rect`](image.md#rect)

Second rectangle.

#### Returns

`boolean`

True when their interiors intersect.

[Vis Anima API](../../README.md) / [@vis-anima/authoring](README.md) / automesh

# automesh

Auto-meshing: turns the opaque area of an image into a triangle mesh.

The steps are:
1. Threshold the alpha channel into a mask and grow it by a small margin,
   so the mesh covers soft, anti-aliased edges.
2. Trace the mask's outline along pixel edges into closed loops (outer
   outlines and holes).
3. Simplify each loop (Douglas-Peucker) and split long edges.
4. Scatter interior points on a staggered grid, so the mesh has vertices
   to deform with.
5. Triangulate with a constrained Delaunay triangulation that keeps the
   loops as edges and drops faces outside them.

## Interfaces

### AutoMeshOptions

Defined in: [automesh.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L29)

Options for [autoMesh](#automesh).

#### Properties

##### alphaThreshold?

```ts
alphaThreshold?: number;
```

Defined in: [automesh.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L31)

Pixels with alpha above this value count as opaque. Defaults to 8.

##### margin?

```ts
margin?: number;
```

Defined in: [automesh.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L37)

Pixels to grow the opaque area by before tracing, so the mesh keeps a
little transparent border and simplification never cuts into the art.
Defaults to 2. Keep the atlas padding larger than this.

##### maxEdgeLength?

```ts
maxEdgeLength?: number;
```

Defined in: [automesh.ts:50](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L50)

Outline edges longer than this are split. Defaults to `spacing`.

##### minHoleArea?

```ts
minHoleArea?: number;
```

Defined in: [automesh.ts:52](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L52)

Holes smaller than this area (pixels squared) are filled in. Defaults to 16.

##### minIslandArea?

```ts
minIslandArea?: number;
```

Defined in: [automesh.ts:54](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L54)

Separate islands smaller than this area (pixels squared) are dropped. Defaults to 0 (keep all).

##### spacing?

```ts
spacing?: number;
```

Defined in: [automesh.ts:48](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L48)

Spacing of interior points in pixels. Smaller values give denser meshes
that bend more smoothly. Defaults to a sixth of the image's larger side,
at least 8.

##### tolerance?

```ts
tolerance?: number;
```

Defined in: [automesh.ts:42](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L42)

Largest distance, in pixels, a simplified outline may stray from the
traced one. Defaults to 1.5; values below `margin` keep the art covered.

***

### Mask

Defined in: [automesh.ts:61](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L61)

A filled-or-not mask over a grid.

#### Properties

##### cells

```ts
cells: Uint8Array;
```

Defined in: [automesh.ts:67](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L67)

One byte per cell, 1 for filled.

##### height

```ts
height: number;
```

Defined in: [automesh.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L65)

Height in cells.

##### width

```ts
width: number;
```

Defined in: [automesh.ts:63](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L63)

Width in cells.

***

### MeshGeometry

Defined in: [automesh.ts:21](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L21)

Triangle mesh geometry in an image's pixel space.

#### Properties

##### indices

```ts
indices: Uint16Array;
```

Defined in: [automesh.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L25)

Triangle vertex indices, three per triangle.

##### positions

```ts
positions: Float32Array;
```

Defined in: [automesh.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L23)

Vertex positions as x, y pairs, in pixels from the image's top-left corner.

## Type Aliases

### Loop

```ts
type Loop = number[];
```

Defined in: [automesh.ts:58](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L58)

A closed outline as x, y pairs, without repeating the first point.

## Functions

### alphaMask()

```ts
function alphaMask(
   image, 
   alphaThreshold, 
   pad, 
   margin
): Mask;
```

Defined in: [automesh.ts:80](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L80)

Builds the alpha mask of an image, with `pad` empty cells around it, and
grows it by `margin` pixels.

#### Parameters

##### image

[`RgbaImage`](image.md#rgbaimage)

The image.

##### alphaThreshold

`number`

Opaque if alpha is above this.

##### pad

`number`

Empty border to add on each side.

##### margin

`number`

Radius to grow the filled area by.

#### Returns

[`Mask`](#mask)

The mask; cell (x, y) is image pixel (x - pad, y - pad).

***

### autoMesh()

```ts
function autoMesh(image, options?): MeshGeometry | null;
```

Defined in: [automesh.ts:529](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L529)

Builds a triangle mesh covering the opaque area of an image.

The mesh covers every pixel with alpha above the threshold and stays
within about `margin` pixels of them. Positions are in the image's pixel
space, so a caller can offset them into canvas space and map them into an
atlas with `atlasUvs` (in the atlas module).

#### Parameters

##### image

[`RgbaImage`](image.md#rgbaimage)

The image, usually one layer cropped to its content.

##### options?

[`AutoMeshOptions`](#automeshoptions) = `{}`

Thresholds, margin and density.

#### Returns

[`MeshGeometry`](#meshgeometry) \| `null`

The mesh, or `null` when the image has no opaque pixels.

#### Throws

When the mesh would need more than 65535 vertices.

***

### compactMesh()

```ts
function compactMesh(mesh): MeshGeometry;
```

Defined in: [automesh.ts:591](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L591)

Removes vertices no triangle uses and renumbers the rest.

#### Parameters

##### mesh

[`MeshGeometry`](#meshgeometry)

The mesh.

#### Returns

[`MeshGeometry`](#meshgeometry)

A mesh with only used vertices.

***

### dilateMask()

```ts
function dilateMask(mask, radius): Mask;
```

Defined in: [automesh.ts:107](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L107)

Grows the filled area of a mask by a disk.

#### Parameters

##### mask

[`Mask`](#mask)

The mask.

##### radius

`number`

Disk radius in cells.

#### Returns

[`Mask`](#mask)

A new, grown mask.

***

### loopEdges()

```ts
function loopEdges(loops): number[][];
```

Defined in: [automesh.ts:428](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L428)

Lists every edge of every loop as [x1, y1, x2, y2].

#### Parameters

##### loops

readonly [`Loop`](#loop)[]

The loops.

#### Returns

`number`[][]

The edges.

***

### loopsSelfIntersect()

```ts
function loopsSelfIntersect(loops): boolean;
```

Defined in: [automesh.ts:447](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L447)

Tells whether any two edges of a set of loops cross. Uses a sweep over x
so typical outlines are checked quickly.

#### Parameters

##### loops

readonly [`Loop`](#loop)[]

The loops.

#### Returns

`boolean`

True when some edges intersect.

***

### outlineImage()

```ts
function outlineImage(image, options?): Loop[];
```

Defined in: [automesh.ts:492](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L492)

Traces and simplifies the outline of an image's opaque area, in image
pixel coordinates.

#### Parameters

##### image

[`RgbaImage`](image.md#rgbaimage)

The image.

##### options?

[`AutoMeshOptions`](#automeshoptions) = `{}`

Tracing options; see [AutoMeshOptions](#automeshoptions).

#### Returns

[`Loop`](#loop)[]

Outer loops (positive area) and holes (negative area). Empty when the image has no opaque pixels.

***

### pointInLoops()

```ts
function pointInLoops(
   x, 
   y, 
   loops
): boolean;
```

Defined in: [automesh.ts:469](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L469)

Even-odd point-in-polygon test over several loops (holes included).

#### Parameters

##### x

`number`

Point x.

##### y

`number`

Point y.

##### loops

readonly [`Loop`](#loop)[]

The loops.

#### Returns

`boolean`

True when the point is inside the filled area.

***

### pointSegmentDistance()

```ts
function pointSegmentDistance(
   px, 
   py, 
   ax, 
   ay, 
   bx, 
   by
): number;
```

Defined in: [automesh.ts:260](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L260)

Distance from a point to a line segment.

#### Parameters

##### px

`number`

Point x.

##### py

`number`

Point y.

##### ax

`number`

Segment start x.

##### ay

`number`

Segment start y.

##### bx

`number`

Segment end x.

##### by

`number`

Segment end y.

#### Returns

`number`

The distance.

***

### quadMesh()

```ts
function quadMesh(width, height): MeshGeometry;
```

Defined in: [automesh.ts:615](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L615)

Builds a mesh of two triangles covering a rectangle. Useful as a fallback.

#### Parameters

##### width

`number`

Rectangle width.

##### height

`number`

Rectangle height.

#### Returns

[`MeshGeometry`](#meshgeometry)

The mesh, with corners at (0, 0) and (width, height).

***

### removeDiagonalContacts()

```ts
function removeDiagonalContacts(mask): void;
```

Defined in: [automesh.ts:147](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L147)

Fills in diagonal "checkerboard" 2x2 patterns, where two filled cells meet
only at a corner. Afterwards every outline corner has a single way on, so
traced loops never touch each other. Modifies the mask in place.

#### Parameters

##### mask

[`Mask`](#mask)

The mask.

#### Returns

`void`

***

### segmentsIntersect()

```ts
function segmentsIntersect(a, b): boolean;
```

Defined in: [automesh.ts:364](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L364)

Tells whether two segments cross or touch, other than at a shared
endpoint of neighbouring edges.

#### Parameters

##### a

readonly `number`[]

Segment as [x1, y1, x2, y2].

##### b

readonly `number`[]

Segment as [x1, y1, x2, y2].

#### Returns

`boolean`

True when they intersect.

***

### signedArea()

```ts
function signedArea(loop): number;
```

Defined in: [automesh.ts:239](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L239)

Computes a loop's signed area with the shoelace formula. With y pointing
down, loops that run clockwise on screen are positive.

#### Parameters

##### loop

[`Loop`](#loop)

The loop.

#### Returns

`number`

The signed area.

***

### simplifyLoop()

```ts
function simplifyLoop(loop, tolerance): Loop;
```

Defined in: [automesh.ts:284](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L284)

Simplifies a closed loop with the Douglas-Peucker algorithm: removes
points while the result stays within `tolerance` of the original.

#### Parameters

##### loop

[`Loop`](#loop)

The loop.

##### tolerance

`number`

Largest allowed deviation in pixels.

#### Returns

[`Loop`](#loop)

The simplified loop (at least three points when the input had them).

***

### subdivideLoop()

```ts
function subdivideLoop(loop, maxLength): Loop;
```

Defined in: [automesh.ts:340](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L340)

Inserts points along edges longer than `maxLength`, spacing them evenly.

#### Parameters

##### loop

[`Loop`](#loop)

The loop.

##### maxLength

`number`

Longest allowed edge.

#### Returns

[`Loop`](#loop)

The subdivided loop.

***

### traceOutlines()

```ts
function traceOutlines(mask): Loop[];
```

Defined in: [automesh.ts:177](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/automesh.ts#L177)

Traces the outlines of a mask's filled area along cell edges. Outer
outlines run clockwise on screen (positive [signedArea](#signedarea)), holes run
the other way. Collinear points are left out, so each point is a corner.
Call [removeDiagonalContacts](#removediagonalcontacts) first.

#### Parameters

##### mask

[`Mask`](#mask)

The mask, with no diagonal contacts.

#### Returns

[`Loop`](#loop)[]

The loops, in cell-corner coordinates.

[Vis Anima API](../../README.md) / [@vis-anima/authoring](README.md) / mesh-edit

# mesh-edit

Mesh editing: adding, removing and moving the vertices of an art mesh, and
replacing its triangles, while every keyform keeps its shape.

Edits happen in the art's own pixel space: texture coordinates times the
texture's size, where the picture never moves. A vertex that is added or
moved there takes, in every keyform, the position that spot of the art
already had: the old mesh is sampled at it (inside a triangle, by its
barycentric weights; outside, by extending the nearest triangle). Vertices
an edit does not touch keep their exact positions. Triangles are rebuilt
with a constrained Delaunay triangulation that keeps the mesh's outline.

```ts
const size = [1024, 1024] as const; // the texture's size in pixels
const { mesh: denser } = addMeshVertex(mesh, 0.42, 0.37, size);
const smaller = removeMeshVertices(denser, [3, 4], size);
```

## Classes

### MeshEditError

Defined in: [mesh-edit.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L33)

Why a mesh edit could not be made; the message is meant for the user.

#### Extends

- `Error`

#### Constructors

##### Constructor

```ts
new MeshEditError(message): MeshEditError;
```

Defined in: [mesh-edit.ts:39](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L39)

Creates the error.

###### Parameters

###### message

`string`

What went wrong, for the user.

###### Returns

[`MeshEditError`](#meshediterror)

###### Overrides

`Error.constructor`

## Interfaces

### AddedVertex

Defined in: [mesh-edit.ts:357](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L357)

The result of adding a vertex.

#### Properties

##### index

```ts
index: number;
```

Defined in: [mesh-edit.ts:361](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L361)

The new vertex's index.

##### mesh

```ts
mesh: ArtMesh;
```

Defined in: [mesh-edit.ts:359](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L359)

The edited mesh.

***

### CutResult

Defined in: [mesh-edit.ts:663](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L663)

The result of [cutMesh](#cutmesh).

#### Properties

##### meshes

```ts
meshes: ArtMesh[];
```

Defined in: [mesh-edit.ts:665](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L665)

One mesh per piece that has triangles, in piece order.

##### origins

```ts
origins: number[][];
```

Defined in: [mesh-edit.ts:667](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L667)

For each of those meshes, the original vertex behind each of its vertices.

***

### MeshLocation

Defined in: [mesh-edit.ts:49](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L49)

Where a point lies relative to a triangle mesh.

#### Properties

##### inside

```ts
inside: boolean;
```

Defined in: [mesh-edit.ts:55](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L55)

True when the point is inside the triangle (edges included).

##### triangle

```ts
triangle: number;
```

Defined in: [mesh-edit.ts:51](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L51)

Index of the triangle (not of its first index).

##### weights

```ts
weights: [number, number, number];
```

Defined in: [mesh-edit.ts:53](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L53)

Barycentric weights of the triangle's three corners; some are negative outside it.

***

### MeshPiece

Defined in: [mesh-edit.ts:655](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L655)

The id and name of a piece cut by [cutMesh](#cutmesh).

#### Properties

##### id

```ts
id: string;
```

Defined in: [mesh-edit.ts:657](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L657)

The piece's mesh id.

##### name

```ts
name: string;
```

Defined in: [mesh-edit.ts:659](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L659)

The piece's mesh name.

***

### SliceResult

Defined in: [mesh-edit.ts:753](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L753)

The result of [sliceMesh](#slicemesh).

#### Properties

##### mesh

```ts
mesh: ArtMesh;
```

Defined in: [mesh-edit.ts:755](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L755)

The sliced mesh.

##### positions

```ts
positions: Float32Array;
```

Defined in: [mesh-edit.ts:757](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L757)

The positions the line was drawn over, with the new vertices added.

## Type Aliases

### ArtSize

```ts
type ArtSize = readonly [width: number, height: number];
```

Defined in: [mesh-edit.ts:46](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L46)

A texture's width and height in pixels, which turn texture coordinates into art pixels.

## Variables

### MAX\_MESH\_VERTICES

```ts
const MAX_MESH_VERTICES: 65535 = 65535;
```

Defined in: [mesh-edit.ts:63](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L63)

Most vertices a mesh can have: indices are 16-bit.

***

### MIN\_VERTEX\_SPACING

```ts
const MIN_VERTEX_SPACING: 0.5 = 0.5;
```

Defined in: [mesh-edit.ts:61](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L61)

Two vertices closer than this, in art pixels, count as the same place.

## Functions

### addMeshVertex()

```ts
function addMeshVertex(
   mesh, 
   u, 
   v, 
   size
): AddedVertex;
```

Defined in: [mesh-edit.ts:375](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L375)

Adds a vertex. Inside the mesh it becomes an interior point; outside, it
joins the outline at the nearest edge, so the mesh grows to cover it.

#### Parameters

##### mesh

[`ArtMesh`](../core/model.md#artmesh)

The mesh.

##### u

`number`

Texture u of the new vertex.

##### v

`number`

Texture v of the new vertex.

##### size

[`ArtSize`](#artsize)

The texture's size.

#### Returns

[`AddedVertex`](#addedvertex)

The edited mesh and the new vertex's index.

#### Throws

MeshEditError when the vertex would sit on another or make the outline cross itself.

***

### artToUvs()

```ts
function artToUvs(points, size): Float32Array;
```

Defined in: [mesh-edit.ts:207](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L207)

Turns art pixels into texture coordinates.

#### Parameters

##### points

`ArrayLike`\<`number`\>

Pixel positions as x, y pairs.

##### size

[`ArtSize`](#artsize)

The texture's size.

#### Returns

`Float32Array`

Texture coordinates as u, v pairs.

***

### barycentric()

```ts
function barycentric(
   points, 
   indices, 
   triangle, 
   x, 
   y
): [number, number, number] | null;
```

Defined in: [mesh-edit.ts:75](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L75)

Barycentric weights of a point in one triangle.

#### Parameters

##### points

`ArrayLike`\<`number`\>

Vertex positions as x, y pairs.

##### indices

`ArrayLike`\<`number`\>

Triangle vertex indices.

##### triangle

`number`

Which triangle.

##### x

`number`

Point x.

##### y

`number`

Point y.

#### Returns

\[`number`, `number`, `number`\] \| `null`

The weights, or null for a degenerate (zero-area) triangle.

***

### cutMesh()

```ts
function cutMesh(
   mesh, 
   groups, 
   pieces
): CutResult;
```

Defined in: [mesh-edit.ts:681](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L681)

Cuts a mesh into pieces along triangle edges. Each triangle goes to the
piece its group names; a vertex on the cut is copied into every piece
that uses it, so the pieces can then move apart (and be glued back
together with [seamPairs](#seampairs)). Every keyform is kept.

#### Parameters

##### mesh

[`ArtMesh`](../core/model.md#artmesh)

The mesh.

##### groups

`ArrayLike`\<`number`\>

The piece of each triangle (index into `pieces`).

##### pieces

readonly [`MeshPiece`](#meshpiece)[]

Id and name for each piece.

#### Returns

[`CutResult`](#cutresult)

The pieces that got triangles, and where their vertices came from.

***

### interpolate()

```ts
function interpolate(
   points, 
   indices, 
   at
): [number, number];
```

Defined in: [mesh-edit.ts:169](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L169)

Combines a triangle's corners by barycentric weights.

#### Parameters

##### points

`ArrayLike`\<`number`\>

Vertex positions as x, y pairs.

##### indices

`ArrayLike`\<`number`\>

Triangle vertex indices.

##### at

[`MeshLocation`](#meshlocation)

The triangle and weights.

#### Returns

\[`number`, `number`\]

The point.

***

### locatePoint()

```ts
function locatePoint(
   points, 
   indices, 
   x, 
   y
): MeshLocation | null;
```

Defined in: [mesh-edit.ts:109](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L109)

Finds the triangle a point is in or, outside the mesh, the nearest one.

#### Parameters

##### points

`ArrayLike`\<`number`\>

Vertex positions as x, y pairs.

##### indices

`ArrayLike`\<`number`\>

Triangle vertex indices.

##### x

`number`

Point x.

##### y

`number`

Point y.

#### Returns

[`MeshLocation`](#meshlocation) \| `null`

The triangle and weights, or null when the mesh has no usable triangle.

***

### mapPoint()

```ts
function mapPoint(
   from, 
   to, 
   indices, 
   x, 
   y
): [number, number] | null;
```

Defined in: [mesh-edit.ts:150](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L150)

Carries a point from one placement of a mesh to another: finds it among
the triangles of `from` and returns the same spot among those of `to`.
Turns a click on the posed mesh into art coordinates, for example.

#### Parameters

##### from

`ArrayLike`\<`number`\>

Vertex positions the point is given in.

##### to

`ArrayLike`\<`number`\>

The same vertices in the other placement.

##### indices

`ArrayLike`\<`number`\>

Triangle vertex indices, shared by both.

##### x

`number`

Point x in `from`.

##### y

`number`

Point y in `from`.

#### Returns

\[`number`, `number`\] \| `null`

The point in `to`, or null when the mesh has no usable triangle.

***

### meshIslands()

```ts
function meshIslands(indices, vertexCount): number[][];
```

Defined in: [mesh-edit.ts:570](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L570)

Groups a mesh's vertices into islands: sets of vertices joined by
triangles. Art with separate shapes on one layer (both hands, both eyes)
meshes into one island per shape.

#### Parameters

##### indices

`ArrayLike`\<`number`\>

Triangle vertex indices.

##### vertexCount

`number`

Number of vertices.

#### Returns

`number`[][]

Each island's vertices in ascending order; islands ordered by
  their first vertex. Vertices in no triangle are left out.

***

### meshOutlines()

```ts
function meshOutlines(indices): number[][];
```

Defined in: [mesh-edit.ts:223](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L223)

Finds a mesh's outlines: closed loops of the edges that belong to only
one triangle. Outer edges and the edges of holes both count.

#### Parameters

##### indices

`ArrayLike`\<`number`\>

Triangle vertex indices.

#### Returns

`number`[][]

Loops of vertex indices, each without repeating its first vertex.

***

### moveMeshVertices()

```ts
function moveMeshVertices(
   mesh, 
   moves, 
   size
): ArtMesh;
```

Defined in: [mesh-edit.ts:488](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L488)

Moves vertices across the art. The picture stays where it is; each moved
vertex takes, in every keyform, the position its new spot of the art had.

#### Parameters

##### mesh

[`ArtMesh`](../core/model.md#artmesh)

The mesh.

##### moves

`ReadonlyMap`\<`number`, readonly \[`number`, `number`\]\>

New texture coordinates by vertex index.

##### size

[`ArtSize`](#artsize)

The texture's size.

#### Returns

[`ArtMesh`](../core/model.md#artmesh)

The edited mesh.

#### Throws

MeshEditError when a vertex would land on another or outside the
  mesh, or the outline would cross itself.

***

### remeshArtMesh()

```ts
function remeshArtMesh(
   mesh, 
   page, 
   options?
): ArtMesh;
```

Defined in: [mesh-edit.ts:514](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L514)

Rebuilds a mesh from its art, as the PSD import does, with a new density.
Only the pixels the mesh already covers are used, so neighbours in the
texture atlas never leak in.

#### Parameters

##### mesh

[`ArtMesh`](../core/model.md#artmesh)

The mesh.

##### page

[`RgbaImage`](image.md#rgbaimage)

The texture page the mesh samples.

##### options?

[`AutoMeshOptions`](automesh.md#automeshoptions) = `{}`

Auto-mesh options; `spacing` sets the density.

#### Returns

[`ArtMesh`](../core/model.md#artmesh)

The rebuilt mesh.

#### Throws

MeshEditError when the mesh covers no opaque pixels.

***

### removeMeshVertices()

```ts
function removeMeshVertices(
   mesh, 
   remove, 
   size
): ArtMesh;
```

Defined in: [mesh-edit.ts:421](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L421)

Removes vertices. A vertex on the outline is cut out of it, so the
outline runs straight between its neighbours; an island whose outline
loses every vertex goes too.

#### Parameters

##### mesh

[`ArtMesh`](../core/model.md#artmesh)

The mesh.

##### remove

readonly `number`[]

Indices of the vertices to remove.

##### size

[`ArtSize`](#artsize)

The texture's size.

#### Returns

[`ArtMesh`](../core/model.md#artmesh)

The edited mesh.

#### Throws

MeshEditError when an outline would keep fewer than three
  vertices, nothing would be left, or the outline would cross itself.

***

### resampleMesh()

```ts
function resampleMesh(
   mesh, 
   uvs, 
   indices, 
   size, 
   sources?
): ArtMesh;
```

Defined in: [mesh-edit.ts:325](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L325)

Gives a mesh new vertices and triangles, working out every keyform's
positions from the old mesh: a vertex that comes from an old one keeps its
positions exactly; any other takes the positions its spot of the art had.

#### Parameters

##### mesh

[`ArtMesh`](../core/model.md#artmesh)

The mesh before the edit.

##### uvs

`Float32Array`

The new texture coordinates, one pair per new vertex.

##### indices

`Uint16Array`

The new triangles.

##### size

[`ArtSize`](#artsize)

The texture's size.

##### sources?

`ArrayLike`\<`number`\>

For each new vertex, the old vertex it is, or -1 for none. Omitted means none.

#### Returns

[`ArtMesh`](../core/model.md#artmesh)

The edited mesh.

#### Throws

MeshEditError when the old mesh has no usable triangle to sample.

***

### seamPairs()

```ts
function seamPairs(first, second): number[];
```

Defined in: [mesh-edit.ts:742](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L742)

The vertices two pieces of a [cutMesh](#cutmesh) share along their cut, as
glue pairs.

#### Parameters

##### first

readonly `number`[]

The first piece's origins.

##### second

readonly `number`[]

The second piece's origins.

#### Returns

`number`[]

Flat pairs: a vertex of the first piece, then its copy in the second.

***

### sliceMesh()

```ts
function sliceMesh(
   mesh, 
   positions, 
   a, 
   b
): SliceResult;
```

Defined in: [mesh-edit.ts:775](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L775)

Slices a mesh along a straight line: every triangle the line crosses is
split into smaller ones, with new vertices where the line meets its edges,
so that no triangle lies on both sides. The new vertices' texture
coordinates and keyform positions are interpolated along the edges, so the
mesh looks the same in every keyform. Afterwards the mesh can be cut
cleanly along the line with [cutMesh](#cutmesh).

#### Parameters

##### mesh

[`ArtMesh`](../core/model.md#artmesh)

The mesh.

##### positions

`Float32Array`

The vertex positions the line is drawn over, such as one keyform's.

##### a

readonly \[`number`, `number`\]

A point on the line.

##### b

readonly \[`number`, `number`\]

Another point on the line.

#### Returns

[`SliceResult`](#sliceresult)

The sliced mesh, and the positions with the new vertices added.

#### Throws

MeshEditError when the mesh would get too many vertices.

***

### subMesh()

```ts
function subMesh(
   mesh, 
   vertices, 
   id, 
   name
): ArtMesh;
```

Defined in: [mesh-edit.ts:614](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L614)

A mesh made of some of another mesh's vertices and the triangles between
them, with every keyform kept. Used to split a mesh into pieces.

#### Parameters

##### mesh

[`ArtMesh`](../core/model.md#artmesh)

The mesh.

##### vertices

readonly `number`[]

Vertices to keep; triangles using any other are dropped.

##### id

`string`

The new mesh's id.

##### name

`string`

The new mesh's name.

#### Returns

[`ArtMesh`](../core/model.md#artmesh)

The new mesh.

#### Throws

MeshEditError when no triangle is left.

***

### triangulateOutlines()

```ts
function triangulateOutlines(points, loops): Uint16Array;
```

Defined in: [mesh-edit.ts:273](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L273)

Triangulates points inside outlines: a constrained Delaunay triangulation
that keeps every outline edge and fills only the inside (holes stay empty).

#### Parameters

##### points

`ArrayLike`\<`number`\>

Vertex positions as x, y pairs, in art pixels.

##### loops

readonly (readonly `number`[])[]

Outlines as loops of vertex indices.

#### Returns

`Uint16Array`

Triangle vertex indices.

#### Throws

MeshEditError when two vertices share a place, an outline crosses
  itself or another, or a vertex lies outside every outline.

***

### uvsToArt()

```ts
function uvsToArt(uvs, size): Float32Array;
```

Defined in: [mesh-edit.ts:191](https://github.com/theyoshix/vis-anima/blob/main/packages/authoring/src/mesh-edit.ts#L191)

Turns texture coordinates into art pixels.

#### Parameters

##### uvs

`ArrayLike`\<`number`\>

Texture coordinates as u, v pairs.

##### size

[`ArtSize`](#artsize)

The texture's size.

#### Returns

`Float32Array`

Pixel positions as x, y pairs.

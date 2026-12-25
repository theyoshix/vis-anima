[Vis Anima API](../../README.md) / [@vis-anima/renderer](README.md) / uploads

# uploads

Keeps each mesh's GPU buffers in step with the mesh, for both backends.

## Classes

### MeshUploads

Defined in: [uploads.ts:26](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/uploads.ts#L26)

GPU buffers by mesh id. A mesh is uploaded the first time it is asked for,
and again whenever its triangles or texture coordinates are new arrays:
an editor that splits, cuts or re-meshes meshes poses the new model without
handing it to the renderer again, and a mesh it adds has a new id.

#### Type Parameters

##### T

`T`

The backend's buffers for one mesh.

#### Constructors

##### Constructor

```ts
new MeshUploads<T>(upload, release): MeshUploads<T>;
```

Defined in: [uploads.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/uploads.ts#L41)

Creates an empty cache.

###### Parameters

###### upload

(`mesh`) => `T`

Creates a mesh's buffers.

###### release

(`buffers`) => `void`

Frees a mesh's buffers.

###### Returns

[`MeshUploads`](#meshuploads)\<`T`\>

#### Methods

##### clear()

```ts
clear(): void;
```

Defined in: [uploads.ts:87](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/uploads.ts#L87)

Frees every mesh's buffers.

###### Returns

`void`

##### get()

```ts
get(mesh): T;
```

Defined in: [uploads.ts:52](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/uploads.ts#L52)

Returns a mesh's buffers, uploading them first when missing or stale.

###### Parameters

###### mesh

[`ArtMesh`](../core/model.md#artmesh)

The mesh.

###### Returns

`T`

Its buffers.

##### peek()

```ts
peek(id): T | undefined;
```

Defined in: [uploads.ts:68](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/uploads.ts#L68)

Returns a mesh's buffers if it was uploaded, without uploading.

###### Parameters

###### id

`string`

The mesh id.

###### Returns

`T` \| `undefined`

The buffers, or undefined.

##### prune()

```ts
prune(keep): void;
```

Defined in: [uploads.ts:77](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/uploads.ts#L77)

Frees the buffers of meshes that are no longer in the model.

###### Parameters

###### keep

`ReadonlyMap`\<`string`, `unknown`\>

Ids of the meshes still in use.

###### Returns

`void`

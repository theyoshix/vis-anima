[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / glue

# glue

Glue at runtime: pulls glued vertex pairs of two posed meshes together.
Runs after every mesh is posed on the canvas, so it closes seams that
deformers opened, whatever moved the two meshes.

## Functions

### applyGlue()

```ts
function applyGlue(glue, positions): void;
```

Defined in: [packages/core/src/glue.ts:20](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/glue.ts#L20)

Pulls one glue's vertex pairs together, in place.

Each pair meets at the point its weight picks between the two vertices;
both move toward it by the glue's intensity. Pairs that name a vertex a
mesh does not have are skipped.

#### Parameters

##### glue

[`Glue`](model.md#glue)

The glue.

##### positions

`ReadonlyMap`\<`string`, `Float32Array`\<`ArrayBufferLike`\>\>

Posed canvas positions by mesh id; changed in place.

#### Returns

`void`

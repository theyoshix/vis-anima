[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / keyform

# keyform

Keyform interpolation: turning the current parameter values into a blend of
the authored keyforms.

## Interfaces

### KeyformWeight

Defined in: [packages/core/src/keyform.ts:10](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/keyform.ts#L10)

One keyform and how much it contributes to the blended result.

#### Properties

##### index

```ts
index: number;
```

Defined in: [packages/core/src/keyform.ts:12](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/keyform.ts#L12)

Index into [KeyformGrid.forms](model.md#forms).

##### weight

```ts
weight: number;
```

Defined in: [packages/core/src/keyform.ts:14](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/keyform.ts#L14)

Contribution from 0 to 1. All weights for one lookup sum to 1.

***

### KeyPosition

Defined in: [packages/core/src/keyform.ts:52](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/keyform.ts#L52)

Where a value falls along a list of keys.

#### Properties

##### lower

```ts
lower: number;
```

Defined in: [packages/core/src/keyform.ts:54](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/keyform.ts#L54)

Index of the key at or below the value.

##### t

```ts
t: number;
```

Defined in: [packages/core/src/keyform.ts:56](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/keyform.ts#L56)

Fraction of the way from `lower` to the next key, 0 to 1 (0 when there is no next key).

## Functions

### blendFloatArrays()

```ts
function blendFloatArrays(
   forms, 
   weights, 
   out?
): Float32Array;
```

Defined in: [packages/core/src/keyform.ts:90](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/keyform.ts#L90)

Blends same-length number arrays (such as vertex positions) by weight.

#### Parameters

##### forms

readonly `Float32Array`\<`ArrayBufferLike`\>[]

The arrays to blend, indexed like [KeyformGrid.forms](model.md#forms).

##### weights

readonly [`KeyformWeight`](#keyformweight)[]

Output of [computeKeyformWeights](#computekeyformweights).

##### out?

`Float32Array`\<`ArrayBufferLike`\>

Optional array to write into; allocated when omitted.

#### Returns

`Float32Array`

The blended array.

***

### computeKeyformWeights()

```ts
function computeKeyformWeights(grid, valueOf): KeyformWeight[];
```

Defined in: [packages/core/src/keyform.ts:28](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/keyform.ts#L28)

Finds which keyforms to blend, and by how much, for the given parameter values.

Uses multilinear interpolation: along each bound parameter the value is
placed between its two nearest keys, and the corners of the resulting cell
are weighted. Values beyond the first or last key are held at that key.

#### Parameters

##### grid

`Pick`\<[`KeyformGrid`](model.md#keyformgrid)\<`unknown`\>, `"parameters"` \| `"keys"`\>

The keyform grid to sample.

##### valueOf

(`id`) => `number`

Returns the current value of a parameter by id.

#### Returns

[`KeyformWeight`](#keyformweight)[]

The keyforms with a non-zero weight. Weights sum to 1.

***

### locateBetweenKeys()

```ts
function locateBetweenKeys(keys, value): KeyPosition;
```

Defined in: [packages/core/src/keyform.ts:66](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/keyform.ts#L66)

Places a value between two neighbouring keys.

#### Parameters

##### keys

readonly `number`[]

Sorted key values.

##### value

`number`

The value to place.

#### Returns

[`KeyPosition`](#keyposition)

The key index at or below the value and the fraction towards the next key.

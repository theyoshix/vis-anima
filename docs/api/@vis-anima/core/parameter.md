[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / parameter

# parameter

Helpers for reading and writing parameter values.

## Functions

### constrainParameterValue()

```ts
function constrainParameterValue(def, value): number;
```

Defined in: [packages/core/src/parameter.ts:18](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/parameter.ts#L18)

Brings a value into a parameter's allowed range.

Values outside the range are clamped, or wrapped around when the parameter
has `repeat` set.

#### Parameters

##### def

[`ParameterDef`](model.md#parameterdef)

The parameter whose range applies.

##### value

`number`

The value to constrain.

#### Returns

`number`

The value, guaranteed to be within `[def.min, def.max]`.

***

### createDefaultParameterValues()

```ts
function createDefaultParameterValues(model): Map<string, number>;
```

Defined in: [packages/core/src/parameter.ts:46](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/parameter.ts#L46)

Creates a map of every parameter in a model set to its default value.

#### Parameters

##### model

`Pick`\<[`Model`](model.md#model), `"parameters"`\>

The model to read parameters from.

#### Returns

`Map`\<`string`, `number`\>

A new map from parameter id to value.

***

### normalizeParameterValue()

```ts
function normalizeParameterValue(def, value): number;
```

Defined in: [packages/core/src/parameter.ts:35](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/parameter.ts#L35)

Maps a parameter value to the range 0 to 1.

#### Parameters

##### def

[`ParameterDef`](model.md#parameterdef)

The parameter whose range applies.

##### value

`number`

A value within the parameter's range.

#### Returns

`number`

0 at `def.min`, 1 at `def.max`, or 0 when the range is empty.

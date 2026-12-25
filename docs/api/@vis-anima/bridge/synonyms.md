[Vis Anima API](../../README.md) / [@vis-anima/bridge](README.md) / synonyms

# synonyms

Expression synonyms: when an app or an LLM asks for a face the model does
not have by that name, the nearest one it does have is used instead. So
`concerned` falls back to `worried`, then `sad`; `shocked` to `surprised`.

## Interfaces

### SoftenedCue

Defined in: [packages/bridge/src/synonyms.ts:175](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/synonyms.ts#L175)

A cue with its intensity word taken off.

#### Properties

##### intensity

```ts
intensity: number;
```

Defined in: [packages/bridge/src/synonyms.ts:179](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/synonyms.ts#L179)

The strength the word gives, from 0 to 1.

##### rest

```ts
rest: string;
```

Defined in: [packages/bridge/src/synonyms.ts:177](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/synonyms.ts#L177)

The cue without the word.

## Variables

### EXPRESSION\_SYNONYMS

```ts
const EXPRESSION_SYNONYMS: Readonly<Record<string, readonly string[]>>;
```

Defined in: [packages/bridge/src/synonyms.ts:14](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/synonyms.ts#L14)

For each expression name, the names to try in order when a model lacks it.
Keys and values are lower case.

***

### INTENSITY\_WORDS

```ts
const INTENSITY_WORDS: Readonly<Record<string, number>>;
```

Defined in: [packages/bridge/src/synonyms.ts:156](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/synonyms.ts#L156)

Words that soften or strengthen an expression in a cue, with the strength
they give: `[a bit sad]` is `sad` at 0.4.

***

### NEUTRAL\_NAMES

```ts
const NEUTRAL_NAMES: readonly string[];
```

Defined in: [packages/bridge/src/synonyms.ts:129](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/synonyms.ts#L129)

Words that mean the resting face when the model has no expression so named.

## Functions

### isNeutralName()

```ts
function isNeutralName(name): boolean;
```

Defined in: [packages/bridge/src/synonyms.ts:147](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/synonyms.ts#L147)

Whether a name asks for the resting face.

#### Parameters

##### name

`string`

The requested name.

#### Returns

`boolean`

True for `neutral`, an empty name, or one of [NEUTRAL\_NAMES](#neutral_names).

***

### resolveExpressionName()

```ts
function resolveExpressionName(name, available): string | undefined;
```

Defined in: [packages/bridge/src/synonyms.ts:104](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/synonyms.ts#L104)

Finds the expression to use for a requested name: the model's own one of
that name (ignoring case), or else the first synonym it has; then the same
for the name's base form (`smiles`, `laughing`, `blushes`).

#### Parameters

##### name

`string`

The requested name.

##### available

readonly `string`[]

The model's expression names.

#### Returns

`string` \| `undefined`

The model's name to use, or undefined when nothing fits.

***

### splitIntensity()

```ts
function splitIntensity(text): SoftenedCue | undefined;
```

Defined in: [packages/bridge/src/synonyms.ts:188](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/synonyms.ts#L188)

Splits a leading intensity word off a cue: `a bit sad` gives `sad` at 0.4.

#### Parameters

##### text

`string`

Lower-case cue text.

#### Returns

[`SoftenedCue`](#softenedcue) \| `undefined`

The rest of the text and the strength, or undefined when there is no such word.

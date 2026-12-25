[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / expression

# expression

Expression blending: layering named expressions over parameter values,
with cross-fades when the expression changes. Times are in seconds.

## Classes

### ExpressionPlayer

Defined in: [packages/core/src/expression.ts:53](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L53)

Plays one expression at a time, cross-fading between them.

#### Constructors

##### Constructor

```ts
new ExpressionPlayer(): ExpressionPlayer;
```

###### Returns

[`ExpressionPlayer`](#expressionplayer)

#### Accessors

##### current

###### Get Signature

```ts
get current(): Expression | null;
```

Defined in: [packages/core/src/expression.ts:61](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L61)

The expression currently fading in or shown.

###### Returns

[`Expression`](behaviour.md#expression) \| `null`

The expression, or null for none.

#### Methods

##### apply()

```ts
apply(
   time, 
   get, 
   set
): void;
```

Defined in: [packages/core/src/expression.ts:99](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L99)

Layers the active expressions over parameter values.

###### Parameters

###### time

`number`

The current time in seconds.

###### get

(`id`) => `number`

Reads a parameter's current value.

###### set

(`id`, `value`) => `void`

Writes a parameter's new value.

###### Returns

`void`

##### set()

```ts
set(
   expression, 
   time, 
   fadeSeconds?, 
   intensity?
): void;
```

Defined in: [packages/core/src/expression.ts:74](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L74)

Switches expression. The previous one fades out while the new one fades in.

###### Parameters

###### expression

[`Expression`](behaviour.md#expression) \| `null`

The new expression, or null to return to neutral.

###### time

`number`

The current time in seconds.

###### fadeSeconds?

`number`

Overrides both fade times when given.

###### intensity?

`number` = `1`

Strength from 0 (none) to 1 (as authored). Defaults to 1.

###### Returns

`void`

## Interfaces

### ActiveExpression

Defined in: [packages/core/src/expression.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L37)

An expression fading in or out.

#### Properties

##### expression

```ts
expression: Expression;
```

Defined in: [packages/core/src/expression.ts:39](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L39)

The expression.

##### fadeIn

```ts
fadeIn: number;
```

Defined in: [packages/core/src/expression.ts:43](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L43)

Fade-in seconds.

##### fadeOut

```ts
fadeOut: number;
```

Defined in: [packages/core/src/expression.ts:47](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L47)

Fade-out seconds.

##### intensity

```ts
intensity: number;
```

Defined in: [packages/core/src/expression.ts:49](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L49)

Strength from 0 to 1, multiplying the fade weight.

##### start

```ts
start: number;
```

Defined in: [packages/core/src/expression.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L41)

When it started, in seconds.

##### stop?

```ts
stop?: number;
```

Defined in: [packages/core/src/expression.ts:45](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L45)

When it began fading out, in seconds.

## Functions

### blendExpressionValue()

```ts
function blendExpressionValue(
   current, 
   value, 
   blend, 
   weight
): number;
```

Defined in: [packages/core/src/expression.ts:20](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L20)

Combines an expression value with a parameter value at a given strength.

#### Parameters

##### current

`number`

The parameter's value before the expression.

##### value

`number`

The expression's value.

##### blend

[`ExpressionBlend`](behaviour.md#expressionblend)

How they combine.

##### weight

`number`

Strength from 0 (no effect) to 1 (full effect).

#### Returns

`number`

The new value.

***

### expressionWeight()

```ts
function expressionWeight(active, time): number;
```

Defined in: [packages/core/src/expression.ts:117](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L117)

Computes an active expression's strength.

#### Parameters

##### active

[`ActiveExpression`](#activeexpression)

The expression and its timing.

##### time

`number`

The current time in seconds.

#### Returns

`number`

The weight from 0 to 1.

***

### findExpression()

```ts
function findExpression(expressions, name): Expression | undefined;
```

Defined in: [packages/core/src/expression.ts:132](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/expression.ts#L132)

Finds an expression by name, ignoring case.

#### Parameters

##### expressions

readonly [`Expression`](behaviour.md#expression)[]

The model's expressions.

##### name

`string`

Name to look up.

#### Returns

[`Expression`](behaviour.md#expression) \| `undefined`

The expression, or undefined.

[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / part-switching

# part-switching

Part switching: groups of parts of which one is shown at a time (such as
alternative arm poses or outfits), cross-faded when the choice changes.
Times are in seconds.

## Classes

### PartSwitcher

Defined in: [packages/core/src/part-switching.ts:32](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L32)

Tracks which part of each group is visible and gives part opacities.

#### Constructors

##### Constructor

```ts
new PartSwitcher(switching): PartSwitcher;
```

Defined in: [packages/core/src/part-switching.ts:42](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L42)

Creates the switcher with the first entry of each group shown.

###### Parameters

###### switching

[`PartSwitching`](behaviour.md#partswitching)

The model's part switching setup.

###### Returns

[`PartSwitcher`](#partswitcher)

#### Methods

##### opacityOf()

```ts
opacityOf(part, time): number;
```

Defined in: [packages/core/src/part-switching.ts:85](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L85)

Gets the opacity multiplier for a part.

###### Parameters

###### part

`string`

Part id.

###### time

`number`

The current time in seconds.

###### Returns

`number`

From 0 to 1; 1 for parts in no group.

##### show()

```ts
show(part, time): boolean;
```

Defined in: [packages/core/src/part-switching.ts:66](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L66)

Shows a part, hiding the others in its group.

###### Parameters

###### part

`string`

A part that is an entry (or linked to one) in some group.

###### time

`number`

The current time in seconds.

###### Returns

`boolean`

False when the part is in no group.

##### shownParts()

```ts
shownParts(): string[];
```

Defined in: [packages/core/src/part-switching.ts:100](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L100)

Lists the parts currently shown, one per group.

###### Returns

`string`[]

Part ids.

## Interfaces

### GroupMember

Defined in: [packages/core/src/part-switching.ts:24](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L24)

Where a part sits in the groups.

#### Properties

##### entry

```ts
entry: number;
```

Defined in: [packages/core/src/part-switching.ts:28](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L28)

Index of the entry it belongs to.

##### state

```ts
state: GroupState;
```

Defined in: [packages/core/src/part-switching.ts:26](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L26)

Its group.

***

### GroupState

Defined in: [packages/core/src/part-switching.ts:12](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L12)

Current choice in one group.

#### Properties

##### group

```ts
group: PartGroup;
```

Defined in: [packages/core/src/part-switching.ts:14](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L14)

The group.

##### previous

```ts
previous: number;
```

Defined in: [packages/core/src/part-switching.ts:18](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L18)

Index of the entry fading out, or -1.

##### shown

```ts
shown: number;
```

Defined in: [packages/core/src/part-switching.ts:16](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L16)

Index of the entry being shown.

##### switchedAt

```ts
switchedAt: number;
```

Defined in: [packages/core/src/part-switching.ts:20](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/part-switching.ts#L20)

When the last switch happened, in seconds.

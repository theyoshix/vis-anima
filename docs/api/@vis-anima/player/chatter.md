[Vis Anima API](../../README.md) / [@vis-anima/player](README.md) / chatter

# chatter

Chatter: mouth movement for an avatar that is `talking` while nothing tells
it what is being said. Apps that show a streamed reply as text often just
set the state (or the mood) to `talking`; without audio or text to follow
the mouth would stay shut. Chatter babbles plausible syllables instead:
open and close at a speaking pace, short gaps between words and a longer
breath now and then.

No browser dependencies; randomness comes from an injectable source.

## Classes

### Chatter

Defined in: [packages/player/src/chatter.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/chatter.ts#L31)

Plays made-up speech on the mouth.

#### Constructors

##### Constructor

```ts
new Chatter(random?): Chatter;
```

Defined in: [packages/player/src/chatter.ts:48](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/chatter.ts#L48)

Creates a chatter source.

###### Parameters

###### random?

() => `number`

Random number source from 0 to 1.

###### Returns

[`Chatter`](#chatter)

#### Accessors

##### open

###### Get Signature

```ts
get open(): number;
```

Defined in: [packages/player/src/chatter.ts:67](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/chatter.ts#L67)

How open the mouth is now.

###### Returns

`number`

From 0 to 1.

#### Methods

##### update()

```ts
update(seconds, active): number;
```

Defined in: [packages/player/src/chatter.ts:78](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/chatter.ts#L78)

Advances the babble.

###### Parameters

###### seconds

`number`

Current time in seconds.

###### active

`boolean`

Whether to keep talking; when false the mouth closes and stays shut.

###### Returns

`number`

The mouth opening, from 0 to 1.

## Variables

### CHATTER\_BREATH

```ts
const CHATTER_BREATH: readonly [min: number, max: number];
```

Defined in: [packages/player/src/chatter.ts:24](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/chatter.ts#L24)

Breath between phrases, in seconds.

***

### CHATTER\_CONSONANT

```ts
const CHATTER_CONSONANT: 0.08 = 0.08;
```

Defined in: [packages/player/src/chatter.ts:28](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/chatter.ts#L28)

How open the mouth is on a consonant between syllables of a word.

***

### CHATTER\_OPEN

```ts
const CHATTER_OPEN: readonly [min: number, max: number];
```

Defined in: [packages/player/src/chatter.ts:26](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/chatter.ts#L26)

How open a syllable's vowel is, least and most.

***

### CHATTER\_PHRASE\_END

```ts
const CHATTER_PHRASE_END: 0.15 = 0.15;
```

Defined in: [packages/player/src/chatter.ts:22](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/chatter.ts#L22)

Chance that a word ends a phrase, followed by a breath.

***

### CHATTER\_SYLLABLE

```ts
const CHATTER_SYLLABLE: readonly [min: number, max: number];
```

Defined in: [packages/player/src/chatter.ts:16](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/chatter.ts#L16)

Shortest and longest syllable, in seconds.

***

### CHATTER\_WORD

```ts
const CHATTER_WORD: readonly [min: number, max: number];
```

Defined in: [packages/player/src/chatter.ts:18](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/chatter.ts#L18)

Syllables in a word, fewest and most.

***

### CHATTER\_WORD\_GAP

```ts
const CHATTER_WORD_GAP: readonly [min: number, max: number];
```

Defined in: [packages/player/src/chatter.ts:20](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/chatter.ts#L20)

Gap between words, in seconds.

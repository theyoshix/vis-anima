[Vis Anima API](../../README.md) / [@vis-anima/player](README.md) / speech

# speech

Speech without audio: a queue of text that the mouth works through at a
speaking pace, firing each inline cue when its place in the text is
reached. Text can keep arriving while earlier text is being spoken, so an
LLM reply can be shown and "spoken" as it streams.

No browser dependencies.

## Classes

### SpeechQueue

Defined in: [packages/player/src/speech.ts:44](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L44)

Text queued for speaking, with its cues.

#### Constructors

##### Constructor

```ts
new SpeechQueue(msPerCharacter?): SpeechQueue;
```

Defined in: [packages/player/src/speech.ts:59](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L59)

Creates an empty queue.

###### Parameters

###### msPerCharacter?

`number` = `MS_PER_CHARACTER`

Speaking pace.

###### Returns

[`SpeechQueue`](#speechqueue)

#### Properties

##### msPerCharacter

```ts
msPerCharacter: number;
```

Defined in: [packages/player/src/speech.ts:46](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L46)

Speaking pace.

#### Accessors

##### end

###### Get Signature

```ts
get end(): number;
```

Defined in: [packages/player/src/speech.ts:112](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L112)

When the queued text finishes.

###### Returns

`number`

Milliseconds on the caller's clock.

#### Methods

##### clear()

```ts
clear(): void;
```

Defined in: [packages/player/src/speech.ts:100](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L100)

Drops everything queued.

###### Returns

`void`

##### newReply()

```ts
newReply(): void;
```

Defined in: [packages/player/src/speech.ts:95](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L95)

Starts a new reply: cue offsets count from zero again.

###### Returns

`void`

##### push()

```ts
push(
   text, 
   cues, 
   now
): void;
```

Defined in: [packages/player/src/speech.ts:71](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L71)

Adds text to be spoken after whatever is still queued.

###### Parameters

###### text

`string`

Cleaned text (without cues).

###### cues

readonly [`PlacedCue`](index.md#placedcue)[]

Cues with offsets counted from the start of the reply, as
  `CueParser` from `@vis-anima/bridge` gives them.

###### now

`number`

The current time in milliseconds.

###### Returns

`void`

##### update()

```ts
update(now): SpeechFrame;
```

Defined in: [packages/player/src/speech.ts:122](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L122)

Advances to a time.

###### Parameters

###### now

`number`

The current time in milliseconds.

###### Returns

[`SpeechFrame`](#speechframe)

The mouth opening, the cues now due, and whether speech goes on.

## Interfaces

### SpeechFrame

Defined in: [packages/player/src/speech.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L31)

What the speech is doing this frame.

#### Properties

##### cues

```ts
cues: BridgeCommand[];
```

Defined in: [packages/player/src/speech.ts:35](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L35)

Cues whose time has come, in order.

##### open

```ts
open: number;
```

Defined in: [packages/player/src/speech.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L33)

Mouth opening from 0 to 1.

##### speaking

```ts
speaking: boolean;
```

Defined in: [packages/player/src/speech.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L37)

False once everything queued has been said.

***

### SpeechKey

Defined in: [packages/player/src/speech.ts:15](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L15)

A mouth opening at an absolute time.

#### Properties

##### open

```ts
open: number;
```

Defined in: [packages/player/src/speech.ts:19](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L19)

Opening from 0 to 1.

##### time

```ts
time: number;
```

Defined in: [packages/player/src/speech.ts:17](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L17)

Milliseconds on the caller's clock.

***

### TimedCue

Defined in: [packages/player/src/speech.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L23)

A cue waiting for its moment.

#### Properties

##### command

```ts
command: BridgeCommand;
```

Defined in: [packages/player/src/speech.ts:27](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L27)

What to do.

##### time

```ts
time: number;
```

Defined in: [packages/player/src/speech.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L25)

Milliseconds on the caller's clock.

## Variables

### SENTENCE\_PAUSE\_MS

```ts
const SENTENCE_PAUSE_MS: 250 = 250;
```

Defined in: [packages/player/src/speech.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L41)

Pause added after sentence-ending punctuation, in milliseconds.

## Functions

### openAt()

```ts
function openAt(keys, now): number;
```

Defined in: [packages/player/src/speech.ts:144](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/speech.ts#L144)

Reads mouth keys at a time.

#### Parameters

##### keys

readonly [`SpeechKey`](#speechkey)[]

Keys in time order.

##### now

`number`

Milliseconds.

#### Returns

`number`

Opening, interpolated; 0 outside the keys.

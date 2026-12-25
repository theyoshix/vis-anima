[Vis Anima API](../../README.md) / [@vis-anima/player](README.md) / lip-sync

# lip-sync

Lip-sync: turning speech into mouth opening, either from live audio (a TTS
clip, an `<audio>` element, a microphone) or, when no audio is available,
from the text being spoken.

The pure functions here have no browser dependencies; [AudioLipSync](#audiolipsync)
uses Web Audio.

## Classes

### AudioLipSync

Defined in: [packages/player/src/lip-sync.ts:146](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L146)

Follows the loudness of an audio source.

An `<audio>` or `<video>` element is routed through Web Audio and still
plays to the speakers; a media stream (such as a microphone) is only
listened to; an audio node is tapped and left connected as it was.

#### Constructors

##### Constructor

```ts
new AudioLipSync(source, options?): AudioLipSync;
```

Defined in: [packages/player/src/lip-sync.ts:163](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L163)

Starts listening.

###### Parameters

###### source

[`LipSyncSource`](#lipsyncsource)

The audio to follow.

###### options?

[`AudioLipSyncOptions`](#audiolipsyncoptions) = `{}`

Context and sensitivity.

###### Returns

[`AudioLipSync`](#audiolipsync)

#### Properties

##### context

```ts
readonly context: AudioContext;
```

Defined in: [packages/player/src/lip-sync.ts:148](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L148)

The audio context in use.

##### gain

```ts
gain: number;
```

Defined in: [packages/player/src/lip-sync.ts:150](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L150)

Sensitivity multiplier.

#### Methods

##### dispose()

```ts
dispose(): void;
```

Defined in: [packages/player/src/lip-sync.ts:197](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L197)

Stops listening. Media elements keep playing to the speakers.

###### Returns

`void`

##### sample()

```ts
sample(seconds): number;
```

Defined in: [packages/player/src/lip-sync.ts:190](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L190)

Reads the current loudness and returns the smoothed mouth opening.

###### Parameters

###### seconds

`number`

Time since the last call.

###### Returns

`number`

Opening from 0 to 1.

## Interfaces

### AudioLipSyncOptions

Defined in: [packages/player/src/lip-sync.ts:132](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L132)

Options for [AudioLipSync](#audiolipsync).

#### Properties

##### context?

```ts
context?: AudioContext;
```

Defined in: [packages/player/src/lip-sync.ts:134](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L134)

Audio context to use; one is created when omitted.

##### gain?

```ts
gain?: number;
```

Defined in: [packages/player/src/lip-sync.ts:136](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L136)

Sensitivity multiplier. Defaults to 1.

***

### MouthKey

Defined in: [packages/player/src/lip-sync.ts:67](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L67)

A mouth opening at a moment.

#### Properties

##### open

```ts
open: number;
```

Defined in: [packages/player/src/lip-sync.ts:71](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L71)

Opening from 0 to 1.

##### time

```ts
time: number;
```

Defined in: [packages/player/src/lip-sync.ts:69](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L69)

Milliseconds from the start.

## Type Aliases

### LipSyncSource

```ts
type LipSyncSource = HTMLMediaElement | MediaStream | AudioNode;
```

Defined in: [packages/player/src/lip-sync.ts:129](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L129)

Audio that lip-sync can follow.

## Variables

### CLOSE\_RATE

```ts
const CLOSE_RATE: 14 = 14;
```

Defined in: [packages/player/src/lip-sync.ts:19](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L19)

How quickly the mouth closes, in 1/seconds. Lower than opening so speech doesn't flutter.

***

### FULL\_OPEN\_RMS

```ts
const FULL_OPEN_RMS: 0.18 = 0.18;
```

Defined in: [packages/player/src/lip-sync.ts:13](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L13)

Loudness (RMS of samples from -1 to 1) at which the mouth is fully open.

***

### MS\_PER\_CHARACTER

```ts
const MS_PER_CHARACTER: 65 = 65;
```

Defined in: [packages/player/src/lip-sync.ts:21](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L21)

Default speaking speed for [textMouthTimeline](#textmouthtimeline), in milliseconds per character.

***

### OPEN\_RATE

```ts
const OPEN_RATE: 30 = 30;
```

Defined in: [packages/player/src/lip-sync.ts:17](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L17)

How quickly the mouth opens, in 1/seconds. Higher is snappier.

***

### SILENCE\_RMS

```ts
const SILENCE_RMS: 0.015 = 0.015;
```

Defined in: [packages/player/src/lip-sync.ts:15](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L15)

Loudness below which the mouth stays closed, to ignore background noise.

## Functions

### characterOpen()

```ts
function characterOpen(c): number;
```

Defined in: [packages/player/src/lip-sync.ts:99](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L99)

How open the mouth is for one character.

#### Parameters

##### c

`string`

A character.

#### Returns

`number`

Opening from 0 to 1.

***

### loudnessToOpen()

```ts
function loudnessToOpen(loudness, gain?): number;
```

Defined in: [packages/player/src/lip-sync.ts:46](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L46)

Maps loudness to mouth opening.

#### Parameters

##### loudness

`number`

RMS loudness.

##### gain?

`number` = `1`

Sensitivity multiplier; raise it for quiet sources.

#### Returns

`number`

Mouth opening from 0 to 1.

***

### mouthOpenAt()

```ts
function mouthOpenAt(keys, timeMs): number;
```

Defined in: [packages/player/src/lip-sync.ts:115](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L115)

Reads a mouth timeline at a time.

#### Parameters

##### keys

readonly [`MouthKey`](#mouthkey)[]

Keys from [textMouthTimeline](#textmouthtimeline).

##### timeMs

`number`

Milliseconds from the start.

#### Returns

`number`

Opening from 0 to 1, interpolated between keys; 0 outside the timeline.

***

### rms()

```ts
function rms(samples): number;
```

Defined in: [packages/player/src/lip-sync.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L29)

Computes the loudness of audio samples.

#### Parameters

##### samples

`ArrayLike`\<`number`\>

Samples from -1 to 1.

#### Returns

`number`

Root mean square.

***

### smoothOpen()

```ts
function smoothOpen(
   current, 
   target, 
   seconds
): number;
```

Defined in: [packages/player/src/lip-sync.ts:60](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L60)

Moves the mouth towards a target, opening faster than it closes.

#### Parameters

##### current

`number`

Current opening.

##### target

`number`

Target opening.

##### seconds

`number`

Time since the last step.

#### Returns

`number`

The new opening.

***

### textMouthTimeline()

```ts
function textMouthTimeline(text, durationMs?): MouthKey[];
```

Defined in: [packages/player/src/lip-sync.ts:83](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/lip-sync.ts#L83)

Plans mouth movement for text spoken without audio: open on vowels, half
open on most consonants, closed on lip consonants (m, b, p), spaces and
punctuation.

#### Parameters

##### text

`string`

What is being said.

##### durationMs?

`number`

How long saying it takes; defaults to [MS\_PER\_CHARACTER](#ms_per_character) per character.

#### Returns

[`MouthKey`](#mouthkey)[]

Keys in time order, starting and ending closed.

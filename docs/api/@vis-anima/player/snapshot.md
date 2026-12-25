[Vis Anima API](../../README.md) / [@vis-anima/player](README.md) / snapshot

# snapshot

Snapshots: still images of a model in a chosen pose, such as a portrait
for each chat message showing the mood it was written in.

A snapshot doesn't need a `<vis-anima>` element on the page, and is not
affected by what a live avatar is doing. The pose is the same every time
for the same options (no random drift or blinking), and physics is given
time to settle first, so hair hangs naturally.

```ts
const blob = await avatar.snapshot({ expression: 'happy', framing: 'face', width: 128 });
img.src = URL.createObjectURL(blob);
```

All snapshots share one off-screen WebGL context, since browsers limit how
many a page may have.

## Classes

### Snapshotter

Defined in: [packages/player/src/snapshot.ts:129](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L129)

Takes snapshots with one off-screen renderer.

#### Constructors

##### Constructor

```ts
new Snapshotter(): Snapshotter;
```

###### Returns

[`Snapshotter`](#snapshotter)

#### Methods

##### dispose()

```ts
dispose(): void;
```

Defined in: [packages/player/src/snapshot.ts:214](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L214)

Releases the WebGL context. The snapshotter can still be used; it starts a new one.

###### Returns

`void`

##### render()

```ts
render(
   model, 
   textures, 
   options?
): Promise<Blob>;
```

Defined in: [packages/player/src/snapshot.ts:143](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L143)

Takes a snapshot.

###### Parameters

###### model

[`Model`](../core/model.md#model)

The model.

###### textures

readonly `TexImageSource`[]

Its texture images, indexed like `model.textures`.

###### options?

[`SnapshotOptions`](#snapshotoptions) = `{}`

Pose, size, framing and format.

###### Returns

`Promise`\<`Blob`\>

The encoded image.

###### Throws

Error when off-screen WebGL2 is unavailable.

##### renderBitmap()

```ts
renderBitmap(
   model, 
   textures, 
   pose, 
   width, 
   height
): ImageBitmap;
```

Defined in: [packages/player/src/snapshot.ts:178](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L178)

Draws a pose and returns the raw image, without scaling or encoding.

###### Parameters

###### model

[`Model`](../core/model.md#model)

The model.

###### textures

readonly `TexImageSource`[]

Its texture images.

###### pose

[`SnapshotOptions`](#snapshotoptions)

Pose and framing.

###### width

`number`

Width in pixels.

###### height

`number`

Height in pixels.

###### Returns

`ImageBitmap`

The image; the caller must close it.

## Interfaces

### LookTarget

Defined in: [packages/player/src/snapshot.ts:63](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L63)

A point to look at.

#### Properties

##### x

```ts
x: number;
```

Defined in: [packages/player/src/snapshot.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L65)

-1 (left) to 1 (right).

##### y

```ts
y: number;
```

Defined in: [packages/player/src/snapshot.ts:67](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L67)

-1 (down) to 1 (up).

***

### SnapshotOptions

Defined in: [packages/player/src/snapshot.ts:71](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L71)

Options for a snapshot: the pose, plus the picture's size, framing and format.

#### Extends

- [`SnapshotPose`](#snapshotpose)

#### Properties

##### background?

```ts
background?: string;
```

Defined in: [packages/player/src/snapshot.ts:79](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L79)

CSS colour behind the model; transparent when omitted.

##### expression?

```ts
expression?: string;
```

Defined in: [packages/player/src/snapshot.ts:49](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L49)

Expression name; omitted or `neutral` for none.

###### Inherited from

[`SnapshotPose`](#snapshotpose).[`expression`](#expression-1)

##### framing?

```ts
framing?: Framing | Region;
```

Defined in: [packages/player/src/snapshot.ts:77](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L77)

`face`, `portrait` (head and shoulders, the default), `full`, or a region in model units.

##### height?

```ts
height?: number;
```

Defined in: [packages/player/src/snapshot.ts:75](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L75)

Height in pixels. Defaults to the width.

##### intensity?

```ts
intensity?: number;
```

Defined in: [packages/player/src/snapshot.ts:51](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L51)

Expression strength from 0 to 1. Defaults to 1.

###### Inherited from

[`SnapshotPose`](#snapshotpose).[`intensity`](#intensity-1)

##### look?

```ts
look?: LookTarget;
```

Defined in: [packages/player/src/snapshot.ts:53](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L53)

Where to look, each from -1 to 1, like `look_at`.

###### Inherited from

[`SnapshotPose`](#snapshotpose).[`look`](#look-1)

##### mood?

```ts
mood?: string;
```

Defined in: [packages/player/src/snapshot.ts:45](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L45)

A mood, as for the player's `mood`: sets the state and expression (and
their strength) unless those are given too. Handy for a portrait per mood.

###### Inherited from

[`SnapshotPose`](#snapshotpose).[`mood`](#mood-1)

##### mouth?

```ts
mouth?: number;
```

Defined in: [packages/player/src/snapshot.ts:55](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L55)

Mouth opening from 0 to 1.

###### Inherited from

[`SnapshotPose`](#snapshotpose).[`mouth`](#mouth-1)

##### parameters?

```ts
parameters?: Readonly<Record<string, number>>;
```

Defined in: [packages/player/src/snapshot.ts:59](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L59)

Raw parameter values, applied last.

###### Inherited from

[`SnapshotPose`](#snapshotpose).[`parameters`](#parameters-1)

##### parts?

```ts
parts?: readonly string[];
```

Defined in: [packages/player/src/snapshot.ts:57](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L57)

Parts to show from part switching groups, such as an outfit.

###### Inherited from

[`SnapshotPose`](#snapshotpose).[`parts`](#parts-1)

##### quality?

```ts
quality?: number;
```

Defined in: [packages/player/src/snapshot.ts:83](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L83)

Quality from 0 to 1, for lossy types.

##### state?

```ts
state?: AvatarState;
```

Defined in: [packages/player/src/snapshot.ts:47](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L47)

Conversational state, for its posture and gaze (`thinking` looks up and away).

###### Inherited from

[`SnapshotPose`](#snapshotpose).[`state`](#state-1)

##### supersample?

```ts
supersample?: number;
```

Defined in: [packages/player/src/snapshot.ts:85](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L85)

Render this many times larger and scale down, for smoother edges. Defaults to 2.

##### type?

```ts
type?: string;
```

Defined in: [packages/player/src/snapshot.ts:81](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L81)

Image type, such as `image/png` (the default), `image/webp` or `image/jpeg`.

##### width?

```ts
width?: number;
```

Defined in: [packages/player/src/snapshot.ts:73](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L73)

Width in pixels. Defaults to 256.

***

### SnapshotPose

Defined in: [packages/player/src/snapshot.ts:40](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L40)

The pose to photograph. Everything is optional; the default is the model at rest.

#### Extended by

- [`SnapshotOptions`](#snapshotoptions)

#### Properties

##### expression?

```ts
expression?: string;
```

Defined in: [packages/player/src/snapshot.ts:49](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L49)

Expression name; omitted or `neutral` for none.

##### intensity?

```ts
intensity?: number;
```

Defined in: [packages/player/src/snapshot.ts:51](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L51)

Expression strength from 0 to 1. Defaults to 1.

##### look?

```ts
look?: LookTarget;
```

Defined in: [packages/player/src/snapshot.ts:53](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L53)

Where to look, each from -1 to 1, like `look_at`.

##### mood?

```ts
mood?: string;
```

Defined in: [packages/player/src/snapshot.ts:45](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L45)

A mood, as for the player's `mood`: sets the state and expression (and
their strength) unless those are given too. Handy for a portrait per mood.

##### mouth?

```ts
mouth?: number;
```

Defined in: [packages/player/src/snapshot.ts:55](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L55)

Mouth opening from 0 to 1.

##### parameters?

```ts
parameters?: Readonly<Record<string, number>>;
```

Defined in: [packages/player/src/snapshot.ts:59](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L59)

Raw parameter values, applied last.

##### parts?

```ts
parts?: readonly string[];
```

Defined in: [packages/player/src/snapshot.ts:57](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L57)

Parts to show from part switching groups, such as an outfit.

##### state?

```ts
state?: AvatarState;
```

Defined in: [packages/player/src/snapshot.ts:47](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L47)

Conversational state, for its posture and gaze (`thinking` looks up and away).

## Variables

### SETTLE\_MS

```ts
const SETTLE_MS: 3000 = 3000;
```

Defined in: [packages/player/src/snapshot.ts:35](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L35)

How long the pose is simulated before the picture is taken, in milliseconds.

## Functions

### sameTextures()

```ts
function sameTextures(a, b): boolean;
```

Defined in: [packages/player/src/snapshot.ts:270](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L270)

Checks whether two texture lists hold the same images.

#### Parameters

##### a

readonly `TexImageSource`[]

First list.

##### b

readonly `TexImageSource`[]

Second list.

#### Returns

`boolean`

True when they match item for item.

***

### settlePose()

```ts
function settlePose(model, pose): Animator;
```

Defined in: [packages/player/src/snapshot.ts:95](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L95)

Animates a model into a pose, deterministically, and lets it settle.

#### Parameters

##### model

[`Model`](../core/model.md#model)

The model.

##### pose

[`SnapshotPose`](#snapshotpose)

The pose.

#### Returns

[`Animator`](animator.md#animator)

An animator holding the settled values.

***

### snapshot()

```ts
function snapshot(
   model, 
   textures, 
   options?
): Promise<Blob>;
```

Defined in: [packages/player/src/snapshot.ts:296](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/snapshot.ts#L296)

Takes a snapshot of a model, with the shared off-screen renderer. Use it
when there is no `<vis-anima>` element, for example to make portraits from
a `.anima` file:

```ts
const { model, textures } = readAnima(bytes);
const images = await Promise.all(textures.map(decodeImage));
const blob = await snapshot(model, images, { expression: 'happy', framing: 'face' });
```

Snapshots run one after another; each takes a few milliseconds for a
typical model. Cache them: the same options always give the same picture.

#### Parameters

##### model

[`Model`](../core/model.md#model)

The model.

##### textures

readonly `TexImageSource`[]

Its texture images, indexed like `model.textures`.

##### options?

[`SnapshotOptions`](#snapshotoptions) = `{}`

Pose, size, framing and format.

#### Returns

`Promise`\<`Blob`\>

The encoded image.

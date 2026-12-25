[Vis Anima API](../../README.md) / [@vis-anima/player](README.md) / gaze

# gaze

Gaze towards things on the page: turning a point on screen (the pointer,
a text box, a new message) into a `look_at` direction for an avatar shown
in a box on the same screen.

No browser dependencies.

## Interfaces

### Gaze

Defined in: [packages/player/src/gaze.ts:46](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L46)

A `look_at` direction.

#### Properties

##### x

```ts
x: number;
```

Defined in: [packages/player/src/gaze.ts:48](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L48)

From -1 (left) to 1 (right).

##### y

```ts
y: number;
```

Defined in: [packages/player/src/gaze.ts:50](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L50)

From -1 (down) to 1 (up).

***

### GazeOptions

Defined in: [packages/player/src/gaze.ts:32](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L32)

Options for [gazeTowards](#gazetowards).

#### Extended by

- [`LookOptions`](element.md#lookoptions)

#### Properties

##### eyeHeight?

```ts
eyeHeight?: number;
```

Defined in: [packages/player/src/gaze.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L37)

Where the eyes are in the avatar's box, as a fraction of its height from
the top. Defaults to [EYE\_HEIGHT](#eye_height); use less for a full figure.

##### reach?

```ts
reach?: number;
```

Defined in: [packages/player/src/gaze.ts:42](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L42)

Distance at which the avatar looks as far as it can, in pixels. Defaults
to the larger side of the box.

***

### ScreenBox

Defined in: [packages/player/src/gaze.ts:12](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L12)

A rectangle on screen, as `getBoundingClientRect` gives it.

#### Properties

##### height

```ts
height: number;
```

Defined in: [packages/player/src/gaze.ts:20](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L20)

Height in pixels.

##### left

```ts
left: number;
```

Defined in: [packages/player/src/gaze.ts:14](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L14)

Left edge, in pixels.

##### top

```ts
top: number;
```

Defined in: [packages/player/src/gaze.ts:16](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L16)

Top edge, in pixels.

##### width

```ts
width: number;
```

Defined in: [packages/player/src/gaze.ts:18](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L18)

Width in pixels.

***

### ScreenPoint

Defined in: [packages/player/src/gaze.ts:24](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L24)

A point on screen, in pixels.

#### Properties

##### x

```ts
x: number;
```

Defined in: [packages/player/src/gaze.ts:26](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L26)

From the left.

##### y

```ts
y: number;
```

Defined in: [packages/player/src/gaze.ts:28](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L28)

From the top.

## Variables

### EYE\_HEIGHT

```ts
const EYE_HEIGHT: 0.3 = 0.3;
```

Defined in: [packages/player/src/gaze.ts:54](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L54)

Usual height of the eyes in an avatar's box: head-and-shoulders framing.

## Functions

### centreOfBox()

```ts
function centreOfBox(box): ScreenPoint;
```

Defined in: [packages/player/src/gaze.ts:87](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L87)

The middle of a box, for looking at an element.

#### Parameters

##### box

[`ScreenBox`](#screenbox)

The element's box.

#### Returns

[`ScreenPoint`](#screenpoint)

Its centre.

***

### gazeTowards()

```ts
function gazeTowards(
   box, 
   point, 
   options?
): Gaze;
```

Defined in: [packages/player/src/gaze.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L65)

The `look_at` direction from an avatar towards a point on screen. Nearby
points turn the eyes and head a little, distant ones as far as they go.

#### Parameters

##### box

[`ScreenBox`](#screenbox)

The avatar's box on screen.

##### point

[`ScreenPoint`](#screenpoint)

What to look at.

##### options?

[`GazeOptions`](#gazeoptions) = `{}`

Where the eyes are, and how far away is far.

#### Returns

[`Gaze`](#gaze)

`x` and `y`, each from -1 to 1 (`y` up).

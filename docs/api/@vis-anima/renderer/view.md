[Vis Anima API](../../README.md) / [@vis-anima/renderer](README.md) / view

# view

Fitting a model's canvas into the viewport.

## Interfaces

### ViewOptions

Defined in: [view.ts:9](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L9)

How the model is placed in the viewport.

#### Properties

##### panX?

```ts
panX?: number;
```

Defined in: [view.ts:13](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L13)

Horizontal pan in model units. Defaults to 0.

##### panY?

```ts
panY?: number;
```

Defined in: [view.ts:15](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L15)

Vertical pan in model units. Defaults to 0.

##### yUp?

```ts
yUp?: boolean;
```

Defined in: [view.ts:17](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L17)

Treat model y as pointing up instead of down. Defaults to false.

##### zoom?

```ts
zoom?: number;
```

Defined in: [view.ts:11](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L11)

Extra zoom on top of fitting the whole canvas. Defaults to 1.

***

### ViewRegion

Defined in: [view.ts:61](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L61)

A rectangle in model units (y down), the shape of `Region` in `@vis-anima/core`.

#### Properties

##### height

```ts
height: number;
```

Defined in: [view.ts:69](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L69)

Height.

##### width

```ts
width: number;
```

Defined in: [view.ts:67](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L67)

Width.

##### x

```ts
x: number;
```

Defined in: [view.ts:63](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L63)

Left edge.

##### y

```ts
y: number;
```

Defined in: [view.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L65)

Top edge.

***

### ViewTransform

Defined in: [view.ts:21](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L21)

Scale and offset that map model units to clip space: `clip = model * scale + offset`.

#### Properties

##### offsetX

```ts
offsetX: number;
```

Defined in: [view.ts:27](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L27)

X offset.

##### offsetY

```ts
offsetY: number;
```

Defined in: [view.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L29)

Y offset.

##### scaleX

```ts
scaleX: number;
```

Defined in: [view.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L23)

X scale.

##### scaleY

```ts
scaleY: number;
```

Defined in: [view.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L25)

Y scale.

## Functions

### fitCanvas()

```ts
function fitCanvas(
   canvas, 
   viewportWidth, 
   viewportHeight, 
   options?
): ViewTransform;
```

Defined in: [view.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L41)

Computes the transform that fits the model's whole canvas into the viewport, centred.

#### Parameters

##### canvas

[`CanvasInfo`](../core/model.md#canvasinfo)

The model's canvas information.

##### viewportWidth

`number`

Drawing buffer width in pixels.

##### viewportHeight

`number`

Drawing buffer height in pixels.

##### options?

[`ViewOptions`](#viewoptions) = `{}`

Zoom, pan and axis direction.

#### Returns

[`ViewTransform`](#viewtransform)

The transform.

***

### viewForRegion()

```ts
function viewForRegion(
   canvas, 
   region, 
   viewportWidth, 
   viewportHeight
): ViewOptions;
```

Defined in: [view.ts:81](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/view.ts#L81)

Computes the view that fits a region of the model into the viewport, centred.

#### Parameters

##### canvas

[`CanvasInfo`](../core/model.md#canvasinfo)

The model's canvas information.

##### region

[`ViewRegion`](#viewregion)

The region to show, in model units.

##### viewportWidth

`number`

Drawing buffer width in pixels.

##### viewportHeight

`number`

Drawing buffer height in pixels.

#### Returns

[`ViewOptions`](#viewoptions)

Zoom and pan for [fitCanvas](#fitcanvas) (and so for the renderer's `draw`).

[Vis Anima API](../../README.md) / [@vis-anima/renderer](README.md) / renderer

# renderer

The WebGL2 renderer: uploads a model's meshes and textures once, then draws
a [Pose](../core/pose.md#pose) each frame.

## Interfaces

### Renderer

Defined in: [renderer.ts:21](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L21)

A renderer bound to one canvas, whichever graphics API it uses.

#### Extended by

- [`WebGL2Renderer`](#webgl2renderer)
- [`WebGPURenderer`](webgpu.md#webgpurenderer)

#### Properties

##### backend

```ts
readonly backend: RendererBackend;
```

Defined in: [renderer.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L23)

Which graphics API draws.

#### Methods

##### clear()

```ts
clear(): void;
```

Defined in: [renderer.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L41)

Clears the canvas.

###### Returns

`void`

##### dispose()

```ts
dispose(): void;
```

Defined in: [renderer.ts:58](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L58)

Releases GPU resources. The renderer must not be used afterwards.

###### Returns

`void`

##### draw()

```ts
draw(pose, view?): void;
```

Defined in: [renderer.ts:48](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L48)

Clears the canvas and draws a pose of the current model.

###### Parameters

###### pose

[`Pose`](../core/pose.md#pose)

The pose to draw.

###### view?

[`ViewOptions`](view.md#viewoptions)

Zoom, pan and axis direction.

###### Returns

`void`

##### isLost()

```ts
isLost(): boolean;
```

Defined in: [renderer.ts:56](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L56)

Reports whether the browser has taken the GPU away (a lost WebGL context
or WebGPU device, after a GPU reset or a driver update). A lost renderer
draws nothing and never comes back: make a new one on a new canvas.

###### Returns

`boolean`

True once lost.

##### resize()

```ts
resize(
   width, 
   height, 
   pixelRatio?
): void;
```

Defined in: [renderer.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L31)

Resizes the drawing buffer.

###### Parameters

###### width

`number`

Width in CSS pixels.

###### height

`number`

Height in CSS pixels.

###### pixelRatio?

`number`

Device pixel ratio; defaults to 1.

###### Returns

`void`

##### setModel()

```ts
setModel(model, textures): void;
```

Defined in: [renderer.ts:39](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L39)

Uploads a model's meshes and textures, replacing any previous model.

###### Parameters

###### model

[`Model`](../core/model.md#model)

The model.

###### textures

readonly `TexImageSource`[]

Images indexed like `model.textures`. Image bitmaps must be
  created with `premultiplyAlpha: 'premultiply'`.

###### Returns

`void`

***

### RendererOptions

Defined in: [renderer.ts:13](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L13)

Options for [createRenderer](#createrenderer).

#### Properties

##### antialias?

```ts
antialias?: boolean;
```

Defined in: [renderer.ts:17](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L17)

Enable multisample antialiasing. Defaults to true.

##### transparent?

```ts
transparent?: boolean;
```

Defined in: [renderer.ts:15](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L15)

Keep the background transparent so the avatar can sit over other content. Defaults to true.

***

### WebGL2Renderer

Defined in: [renderer.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L65)

A renderer drawing with WebGL2.

#### Extends

- [`Renderer`](#renderer)

#### Properties

##### backend

```ts
readonly backend: RendererBackend;
```

Defined in: [renderer.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L23)

Which graphics API draws.

###### Inherited from

[`Renderer`](#renderer).[`backend`](#backend)

##### gl

```ts
readonly gl: WebGL2RenderingContext;
```

Defined in: [renderer.ts:67](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L67)

The underlying WebGL2 context.

#### Methods

##### clear()

```ts
clear(): void;
```

Defined in: [renderer.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L41)

Clears the canvas.

###### Returns

`void`

###### Inherited from

[`Renderer`](#renderer).[`clear`](#clear)

##### dispose()

```ts
dispose(): void;
```

Defined in: [renderer.ts:58](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L58)

Releases GPU resources. The renderer must not be used afterwards.

###### Returns

`void`

###### Inherited from

[`Renderer`](#renderer).[`dispose`](#dispose)

##### draw()

```ts
draw(pose, view?): void;
```

Defined in: [renderer.ts:48](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L48)

Clears the canvas and draws a pose of the current model.

###### Parameters

###### pose

[`Pose`](../core/pose.md#pose)

The pose to draw.

###### view?

[`ViewOptions`](view.md#viewoptions)

Zoom, pan and axis direction.

###### Returns

`void`

###### Inherited from

[`Renderer`](#renderer).[`draw`](#draw)

##### isLost()

```ts
isLost(): boolean;
```

Defined in: [renderer.ts:56](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L56)

Reports whether the browser has taken the GPU away (a lost WebGL context
or WebGPU device, after a GPU reset or a driver update). A lost renderer
draws nothing and never comes back: make a new one on a new canvas.

###### Returns

`boolean`

True once lost.

###### Inherited from

[`Renderer`](#renderer).[`isLost`](#islost)

##### resize()

```ts
resize(
   width, 
   height, 
   pixelRatio?
): void;
```

Defined in: [renderer.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L31)

Resizes the drawing buffer.

###### Parameters

###### width

`number`

Width in CSS pixels.

###### height

`number`

Height in CSS pixels.

###### pixelRatio?

`number`

Device pixel ratio; defaults to 1.

###### Returns

`void`

###### Inherited from

[`Renderer`](#renderer).[`resize`](#resize)

##### setModel()

```ts
setModel(model, textures): void;
```

Defined in: [renderer.ts:39](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L39)

Uploads a model's meshes and textures, replacing any previous model.

###### Parameters

###### model

[`Model`](../core/model.md#model)

The model.

###### textures

readonly `TexImageSource`[]

Images indexed like `model.textures`. Image bitmaps must be
  created with `premultiplyAlpha: 'premultiply'`.

###### Returns

`void`

###### Inherited from

[`Renderer`](#renderer).[`setModel`](#setmodel)

## Type Aliases

### RendererBackend

```ts
type RendererBackend = "webgl2" | "webgpu";
```

Defined in: [renderer.ts:62](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L62)

A graphics API a renderer can use.

## Functions

### createRenderer()

```ts
function createRenderer(canvas, options?): WebGL2Renderer;
```

Defined in: [renderer.ts:102](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L102)

Creates a renderer that draws into the given canvas.

#### Parameters

##### canvas

`HTMLCanvasElement` \| `OffscreenCanvas`

The canvas to draw into.

##### options?

[`RendererOptions`](#rendereroptions) = `{}`

Rendering options.

#### Returns

[`WebGL2Renderer`](#webgl2renderer)

The renderer.

#### Throws

Error when WebGL2 is unavailable.

***

### isWebGL2Supported()

```ts
function isWebGL2Supported(): boolean;
```

Defined in: [renderer.ts:89](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L89)

Reports whether WebGL2 can be used in this environment.

#### Returns

`boolean`

True when a WebGL2 context can be created.

***

### setBlendMode()

```ts
function setBlendMode(gl, mode): void;
```

Defined in: [renderer.ts:337](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L337)

Sets the blend function for a mesh's blend mode. Colours are premultiplied.

#### Parameters

##### gl

`WebGL2RenderingContext`

The context.

##### mode

[`BlendMode`](../core/model.md#blendmode-1)

The blend mode.

#### Returns

`void`

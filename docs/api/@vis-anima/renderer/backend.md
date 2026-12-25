[Vis Anima API](../../README.md) / [@vis-anima/renderer](README.md) / backend

# backend

Choosing a graphics API: WebGL2 works everywhere the player runs; WebGPU
is newer and used when asked for (or, with `auto`, when available).

## Type Aliases

### BackendChoice

```ts
type BackendChoice = "webgl2" | "webgpu" | "auto";
```

Defined in: [backend.ts:11](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/backend.ts#L11)

Which graphics API to use: one of them, or `auto` for WebGPU when available, else WebGL2.

## Functions

### createRendererFor()

```ts
function createRendererFor(
   canvas, 
   choice?, 
   options?
): Promise<Renderer>;
```

Defined in: [backend.ts:26](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/backend.ts#L26)

Creates a renderer with the chosen graphics API.

With `auto`, WebGPU is tried first and WebGL2 used when no WebGPU adapter
is found. The GPU is checked before the canvas is touched, since a canvas
can only ever have one kind of context.

#### Parameters

##### canvas

`HTMLCanvasElement` \| `OffscreenCanvas`

The canvas to draw into.

##### choice?

[`BackendChoice`](#backendchoice) = `'webgl2'`

The graphics API. Defaults to `webgl2`.

##### options?

[`RendererOptions`](renderer.md#rendereroptions) = `{}`

Rendering options.

#### Returns

`Promise`\<[`Renderer`](renderer.md#renderer)\>

The renderer.

#### Throws

Error when the chosen API (or, with `auto`, both) is unavailable.

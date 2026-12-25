[Vis Anima API](../../README.md) / [@vis-anima/renderer](README.md) / webgpu

# webgpu

The WebGPU renderer: the same output as the WebGL2 renderer (blend modes,
tints, masks, culling, mipmapped premultiplied textures, multisampling),
on WebGPU. Created asynchronously, since WebGPU starts up that way.

Masks use the stencil buffer as in WebGL2, but WebGPU cannot clear it in
the middle of a render pass, so each masked mesh writes its own stencil
value (1 to 255) and a new pass starts only when those run out.

## Interfaces

### DrawOp

Defined in: [webgpu.ts:128](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L128)

One draw call, planned before encoding.

#### Properties

##### newPass

```ts
newPass: boolean;
```

Defined in: [webgpu.ts:136](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L136)

Starts a new render pass first, clearing the stencil buffer.

##### posed

```ts
posed: PosedMesh;
```

Defined in: [webgpu.ts:130](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L130)

The mesh.

##### ref

```ts
ref: number;
```

Defined in: [webgpu.ts:134](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L134)

Stencil reference value.

##### stencil

```ts
stencil: StencilUse;
```

Defined in: [webgpu.ts:132](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L132)

Stencil use.

***

### WebGPURenderer

Defined in: [webgpu.ts:107](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L107)

A renderer drawing with WebGPU.

#### Extends

- [`Renderer`](renderer.md#renderer)

#### Properties

##### backend

```ts
readonly backend: RendererBackend;
```

Defined in: [renderer.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L23)

Which graphics API draws.

###### Inherited from

[`Renderer`](renderer.md#renderer).[`backend`](renderer.md#backend)

##### device

```ts
readonly device: GPUDevice;
```

Defined in: [webgpu.ts:109](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L109)

The GPU device.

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

[`Renderer`](renderer.md#renderer).[`clear`](renderer.md#clear)

##### dispose()

```ts
dispose(): void;
```

Defined in: [renderer.ts:58](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/renderer.ts#L58)

Releases GPU resources. The renderer must not be used afterwards.

###### Returns

`void`

###### Inherited from

[`Renderer`](renderer.md#renderer).[`dispose`](renderer.md#dispose)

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

[`Renderer`](renderer.md#renderer).[`draw`](renderer.md#draw)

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

[`Renderer`](renderer.md#renderer).[`isLost`](renderer.md#islost)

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

[`Renderer`](renderer.md#renderer).[`resize`](renderer.md#resize)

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

[`Renderer`](renderer.md#renderer).[`setModel`](renderer.md#setmodel)

## Type Aliases

### StencilUse

```ts
type StencilUse = "none" | "write" | "equal" | "notEqual";
```

Defined in: [webgpu.ts:125](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L125)

How a draw uses the stencil buffer.

## Variables

### GPU\_FLAGS

```ts
const GPU_FLAGS: object;
```

Defined in: [webgpu.ts:72](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L72)

WebGPU flag values, from the specification (the DOM typings lack the constants).

#### Type Declaration

##### bufferCopyDst

```ts
readonly bufferCopyDst: 8 = 0x8;
```

`GPUBufferUsage.COPY_DST`.

##### bufferIndex

```ts
readonly bufferIndex: 16 = 0x10;
```

`GPUBufferUsage.INDEX`.

##### bufferUniform

```ts
readonly bufferUniform: 64 = 0x40;
```

`GPUBufferUsage.UNIFORM`.

##### bufferVertex

```ts
readonly bufferVertex: 32 = 0x20;
```

`GPUBufferUsage.VERTEX`.

##### stageFragment

```ts
readonly stageFragment: 2 = 0x2;
```

`GPUShaderStage.FRAGMENT`.

##### stageVertex

```ts
readonly stageVertex: 1 = 0x1;
```

`GPUShaderStage.VERTEX`.

##### textureBinding

```ts
readonly textureBinding: 4 = 0x4;
```

`GPUTextureUsage.TEXTURE_BINDING`.

##### textureCopyDst

```ts
readonly textureCopyDst: 2 = 0x2;
```

`GPUTextureUsage.COPY_DST`.

##### textureRenderAttachment

```ts
readonly textureRenderAttachment: 16 = 0x10;
```

`GPUTextureUsage.RENDER_ATTACHMENT`.

##### writeAll

```ts
readonly writeAll: 15 = 0xf;
```

`GPUColorWrite.ALL`.

***

### WGSL\_SHADERS

```ts
const WGSL_SHADERS: "\nstruct Draw {\n  view: vec4f,     // scaleX, scaleY, offsetX, offsetY\n  multiply: vec4f, // multiply tint rgb, opacity\n  screen: vec4f,   // screen tint rgb, unused\n};\n@group(0) @binding(0) var<uniform> d: Draw;\n@group(1) @binding(0) var tex: texture_2d<f32>;\n@group(1) @binding(1) var samp: sampler;\n\nstruct VOut {\n  @builtin(position) pos: vec4f,\n  @location(0) uv: vec2f,\n};\n\n@vertex fn vs(@location(0) p: vec2f, @location(1) uv: vec2f) -> VOut {\n  var o: VOut;\n  o.pos = vec4f(p * d.view.xy + d.view.zw, 0.0, 1.0);\n  o.uv = uv;\n  return o;\n}\n\n@fragment fn fs(i: VOut) -> @location(0) vec4f {\n  let c = textureSample(tex, samp, i.uv);\n  var rgb = c.rgb * d.multiply.rgb;\n  rgb = rgb + d.screen.rgb * c.a - rgb * d.screen.rgb;\n  return vec4f(rgb, c.a) * d.multiply.a;\n}\n\n@fragment fn fsMask(i: VOut) -> @location(0) vec4f {\n  let c = textureSample(tex, samp, i.uv);\n  if (c.a < 0.5) { discard; }\n  return vec4f(0.0);\n}\n\nstruct BlitOut {\n  @builtin(position) pos: vec4f,\n  @location(0) uv: vec2f,\n};\n\n@vertex fn blitVs(@builtin(vertex_index) i: u32) -> BlitOut {\n  let xy = vec2f(f32((i << 1u) & 2u), f32(i & 2u));\n  var o: BlitOut;\n  o.pos = vec4f(xy * 2.0 - 1.0, 0.0, 1.0);\n  o.uv = vec2f(xy.x, 1.0 - xy.y);\n  return o;\n}\n\n@fragment fn blitFs(i: BlitOut) -> @location(0) vec4f {\n  return textureSample(tex, samp, i.uv);\n}\n";
```

Defined in: [webgpu.ts:18](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L18)

WGSL for meshes, their mask pass, and mipmap generation.

## Functions

### blendState()

```ts
function blendState(mode): GPUBlendState;
```

Defined in: [webgpu.ts:210](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L210)

Gives the blend state for a blend mode; colours are premultiplied.

#### Parameters

##### mode

[`BlendMode`](../core/model.md#blendmode-1)

The blend mode.

#### Returns

`GPUBlendState`

The blend state.

***

### createWebGPURenderer()

```ts
function createWebGPURenderer(canvas, options?): Promise<WebGPURenderer>;
```

Defined in: [webgpu.ts:238](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L238)

Creates a renderer that draws into the given canvas with WebGPU.

#### Parameters

##### canvas

`HTMLCanvasElement` \| `OffscreenCanvas`

The canvas to draw into. It must not have another context.

##### options?

[`RendererOptions`](renderer.md#rendereroptions) = `{}`

Rendering options; antialiasing is always on.

#### Returns

`Promise`\<[`WebGPURenderer`](#webgpurenderer)\>

The renderer.

#### Throws

Error when WebGPU or a suitable adapter is unavailable.

***

### imageSize()

```ts
function imageSize(image): [number, number];
```

Defined in: [webgpu.ts:155](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L155)

Gives the pixel size of an image source.

#### Parameters

##### image

`TexImageSource`

The image.

#### Returns

\[`number`, `number`\]

Width and height.

***

### isWebGPUSupported()

```ts
function isWebGPUSupported(): boolean;
```

Defined in: [webgpu.ts:145](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L145)

Reports whether WebGPU might be available. A true result can still fail
when no adapter is found.

#### Returns

`boolean`

True when `navigator.gpu` exists.

***

### planDraws()

```ts
function planDraws(pose): DrawOp[];
```

Defined in: [webgpu.ts:173](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/webgpu.ts#L173)

Plans the draw calls for a pose: masks first for each masked mesh, each
masked mesh with its own stencil value.

#### Parameters

##### pose

[`Pose`](../core/pose.md#pose)

The pose.

#### Returns

[`DrawOp`](#drawop)[]

The draws, in order.

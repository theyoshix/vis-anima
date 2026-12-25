[Vis Anima API](../../README.md) / [@vis-anima/renderer](README.md) / shaders

# shaders

GLSL shaders and the helpers that compile them.

## Variables

### MESH\_FRAGMENT\_SHADER

```ts
const MESH_FRAGMENT_SHADER: "#version 300 es\nprecision mediump float;\nin vec2 v_uv;\nuniform sampler2D u_texture;\nuniform float u_opacity;\nuniform vec3 u_multiply;\nuniform vec3 u_screen;\nuniform bool u_maskPass;\nout vec4 outColor;\nvoid main() {\n  vec4 c = texture(u_texture, v_uv);\n  if (u_maskPass) {\n    if (c.a < 0.5) discard;\n    outColor = vec4(0.0);\n    return;\n  }\n  vec3 rgb = c.rgb * u_multiply;\n  rgb = rgb + u_screen * c.a - rgb * u_screen;\n  outColor = vec4(rgb, c.a) * u_opacity;\n}";
```

Defined in: [shaders.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/shaders.ts#L23)

Fragment shader: samples the premultiplied texture and applies tint and opacity.
In the mask pass it discards nearly transparent pixels so only the visible
shape of the mask is written to the stencil buffer.

***

### MESH\_VERTEX\_SHADER

```ts
const MESH_VERTEX_SHADER: "#version 300 es\nin vec2 a_position;\nin vec2 a_uv;\nuniform vec4 u_view; // scaleX, scaleY, offsetX, offsetY\nout vec2 v_uv;\nvoid main() {\n  v_uv = a_uv;\n  gl_Position = vec4(a_position * u_view.xy + u_view.zw, 0.0, 1.0);\n}";
```

Defined in: [shaders.ts:8](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/shaders.ts#L8)

Vertex shader: places model-unit positions in clip space.

## Functions

### createProgram()

```ts
function createProgram(
   gl, 
   vertexSource, 
   fragmentSource
): WebGLProgram;
```

Defined in: [shaders.ts:53](https://github.com/theyoshix/vis-anima/blob/main/packages/renderer/src/shaders.ts#L53)

Compiles and links a shader program.

#### Parameters

##### gl

`WebGL2RenderingContext`

The context.

##### vertexSource

`string`

Vertex shader source.

##### fragmentSource

`string`

Fragment shader source.

#### Returns

`WebGLProgram`

The linked program.

#### Throws

Error with the compiler log when compiling or linking fails.

/**
 * GLSL shaders and the helpers that compile them.
 *
 * @module
 */

/** Vertex shader: places model-unit positions in clip space. */
export const MESH_VERTEX_SHADER = `#version 300 es
in vec2 a_position;
in vec2 a_uv;
uniform vec4 u_view; // scaleX, scaleY, offsetX, offsetY
out vec2 v_uv;
void main() {
  v_uv = a_uv;
  gl_Position = vec4(a_position * u_view.xy + u_view.zw, 0.0, 1.0);
}`;

/**
 * Fragment shader: samples the premultiplied texture and applies tint and opacity.
 * In the mask pass it discards nearly transparent pixels so only the visible
 * shape of the mask is written to the stencil buffer.
 */
export const MESH_FRAGMENT_SHADER = `#version 300 es
precision mediump float;
in vec2 v_uv;
uniform sampler2D u_texture;
uniform float u_opacity;
uniform vec3 u_multiply;
uniform vec3 u_screen;
uniform bool u_maskPass;
out vec4 outColor;
void main() {
  vec4 c = texture(u_texture, v_uv);
  if (u_maskPass) {
    if (c.a < 0.5) discard;
    outColor = vec4(0.0);
    return;
  }
  vec3 rgb = c.rgb * u_multiply;
  rgb = rgb + u_screen * c.a - rgb * u_screen;
  outColor = vec4(rgb, c.a) * u_opacity;
}`;

/**
 * Compiles and links a shader program.
 *
 * @param gl - The context.
 * @param vertexSource - Vertex shader source.
 * @param fragmentSource - Fragment shader source.
 * @returns The linked program.
 * @throws Error with the compiler log when compiling or linking fails.
 */
export function createProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Could not create shader.');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(`Shader failed to compile: ${gl.getShaderInfoLog(shader) ?? ''}`);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Shader program failed to link: ${gl.getProgramInfoLog(program) ?? ''}`);
  }
  return program;
}

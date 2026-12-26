/**
 * Draws the character with its unfinished parts as light: the finished ones
 * keep their paint, the rest are only a projection of it.
 *
 * @module
 */
import type { Id, Pose, PosedMesh } from '@vis-anima/core';
import type { ViewOptions, WebGL2Renderer } from '@vis-anima/renderer';

/** How each part of the picture looks. */
export interface LightLook {
  /** How painted each mesh is: 0 for only light, 1 for full paint. Full when left out. */
  paint: ReadonlyMap<Id, number>;
  /** Meshes being worked on, which glow in the editing colour. */
  selected: readonly Id[];
  /** Where the light thins out towards the projector, as heights from 0 (bottom of the canvas) to 1: gone thin at the first, full from the second. */
  floor: readonly [number, number];
  /** Device pixels per CSS pixel. */
  pixelRatio: number;
}

/** Draws light with a renderer's own WebGL context. */
export interface Light {
  /**
   * Draws a frame.
   *
   * @param pose - The posed model.
   * @param view - View options.
   * @param look - What is painted and what is light.
   */
  draw(pose: Pose, view: ViewOptions, look: LightLook): void;
}

/** One triangle that covers the canvas. */
const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

/**
 * Turns the picture into light where the mask says so: a faint fill, bright
 * lines wherever the art has an edge, and dots near the floor. In the mask,
 * red is how painted a pixel is and green whether it is being worked on.
 */
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform sampler2D u_picture;
uniform sampler2D u_mask;
uniform vec2 u_pixel;
uniform vec2 u_floor;
uniform float u_ratio;
const vec3 RAY = vec3(0.64, 0.925, 1.0);
const vec3 SPARK = vec3(1.0, 0.604, 0.333);
float shade(vec2 at) {
  vec4 c = texture(u_picture, at);
  return dot(c.rgb, vec3(0.35, 0.5, 0.15)) * 1.5 + c.a * 0.55;
}
void main() {
  vec4 c = texture(u_picture, uv);
  vec4 m = texture(u_mask, uv);
  vec2 e = u_pixel * 0.8;
  float a = shade(uv + vec2(-e.x, -e.y)), b = shade(uv + vec2(0.0, -e.y)), d = shade(uv + vec2(e.x, -e.y));
  float f = shade(uv + vec2(-e.x, 0.0)), g = shade(uv + vec2(e.x, 0.0));
  float h = shade(uv + vec2(-e.x, e.y)), i = shade(uv + vec2(0.0, e.y)), j = shade(uv + vec2(e.x, e.y));
  float edge = smoothstep(0.1, 1.1, length(vec2(d + 2.0 * g + j - a - 2.0 * f - h, h + 2.0 * i + j - a - 2.0 * b - d)));
  float spot = smoothstep(0.42, 0.2, length(fract(gl_FragCoord.xy / (5.0 * u_ratio)) - 0.5));
  float low = 1.0 - smoothstep(u_floor.x, u_floor.y, uv.y);
  vec3 tone = mix(RAY, SPARK, m.g * 0.85);
  float body = c.a * 0.16 + dot(c.rgb, vec3(0.3, 0.59, 0.11)) * 0.55;
  body = mix(body, body * spot * 1.7, low * 0.8);
  float on = (body + edge * (0.95 - low * 0.3)) * (1.0 - low * 0.45);
  vec4 light = vec4(tone * on, clamp(on * 0.9 + c.a * 0.5, 0.0, 1.0));
  // While a part turns to paint, it does so dot by dot.
  float keep = smoothstep(0.25, 0.75, m.r + (spot - 0.5) * 0.7 * (1.0 - abs(m.r * 2.0 - 1.0)));
  result = mix(light, c, keep);
}`;

/**
 * Prepares to draw light with a renderer.
 *
 * @param renderer - The renderer; its context is used, and frees everything when it is disposed of.
 * @returns The light.
 * @throws Error when the shaders cannot be built.
 */
export function createLight(renderer: WebGL2Renderer): Light {
  const { gl } = renderer;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Could not create a shader.');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(`Could not build the light: ${gl.getProgramInfoLog(program) ?? ''}`);
  const at = {
    picture: gl.getUniformLocation(program, 'u_picture'),
    mask: gl.getUniformLocation(program, 'u_mask'),
    pixel: gl.getUniformLocation(program, 'u_pixel'),
    floor: gl.getUniformLocation(program, 'u_floor'),
    ratio: gl.getUniformLocation(program, 'u_ratio'),
  };
  const nothing = gl.createVertexArray();
  /**
   * Makes a texture to copy the canvas into.
   *
   * @returns The texture.
   */
  const target = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  };
  const picture = target();
  const mask = target();

  /**
   * Copies what is on the canvas.
   *
   * @param texture - Where to.
   */
  const keep = (texture: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, gl.canvas.width, gl.canvas.height, 0);
  };

  return {
    /**
     * See {@link Light.draw}.
     *
     * @param pose - The posed model.
     * @param view - View options.
     * @param look - What is painted and what is light.
     */
    draw(pose, view, look) {
      renderer.draw(pose, view);
      keep(picture);
      const chosen = new Set(look.selected);
      const flat = new Map<Id, PosedMesh>();
      for (const [id, posed] of pose.byId)
        flat.set(id, {
          ...posed,
          multiply: [0, 0, 0],
          screen: [look.paint.get(id) ?? 1, chosen.has(id) ? 1 : 0, 0],
        });
      renderer.draw(
        {
          ...pose,
          byId: flat,
          // Meshes that only tint what is under them say nothing about whose pixel it is.
          meshes: pose.meshes
            .filter((m) => m.mesh.blendMode === 'normal')
            .map((m) => flat.get(m.mesh.id) ?? m),
        },
        view,
      );
      keep(mask);
      renderer.clear();
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(program);
      gl.bindVertexArray(nothing);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.uniform1i(at.picture, 0);
      gl.uniform1i(at.mask, 1);
      gl.uniform2f(at.pixel, look.pixelRatio / gl.canvas.width, look.pixelRatio / gl.canvas.height);
      gl.uniform2f(at.floor, look.floor[0], look.floor[1]);
      gl.uniform1f(at.ratio, look.pixelRatio);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    },
  };
}

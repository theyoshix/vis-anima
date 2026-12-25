/**
 * The WebGL2 renderer: uploads a model's meshes and textures once, then draws
 * a {@link Pose} each frame.
 *
 * @module
 */
import type { ArtMesh, BlendMode, Model, Pose, PosedMesh } from '@vis-anima/core';
import { createProgram, MESH_FRAGMENT_SHADER, MESH_VERTEX_SHADER } from './shaders.js';
import { MeshUploads } from './uploads.js';
import { fitCanvas, type ViewOptions } from './view.js';

/** Options for {@link createRenderer}. */
export interface RendererOptions {
  /** Keep the background transparent so the avatar can sit over other content. Defaults to true. */
  transparent?: boolean;
  /** Enable multisample antialiasing. Defaults to true. */
  antialias?: boolean;
}

/** A renderer bound to one canvas, whichever graphics API it uses. */
export interface Renderer {
  /** Which graphics API draws. */
  readonly backend: RendererBackend;
  /**
   * Resizes the drawing buffer.
   *
   * @param width - Width in CSS pixels.
   * @param height - Height in CSS pixels.
   * @param pixelRatio - Device pixel ratio; defaults to 1.
   */
  resize(width: number, height: number, pixelRatio?: number): void;
  /**
   * Uploads a model's meshes and textures, replacing any previous model.
   *
   * @param model - The model.
   * @param textures - Images indexed like `model.textures`. Image bitmaps must be
   *   created with `premultiplyAlpha: 'premultiply'`.
   */
  setModel(model: Model, textures: readonly TexImageSource[]): void;
  /** Clears the canvas. */
  clear(): void;
  /**
   * Clears the canvas and draws a pose of the current model.
   *
   * @param pose - The pose to draw.
   * @param view - Zoom, pan and axis direction.
   */
  draw(pose: Pose, view?: ViewOptions): void;
  /**
   * Reports whether the browser has taken the GPU away (a lost WebGL context
   * or WebGPU device, after a GPU reset or a driver update). A lost renderer
   * draws nothing and never comes back: make a new one on a new canvas.
   *
   * @returns True once lost.
   */
  isLost(): boolean;
  /** Releases GPU resources. The renderer must not be used afterwards. */
  dispose(): void;
}

/** A graphics API a renderer can use. */
export type RendererBackend = 'webgl2' | 'webgpu';

/** A renderer drawing with WebGL2. */
export interface WebGL2Renderer extends Renderer {
  /** The underlying WebGL2 context. */
  readonly gl: WebGL2RenderingContext;
}

/** GPU resources for one mesh. */
interface MeshBuffers {
  /** Vertex array object binding the buffers below. */
  vao: WebGLVertexArrayObject;
  /** Dynamic buffer of posed positions. */
  positions: WebGLBuffer;
  /** Static buffer of texture coordinates. */
  uvs: WebGLBuffer;
  /** Static buffer of triangle indices. */
  indices: WebGLBuffer;
  /** Number of indices. */
  count: number;
}

/**
 * Reports whether WebGL2 can be used in this environment.
 *
 * @returns True when a WebGL2 context can be created.
 */
export function isWebGL2Supported(): boolean {
  if (typeof document === 'undefined') return false;
  return document.createElement('canvas').getContext('webgl2') !== null;
}

/**
 * Creates a renderer that draws into the given canvas.
 *
 * @param canvas - The canvas to draw into.
 * @param options - Rendering options.
 * @returns The renderer.
 * @throws Error when WebGL2 is unavailable.
 */
export function createRenderer(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  options: RendererOptions = {},
): WebGL2Renderer {
  const transparent = options.transparent ?? true;
  const gl = canvas.getContext('webgl2', {
    alpha: transparent,
    premultipliedAlpha: true,
    antialias: options.antialias ?? true,
    stencil: true,
  }) as WebGL2RenderingContext | null;
  if (!gl) throw new Error('WebGL2 is not available.');

  const program = createProgram(gl, MESH_VERTEX_SHADER, MESH_FRAGMENT_SHADER);
  const loc = {
    position: gl.getAttribLocation(program, 'a_position'),
    uv: gl.getAttribLocation(program, 'a_uv'),
    view: gl.getUniformLocation(program, 'u_view'),
    texture: gl.getUniformLocation(program, 'u_texture'),
    opacity: gl.getUniformLocation(program, 'u_opacity'),
    multiply: gl.getUniformLocation(program, 'u_multiply'),
    screen: gl.getUniformLocation(program, 'u_screen'),
    maskPass: gl.getUniformLocation(program, 'u_maskPass'),
  };

  let model: Model | null = null;
  // Arrow wrappers: the upload and release helpers are declared below.
  const meshes = new MeshUploads<MeshBuffers>(
    (mesh) => uploadMesh(mesh),
    (buffers) => releaseMesh(buffers),
  );
  let textures: WebGLTexture[] = [];

  /**
   * Frees one mesh's GPU buffers.
   *
   * @param m - The buffers.
   */
  const releaseMesh = (m: MeshBuffers): void => {
    gl.deleteVertexArray(m.vao);
    gl.deleteBuffer(m.positions);
    gl.deleteBuffer(m.uvs);
    gl.deleteBuffer(m.indices);
  };

  /** Frees the current model's GPU resources. */
  const releaseModel = (): void => {
    meshes.clear();
    for (const t of textures) gl.deleteTexture(t);
    textures = [];
    model = null;
  };

  /**
   * Uploads one mesh's static data.
   *
   * @param mesh - The mesh.
   * @returns Its GPU buffers.
   */
  const uploadMesh = (mesh: ArtMesh): MeshBuffers => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const positions = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positions);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.uvs.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(loc.position);
    gl.vertexAttribPointer(loc.position, 2, gl.FLOAT, false, 0, 0);
    const uvs = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvs);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.uvs, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc.uv);
    gl.vertexAttribPointer(loc.uv, 2, gl.FLOAT, false, 0, 0);
    const indices = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return {
      vao,
      positions,
      uvs,
      indices,
      count: mesh.indices.length,
    };
  };

  /**
   * Uploads one texture with premultiplied alpha and mipmaps.
   *
   * @param image - The image.
   * @returns The texture.
   */
  const uploadTexture = (image: TexImageSource): WebGLTexture => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  };

  /**
   * Issues the draw call for one posed mesh.
   *
   * @param posed - The mesh.
   * @param maskPass - True when drawing into the stencil buffer only.
   */
  const drawMesh = (posed: PosedMesh, maskPass: boolean): void => {
    const buffers = meshes.peek(posed.mesh.id);
    const texture = textures[posed.mesh.texture];
    if (!buffers || !texture) return;
    gl.bindVertexArray(buffers.vao);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(loc.maskPass, maskPass ? 1 : 0);
    gl.uniform1f(loc.opacity, posed.opacity);
    gl.uniform3fv(loc.multiply, posed.multiply);
    gl.uniform3fv(loc.screen, posed.screen);
    if (posed.mesh.culling && !maskPass) gl.enable(gl.CULL_FACE);
    else gl.disable(gl.CULL_FACE);
    gl.drawElements(gl.TRIANGLES, buffers.count, gl.UNSIGNED_SHORT, 0);
  };

  /**
   * Fills the stencil buffer with the shapes of a mesh's masks.
   *
   * @param posed - The masked mesh.
   * @param pose - The full pose, for looking up mask meshes.
   */
  const drawMasks = (posed: PosedMesh, pose: Pose): void => {
    gl.enable(gl.STENCIL_TEST);
    gl.clear(gl.STENCIL_BUFFER_BIT);
    gl.colorMask(false, false, false, false);
    gl.stencilFunc(gl.ALWAYS, 1, 0xff);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    for (const id of posed.mesh.masks) {
      const mask = pose.byId.get(id);
      if (mask) drawMesh(mask, true);
    }
    gl.colorMask(true, true, true, true);
    gl.stencilFunc(posed.mesh.invertMask ? gl.NOTEQUAL : gl.EQUAL, 1, 0xff);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
  };

  const renderer: WebGL2Renderer = {
    backend: 'webgl2',
    gl,
    /**
     * See {@link Renderer.isLost}.
     *
     * @returns True once lost.
     */
    isLost: () => gl.isContextLost(),
    /**
     * See {@link Renderer.resize}.
     *
     * @param width - Width in CSS pixels.
     * @param height - Height in CSS pixels.
     * @param pixelRatio - Device pixel ratio.
     */
    resize(width, height, pixelRatio = 1) {
      canvas.width = Math.max(1, Math.round(width * pixelRatio));
      canvas.height = Math.max(1, Math.round(height * pixelRatio));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    /**
     * See {@link Renderer.setModel}.
     *
     * @param next - The model.
     * @param images - Texture images.
     */
    setModel(next, images) {
      releaseModel();
      model = next;
      for (const mesh of next.meshes) meshes.get(mesh);
      textures = images.map(uploadTexture);
    },
    /** See {@link Renderer.clear}. */
    clear() {
      gl.clearColor(0, 0, 0, transparent ? 0 : 1);
      gl.clearStencil(0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    },
    /**
     * See {@link Renderer.draw}.
     *
     * @param pose - The pose.
     * @param view - View options.
     */
    draw(pose, view = {}) {
      renderer.clear();
      if (!model) return;
      const t = fitCanvas(model.canvas, canvas.width, canvas.height, view);
      gl.useProgram(program);
      gl.uniform4f(loc.view, t.scaleX, t.scaleY, t.offsetX, t.offsetY);
      gl.uniform1i(loc.texture, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.enable(gl.BLEND);
      gl.frontFace(view.yUp ? gl.CCW : gl.CW);

      // Upload every posed mesh first, so masks drawn early have this frame's shape.
      for (const posed of pose.byId.values()) {
        const buffers = meshes.get(posed.mesh);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers.positions);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, posed.positions);
      }
      meshes.prune(pose.byId);

      for (const posed of pose.meshes) {
        if (posed.mesh.masks.length > 0) drawMasks(posed, pose);
        else gl.disable(gl.STENCIL_TEST);
        setBlendMode(gl, posed.mesh.blendMode);
        drawMesh(posed, false);
      }
      gl.disable(gl.STENCIL_TEST);
      gl.bindVertexArray(null);
    },
    /** See {@link Renderer.dispose}. */
    dispose() {
      releaseModel();
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  return renderer;
}

/**
 * Sets the blend function for a mesh's blend mode. Colours are premultiplied.
 *
 * @param gl - The context.
 * @param mode - The blend mode.
 */
export function setBlendMode(gl: WebGL2RenderingContext, mode: BlendMode): void {
  switch (mode) {
    case 'additive':
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
      break;
    case 'multiply':
      gl.blendFuncSeparate(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      break;
    default:
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
}

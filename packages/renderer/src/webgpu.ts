/**
 * The WebGPU renderer: the same output as the WebGL2 renderer (blend modes,
 * tints, masks, culling, mipmapped premultiplied textures, multisampling),
 * on WebGPU. Created asynchronously, since WebGPU starts up that way.
 *
 * Masks use the stencil buffer as in WebGL2, but WebGPU cannot clear it in
 * the middle of a render pass, so each masked mesh writes its own stencil
 * value (1 to 255) and a new pass starts only when those run out.
 *
 * @module
 */
import type { ArtMesh, BlendMode, Model, Pose, PosedMesh } from '@vis-anima/core';
import type { Renderer, RendererOptions } from './renderer.js';
import { MeshUploads } from './uploads.js';
import { fitCanvas, type ViewOptions } from './view.js';

/** WGSL for meshes, their mask pass, and mipmap generation. */
export const WGSL_SHADERS = /* wgsl */ `
struct Draw {
  view: vec4f,     // scaleX, scaleY, offsetX, offsetY
  multiply: vec4f, // multiply tint rgb, opacity
  screen: vec4f,   // screen tint rgb, unused
};
@group(0) @binding(0) var<uniform> d: Draw;
@group(1) @binding(0) var tex: texture_2d<f32>;
@group(1) @binding(1) var samp: sampler;

struct VOut {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
};

@vertex fn vs(@location(0) p: vec2f, @location(1) uv: vec2f) -> VOut {
  var o: VOut;
  o.pos = vec4f(p * d.view.xy + d.view.zw, 0.0, 1.0);
  o.uv = uv;
  return o;
}

@fragment fn fs(i: VOut) -> @location(0) vec4f {
  let c = textureSample(tex, samp, i.uv);
  var rgb = c.rgb * d.multiply.rgb;
  rgb = rgb + d.screen.rgb * c.a - rgb * d.screen.rgb;
  return vec4f(rgb, c.a) * d.multiply.a;
}

@fragment fn fsMask(i: VOut) -> @location(0) vec4f {
  let c = textureSample(tex, samp, i.uv);
  if (c.a < 0.5) { discard; }
  return vec4f(0.0);
}

struct BlitOut {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
};

@vertex fn blitVs(@builtin(vertex_index) i: u32) -> BlitOut {
  let xy = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  var o: BlitOut;
  o.pos = vec4f(xy * 2.0 - 1.0, 0.0, 1.0);
  o.uv = vec2f(xy.x, 1.0 - xy.y);
  return o;
}

@fragment fn blitFs(i: BlitOut) -> @location(0) vec4f {
  return textureSample(tex, samp, i.uv);
}
`;

/** WebGPU flag values, from the specification (the DOM typings lack the constants). */
export const GPU_FLAGS = {
  /** `GPUShaderStage.VERTEX`. */
  stageVertex: 0x1,
  /** `GPUShaderStage.FRAGMENT`. */
  stageFragment: 0x2,
  /** `GPUColorWrite.ALL`. */
  writeAll: 0xf,
  /** `GPUBufferUsage.COPY_DST`. */
  bufferCopyDst: 0x8,
  /** `GPUBufferUsage.INDEX`. */
  bufferIndex: 0x10,
  /** `GPUBufferUsage.VERTEX`. */
  bufferVertex: 0x20,
  /** `GPUBufferUsage.UNIFORM`. */
  bufferUniform: 0x40,
  /** `GPUTextureUsage.COPY_DST`. */
  textureCopyDst: 0x2,
  /** `GPUTextureUsage.TEXTURE_BINDING`. */
  textureBinding: 0x4,
  /** `GPUTextureUsage.RENDER_ATTACHMENT`. */
  textureRenderAttachment: 0x10,
} as const;

/** Bytes between per-draw uniform blocks; the minimum dynamic offset alignment. */
const UNIFORM_STRIDE = 256;
/** Floats in one per-draw uniform block. */
const UNIFORM_FLOATS = 12;
/** Samples per pixel. */
const SAMPLE_COUNT = 4;
/** Stencil format: no depth is needed. */
const STENCIL_FORMAT: GPUTextureFormat = 'stencil8';
/** Texture format for model textures. */
const TEXTURE_FORMAT: GPUTextureFormat = 'rgba8unorm';

/** A renderer drawing with WebGPU. */
export interface WebGPURenderer extends Renderer {
  /** The GPU device. */
  readonly device: GPUDevice;
}

/** GPU resources for one mesh. */
interface GpuMesh {
  /** Posed positions, rewritten each frame. */
  positions: GPUBuffer;
  /** Texture coordinates. */
  uvs: GPUBuffer;
  /** Triangle indices. */
  indices: GPUBuffer;
  /** Number of indices. */
  count: number;
}

/** How a draw uses the stencil buffer. */
export type StencilUse = 'none' | 'write' | 'equal' | 'notEqual';

/** One draw call, planned before encoding. */
export interface DrawOp {
  /** The mesh. */
  posed: PosedMesh;
  /** Stencil use. */
  stencil: StencilUse;
  /** Stencil reference value. */
  ref: number;
  /** Starts a new render pass first, clearing the stencil buffer. */
  newPass: boolean;
}

/**
 * Reports whether WebGPU might be available. A true result can still fail
 * when no adapter is found.
 *
 * @returns True when `navigator.gpu` exists.
 */
export function isWebGPUSupported(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator && navigator.gpu !== undefined;
}

/**
 * Gives the pixel size of an image source.
 *
 * @param image - The image.
 * @returns Width and height.
 */
export function imageSize(image: TexImageSource): [number, number] {
  if (typeof VideoFrame !== 'undefined' && image instanceof VideoFrame)
    return [image.displayWidth, image.displayHeight];
  if (typeof HTMLImageElement !== 'undefined' && image instanceof HTMLImageElement)
    return [image.naturalWidth, image.naturalHeight];
  if (typeof HTMLVideoElement !== 'undefined' && image instanceof HTMLVideoElement)
    return [image.videoWidth, image.videoHeight];
  const sized = image as Pick<ImageBitmap, 'width' | 'height'>;
  return [sized.width, sized.height];
}

/**
 * Plans the draw calls for a pose: masks first for each masked mesh, each
 * masked mesh with its own stencil value.
 *
 * @param pose - The pose.
 * @returns The draws, in order.
 */
export function planDraws(pose: Pose): DrawOp[] {
  const ops: DrawOp[] = [];
  let ref = 0;
  for (const posed of pose.meshes) {
    if (posed.mesh.masks.length === 0) {
      ops.push({ posed, stencil: 'none', ref: 0, newPass: false });
      continue;
    }
    ref++;
    let newPass = false;
    if (ref > 255) {
      ref = 1;
      newPass = true;
    }
    let first = true;
    for (const id of posed.mesh.masks) {
      const mask = pose.byId.get(id);
      if (!mask) continue;
      ops.push({ posed: mask, stencil: 'write', ref, newPass: newPass && first });
      first = false;
    }
    ops.push({
      posed,
      stencil: posed.mesh.invertMask ? 'notEqual' : 'equal',
      ref,
      newPass: newPass && first,
    });
  }
  return ops;
}

/**
 * Gives the blend state for a blend mode; colours are premultiplied.
 *
 * @param mode - The blend mode.
 * @returns The blend state.
 */
export function blendState(mode: BlendMode): GPUBlendState {
  switch (mode) {
    case 'additive':
      return {
        color: { srcFactor: 'one', dstFactor: 'one' },
        alpha: { srcFactor: 'zero', dstFactor: 'one' },
      };
    case 'multiply':
      return {
        color: { srcFactor: 'dst', dstFactor: 'one-minus-src-alpha' },
        alpha: { srcFactor: 'zero', dstFactor: 'one' },
      };
    default:
      return {
        color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
        alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
      };
  }
}

/**
 * Creates a renderer that draws into the given canvas with WebGPU.
 *
 * @param canvas - The canvas to draw into. It must not have another context.
 * @param options - Rendering options; antialiasing is always on.
 * @returns The renderer.
 * @throws Error when WebGPU or a suitable adapter is unavailable.
 */
export async function createWebGPURenderer(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  options: RendererOptions = {},
): Promise<WebGPURenderer> {
  if (!isWebGPUSupported()) throw new Error('WebGPU is not available.');
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) throw new Error('No WebGPU adapter is available.');
  const device = await adapter.requestDevice();
  let lost = false;
  void device.lost.then(() => {
    lost = true;
  });
  const context = canvas.getContext('webgpu') as GPUCanvasContext | null;
  if (!context) throw new Error('Could not create a WebGPU canvas context.');
  const transparent = options.transparent ?? true;
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: transparent ? 'premultiplied' : 'opaque' });

  const module = device.createShaderModule({ code: WGSL_SHADERS });
  const uniformLayout = device.createBindGroupLayout({
    entries: [
      {
        binding: 0,
        visibility: GPU_FLAGS.stageVertex | GPU_FLAGS.stageFragment,
        buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: UNIFORM_FLOATS * 4 },
      },
    ],
  });
  const textureLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPU_FLAGS.stageFragment, texture: {} },
      { binding: 1, visibility: GPU_FLAGS.stageFragment, sampler: {} },
    ],
  });
  const layout = device.createPipelineLayout({ bindGroupLayouts: [uniformLayout, textureLayout] });
  const sampler = device.createSampler({
    magFilter: 'linear',
    minFilter: 'linear',
    mipmapFilter: 'linear',
    addressModeU: 'clamp-to-edge',
    addressModeV: 'clamp-to-edge',
  });
  const blitSampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  const blitPipeline = device.createRenderPipeline({
    layout: device.createPipelineLayout({
      bindGroupLayouts: [device.createBindGroupLayout({ entries: [] }), textureLayout],
    }),
    vertex: { module, entryPoint: 'blitVs' },
    fragment: { module, entryPoint: 'blitFs', targets: [{ format: TEXTURE_FORMAT }] },
    primitive: { topology: 'triangle-list' },
  });
  const emptyGroup = device.createBindGroup({
    layout: blitPipeline.getBindGroupLayout(0),
    entries: [],
  });

  const pipelines = new Map<string, GPURenderPipeline>();
  /**
   * Gets (creating once) the pipeline for a combination of states.
   *
   * @param stencil - Stencil use.
   * @param blend - Blend mode.
   * @param cull - Whether back faces are culled.
   * @param yUp - The view's axis direction, which decides the front face.
   * @returns The pipeline.
   */
  const pipelineFor = (
    stencil: StencilUse,
    blend: BlendMode,
    cull: boolean,
    yUp: boolean,
  ): GPURenderPipeline => {
    const key = `${stencil}:${blend}:${cull}:${yUp}`;
    let pipeline = pipelines.get(key);
    if (pipeline) return pipeline;
    const write = stencil === 'write';
    const compare: GPUCompareFunction =
      stencil === 'equal' ? 'equal' : stencil === 'notEqual' ? 'not-equal' : 'always';
    const face: GPUStencilFaceState = {
      compare,
      passOp: write ? 'replace' : 'keep',
      failOp: 'keep',
      depthFailOp: 'keep',
    };
    pipeline = device.createRenderPipeline({
      layout,
      vertex: {
        module,
        entryPoint: 'vs',
        buffers: [
          { arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }] },
          { arrayStride: 8, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x2' }] },
        ],
      },
      fragment: {
        module,
        entryPoint: write ? 'fsMask' : 'fs',
        targets: [
          write
            ? { format, writeMask: 0 }
            : { format, blend: blendState(blend), writeMask: GPU_FLAGS.writeAll },
        ],
      },
      primitive: {
        topology: 'triangle-list',
        cullMode: cull && !write ? 'back' : 'none',
        frontFace: yUp ? 'ccw' : 'cw',
      },
      depthStencil: {
        format: STENCIL_FORMAT,
        stencilFront: face,
        stencilBack: face,
        stencilReadMask: 0xff,
        stencilWriteMask: write ? 0xff : 0,
      },
      multisample: { count: SAMPLE_COUNT },
    });
    pipelines.set(key, pipeline);
    return pipeline;
  };

  let model: Model | null = null;
  // Arrow wrappers: the upload and release helpers are declared below.
  const meshes = new MeshUploads<GpuMesh>(
    (mesh) => uploadMesh(mesh),
    (buffers) => releaseMesh(buffers),
  );
  let textures: GPUTexture[] = [];
  let textureGroups: GPUBindGroup[] = [];
  let uniformBuffer: GPUBuffer | null = null;
  let uniformGroup: GPUBindGroup | null = null;
  let uniformData = new Float32Array(0);
  let msaa: GPUTexture | null = null;
  let stencil: GPUTexture | null = null;

  /**
   * Creates a GPU buffer holding data.
   *
   * @param data - The contents.
   * @param usage - Buffer usage flags (COPY_DST is added).
   * @returns The buffer.
   */
  const bufferWith = (data: Float32Array | Uint16Array, usage: number): GPUBuffer => {
    const size = Math.max(4, Math.ceil(data.byteLength / 4) * 4);
    const buffer = device.createBuffer({
      size,
      usage: usage | GPU_FLAGS.bufferCopyDst,
      mappedAtCreation: true,
    });
    const view =
      data instanceof Uint16Array
        ? new Uint16Array(buffer.getMappedRange())
        : new Float32Array(buffer.getMappedRange());
    view.set(data);
    buffer.unmap();
    return buffer;
  };

  /**
   * Uploads a texture with premultiplied alpha and fills its mipmaps.
   *
   * @param image - The image.
   * @returns The texture.
   */
  const uploadTexture = (image: TexImageSource): GPUTexture => {
    const [width, height] = imageSize(image);
    const levels = Math.floor(Math.log2(Math.max(width, height, 1))) + 1;
    const texture = device.createTexture({
      size: [width, height],
      format: TEXTURE_FORMAT,
      mipLevelCount: levels,
      usage:
        GPU_FLAGS.textureBinding | GPU_FLAGS.textureCopyDst | GPU_FLAGS.textureRenderAttachment,
    });
    device.queue.copyExternalImageToTexture(
      { source: image as GPUCopyExternalImageSource },
      { texture, premultipliedAlpha: true },
      [width, height],
    );
    const encoder = device.createCommandEncoder();
    for (let level = 1; level < levels; level++) {
      const source = device.createBindGroup({
        layout: textureLayout,
        entries: [
          {
            binding: 0,
            resource: texture.createView({ baseMipLevel: level - 1, mipLevelCount: 1 }),
          },
          { binding: 1, resource: blitSampler },
        ],
      });
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: texture.createView({ baseMipLevel: level, mipLevelCount: 1 }),
            loadOp: 'clear',
            storeOp: 'store',
          },
        ],
      });
      pass.setPipeline(blitPipeline);
      pass.setBindGroup(0, emptyGroup);
      pass.setBindGroup(1, source);
      pass.draw(3);
      pass.end();
    }
    device.queue.submit([encoder.finish()]);
    return texture;
  };

  /**
   * Frees one mesh's GPU buffers.
   *
   * @param m - The buffers.
   */
  const releaseMesh = (m: GpuMesh): void => {
    m.positions.destroy();
    m.uvs.destroy();
    m.indices.destroy();
  };

  /**
   * Uploads one mesh's static data.
   *
   * @param mesh - The mesh.
   * @returns Its GPU buffers.
   */
  const uploadMesh = (mesh: ArtMesh): GpuMesh => ({
    positions: bufferWith(new Float32Array(mesh.uvs.length), GPU_FLAGS.bufferVertex),
    uvs: bufferWith(mesh.uvs, GPU_FLAGS.bufferVertex),
    indices: bufferWith(mesh.indices, GPU_FLAGS.bufferIndex),
    count: mesh.indices.length,
  });

  /** Frees the current model's GPU resources. */
  const releaseModel = (): void => {
    meshes.clear();
    for (const t of textures) t.destroy();
    textures = [];
    textureGroups = [];
    model = null;
  };

  /** Makes the multisample and stencil targets match the canvas size. */
  const ensureTargets = (): void => {
    const width = canvas.width;
    const height = canvas.height;
    if (msaa && msaa.width === width && msaa.height === height) return;
    msaa?.destroy();
    stencil?.destroy();
    msaa = device.createTexture({
      size: [width, height],
      format,
      sampleCount: SAMPLE_COUNT,
      usage: GPU_FLAGS.textureRenderAttachment,
    });
    stencil = device.createTexture({
      size: [width, height],
      format: STENCIL_FORMAT,
      sampleCount: SAMPLE_COUNT,
      usage: GPU_FLAGS.textureRenderAttachment,
    });
  };

  /**
   * Makes the per-draw uniform buffer big enough.
   *
   * @param draws - Number of draws this frame.
   */
  const ensureUniforms = (draws: number): void => {
    const needed = Math.max(1, draws) * UNIFORM_STRIDE;
    if (uniformBuffer && uniformBuffer.size >= needed) return;
    uniformBuffer?.destroy();
    const size = Math.max(needed, (uniformBuffer?.size ?? 0) * 2);
    uniformBuffer = device.createBuffer({
      size,
      usage: GPU_FLAGS.bufferUniform | GPU_FLAGS.bufferCopyDst,
    });
    uniformData = new Float32Array(size / 4);
    uniformGroup = device.createBindGroup({
      layout: uniformLayout,
      entries: [{ binding: 0, resource: { buffer: uniformBuffer, size: UNIFORM_FLOATS * 4 } }],
    });
  };

  /**
   * Begins a render pass.
   *
   * @param encoder - The command encoder.
   * @param target - The canvas texture view to resolve into.
   * @param clearColor - Clear the colour too (the first pass only).
   * @returns The pass.
   */
  const beginPass = (
    encoder: GPUCommandEncoder,
    target: GPUTextureView,
    clearColor: boolean,
  ): GPURenderPassEncoder =>
    encoder.beginRenderPass({
      colorAttachments: [
        {
          view: (msaa as GPUTexture).createView(),
          resolveTarget: target,
          clearValue: { r: 0, g: 0, b: 0, a: transparent ? 0 : 1 },
          loadOp: clearColor ? 'clear' : 'load',
          storeOp: 'store',
        },
      ],
      depthStencilAttachment: {
        view: (stencil as GPUTexture).createView(),
        stencilClearValue: 0,
        stencilLoadOp: 'clear',
        stencilStoreOp: 'discard',
      },
    });

  /**
   * Encodes and submits a frame.
   *
   * @param pose - The pose, or null to just clear.
   * @param view - View options.
   */
  const render = (pose: Pose | null, view: ViewOptions): void => {
    ensureTargets();
    const target = context.getCurrentTexture().createView();
    const encoder = device.createCommandEncoder();
    if (!pose || !model) {
      beginPass(encoder, target, true).end();
      device.queue.submit([encoder.finish()]);
      return;
    }
    const t = fitCanvas(model.canvas, canvas.width, canvas.height, view);
    const ops = planDraws(pose);
    ensureUniforms(ops.length);
    ops.forEach((op, i) => {
      const o = (i * UNIFORM_STRIDE) / 4;
      const p = op.posed;
      uniformData.set([t.scaleX, t.scaleY, t.offsetX, t.offsetY], o);
      uniformData.set([p.multiply[0], p.multiply[1], p.multiply[2], p.opacity], o + 4);
      uniformData.set([p.screen[0], p.screen[1], p.screen[2], 0], o + 8);
    });
    device.queue.writeBuffer(
      uniformBuffer as GPUBuffer,
      0,
      uniformData,
      0,
      (ops.length * UNIFORM_STRIDE) / 4,
    );
    for (const posed of pose.byId.values())
      device.queue.writeBuffer(meshes.get(posed.mesh).positions, 0, posed.positions);
    meshes.prune(pose.byId);

    let pass = beginPass(encoder, target, true);
    const yUp = view.yUp ?? false;
    ops.forEach((op, i) => {
      if (op.newPass) {
        pass.end();
        pass = beginPass(encoder, target, false);
      }
      const gpu = meshes.peek(op.posed.mesh.id);
      const group = textureGroups[op.posed.mesh.texture];
      if (!gpu || !group) return;
      pass.setPipeline(
        pipelineFor(op.stencil, op.posed.mesh.blendMode, op.posed.mesh.culling, yUp),
      );
      pass.setStencilReference(op.ref);
      pass.setBindGroup(0, uniformGroup as GPUBindGroup, [i * UNIFORM_STRIDE]);
      pass.setBindGroup(1, group);
      pass.setVertexBuffer(0, gpu.positions);
      pass.setVertexBuffer(1, gpu.uvs);
      pass.setIndexBuffer(gpu.indices, 'uint16');
      pass.drawIndexed(gpu.count);
    });
    pass.end();
    device.queue.submit([encoder.finish()]);
  };

  const renderer: WebGPURenderer = {
    backend: 'webgpu',
    device,
    /**
     * See {@link Renderer.isLost}.
     *
     * @returns True once lost.
     */
    isLost: () => lost,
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
      textureGroups = textures.map((texture) =>
        device.createBindGroup({
          layout: textureLayout,
          entries: [
            { binding: 0, resource: texture.createView() },
            { binding: 1, resource: sampler },
          ],
        }),
      );
    },
    /** See {@link Renderer.clear}. */
    clear() {
      render(null, {});
    },
    /**
     * See {@link Renderer.draw}.
     *
     * @param pose - The pose.
     * @param view - View options.
     */
    draw(pose, view = {}) {
      render(pose, view);
    },
    /** See {@link Renderer.dispose}. */
    dispose() {
      releaseModel();
      uniformBuffer?.destroy();
      msaa?.destroy();
      stencil?.destroy();
      context.unconfigure();
      device.destroy();
    },
  };
  return renderer;
}

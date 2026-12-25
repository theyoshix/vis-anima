/**
 * Choosing a graphics API: WebGL2 works everywhere the player runs; WebGPU
 * is newer and used when asked for (or, with `auto`, when available).
 *
 * @module
 */
import { createRenderer, type Renderer, type RendererOptions } from './renderer.js';
import { createWebGPURenderer, isWebGPUSupported } from './webgpu.js';

/** Which graphics API to use: one of them, or `auto` for WebGPU when available, else WebGL2. */
export type BackendChoice = 'webgl2' | 'webgpu' | 'auto';

/**
 * Creates a renderer with the chosen graphics API.
 *
 * With `auto`, WebGPU is tried first and WebGL2 used when no WebGPU adapter
 * is found. The GPU is checked before the canvas is touched, since a canvas
 * can only ever have one kind of context.
 *
 * @param canvas - The canvas to draw into.
 * @param choice - The graphics API. Defaults to `webgl2`.
 * @param options - Rendering options.
 * @returns The renderer.
 * @throws Error when the chosen API (or, with `auto`, both) is unavailable.
 */
export async function createRendererFor(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  choice: BackendChoice = 'webgl2',
  options: RendererOptions = {},
): Promise<Renderer> {
  if (choice === 'webgl2') return createRenderer(canvas, options);
  if (choice === 'webgpu') return createWebGPURenderer(canvas, options);
  if (isWebGPUSupported()) {
    const adapter = await navigator.gpu.requestAdapter();
    if (adapter) return createWebGPURenderer(canvas, options);
  }
  return createRenderer(canvas, options);
}

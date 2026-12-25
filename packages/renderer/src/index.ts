/**
 * `@vis-anima/renderer`: draws a posed model to a canvas with WebGL2.
 *
 * Handles textured meshes, colour tints, premultiplied alpha on a transparent
 * background, normal / additive / multiply blending, back-face culling and
 * clipping masks (via the stencil buffer).
 *
 * @module
 */
export * from './renderer.js';
export * from './view.js';
export * from './shaders.js';
export * from './webgpu.js';
export * from './backend.js';

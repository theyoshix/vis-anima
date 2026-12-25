/**
 * `@vis-anima/authoring`: builds and combines models. Imports layered PSD
 * files (one auto-meshed art mesh per layer, one part per group, pixels
 * packed into texture atlases), merges two models into one, and edits
 * meshes (adding, removing and moving vertices) without losing their keyforms.
 *
 * ```ts
 * import { importPsd, mergeModels, encodePng } from '@vis-anima/authoring';
 * const { model, textures, warnings } = await importPsd(psdBytes, { encode: encodePng });
 * ```
 *
 * Works on plain RGBA buffers and never touches the DOM, so it runs in
 * workers, Node and tests.
 *
 * @module
 */
export * from './image.js';
export * from './atlas.js';
export * from './automesh.js';
export * from './psd.js';
export * from './merge.js';
export * from './mesh-edit.js';

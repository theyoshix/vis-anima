/**
 * Fitting a model's canvas into the viewport.
 *
 * @module
 */
import type { CanvasInfo } from '@vis-anima/core';

/** How the model is placed in the viewport. */
export interface ViewOptions {
  /** Extra zoom on top of fitting the whole canvas. Defaults to 1. */
  zoom?: number;
  /** Horizontal pan in model units. Defaults to 0. */
  panX?: number;
  /** Vertical pan in model units. Defaults to 0. */
  panY?: number;
  /** Treat model y as pointing up instead of down. Defaults to false. */
  yUp?: boolean;
}

/** Scale and offset that map model units to clip space: `clip = model * scale + offset`. */
export interface ViewTransform {
  /** X scale. */
  scaleX: number;
  /** Y scale. */
  scaleY: number;
  /** X offset. */
  offsetX: number;
  /** Y offset. */
  offsetY: number;
}

/**
 * Computes the transform that fits the model's whole canvas into the viewport, centred.
 *
 * @param canvas - The model's canvas information.
 * @param viewportWidth - Drawing buffer width in pixels.
 * @param viewportHeight - Drawing buffer height in pixels.
 * @param options - Zoom, pan and axis direction.
 * @returns The transform.
 */
export function fitCanvas(
  canvas: CanvasInfo,
  viewportWidth: number,
  viewportHeight: number,
  options: ViewOptions = {},
): ViewTransform {
  const ppu = canvas.pixelsPerUnit || 1;
  const widthUnits = canvas.width / ppu;
  const heightUnits = canvas.height / ppu;
  // Centre of the canvas, in model units relative to the origin.
  const centreX = (canvas.width / 2 - canvas.originX) / ppu + (options.panX ?? 0);
  const centreY = (canvas.height / 2 - canvas.originY) / ppu + (options.panY ?? 0);
  const pixelsPerUnit =
    Math.min(viewportWidth / widthUnits, viewportHeight / heightUnits) * (options.zoom ?? 1);
  const scaleX = (pixelsPerUnit * 2) / viewportWidth;
  const scaleY = ((pixelsPerUnit * 2) / viewportHeight) * (options.yUp ? 1 : -1);
  return { scaleX, scaleY, offsetX: -centreX * scaleX, offsetY: -centreY * scaleY };
}

/** A rectangle in model units (y down), the shape of `Region` in `@vis-anima/core`. */
export interface ViewRegion {
  /** Left edge. */
  x: number;
  /** Top edge. */
  y: number;
  /** Width. */
  width: number;
  /** Height. */
  height: number;
}

/**
 * Computes the view that fits a region of the model into the viewport, centred.
 *
 * @param canvas - The model's canvas information.
 * @param region - The region to show, in model units.
 * @param viewportWidth - Drawing buffer width in pixels.
 * @param viewportHeight - Drawing buffer height in pixels.
 * @returns Zoom and pan for {@link fitCanvas} (and so for the renderer's `draw`).
 */
export function viewForRegion(
  canvas: CanvasInfo,
  region: ViewRegion,
  viewportWidth: number,
  viewportHeight: number,
): ViewOptions {
  const ppu = canvas.pixelsPerUnit || 1;
  const fitAll = Math.min(
    viewportWidth / (canvas.width / ppu),
    viewportHeight / (canvas.height / ppu),
  );
  const fitRegion = Math.min(
    viewportWidth / Math.max(region.width, 1e-6),
    viewportHeight / Math.max(region.height, 1e-6),
  );
  return {
    zoom: fitRegion / fitAll,
    panX: region.x + region.width / 2 - (canvas.width / 2 - canvas.originX) / ppu,
    panY: region.y + region.height / 2 - (canvas.height / 2 - canvas.originY) / ppu,
  };
}

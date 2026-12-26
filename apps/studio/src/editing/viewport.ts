/**
 * Viewport maths: converting between screen pixels and canvas units, and
 * zooming about the pointer. Matches the renderer's `fitCanvas` placement.
 *
 * @module
 */
import type { CanvasInfo } from '@vis-anima/core';
import { fitCanvas } from '@vis-anima/renderer';
import type { Bounds } from './deformers.js';

/** Pan and zoom of the editor viewport. */
export interface ViewState {
  /** Zoom on top of fitting the whole canvas. */
  zoom: number;
  /** Horizontal pan in canvas units. */
  panX: number;
  /** Vertical pan in canvas units. */
  panY: number;
}

/** The view that shows the whole canvas. */
export const DEFAULT_VIEW: ViewState = { zoom: 1, panX: 0, panY: 0 };

/** Smallest and largest zoom. */
export const ZOOM_LIMITS = { min: 0.1, max: 40 } as const;

/** Linear mapping from canvas units to screen pixels: `screen = canvas * scale + offset`. */
export interface ScreenMapping {
  /** Pixels per canvas unit. */
  scale: number;
  /** Screen x of canvas x = 0. */
  offsetX: number;
  /** Screen y of canvas y = 0. */
  offsetY: number;
}

/**
 * Computes the canvas-to-screen mapping.
 *
 * @param canvas - Model canvas information.
 * @param width - Viewport width in pixels.
 * @param height - Viewport height in pixels.
 * @param view - Pan and zoom.
 * @returns The mapping. Canvas y points down, like the screen.
 */
export function screenMapping(
  canvas: CanvasInfo,
  width: number,
  height: number,
  view: ViewState,
): ScreenMapping {
  const t = fitCanvas(canvas, width, height, view);
  // clip = model * scale + offset; screen x = (clip + 1) / 2 * width; screen y = (1 - clip) / 2 * height.
  return {
    scale: (t.scaleX * width) / 2,
    offsetX: ((t.offsetX + 1) * width) / 2,
    offsetY: ((1 - t.offsetY) * height) / 2,
  };
}

/**
 * Converts canvas units to screen pixels.
 *
 * @param m - The mapping.
 * @param x - Canvas x.
 * @param y - Canvas y.
 * @returns Screen position.
 */
export function toScreen(m: ScreenMapping, x: number, y: number): [number, number] {
  return [x * m.scale + m.offsetX, y * m.scale + m.offsetY];
}

/**
 * Converts screen pixels to canvas units.
 *
 * @param m - The mapping.
 * @param sx - Screen x.
 * @param sy - Screen y.
 * @returns Canvas position.
 */
export function toCanvas(m: ScreenMapping, sx: number, sy: number): [number, number] {
  return [(sx - m.offsetX) / m.scale, (sy - m.offsetY) / m.scale];
}

/**
 * Zooms by a factor, keeping the canvas point under the pointer in place.
 *
 * @param canvas - Model canvas information.
 * @param width - Viewport width.
 * @param height - Viewport height.
 * @param view - Current view.
 * @param factor - Zoom multiplier.
 * @param sx - Pointer screen x.
 * @param sy - Pointer screen y.
 * @returns The new view.
 */
export function zoomAt(
  canvas: CanvasInfo,
  width: number,
  height: number,
  view: ViewState,
  factor: number,
  sx: number,
  sy: number,
): ViewState {
  const zoom = Math.min(ZOOM_LIMITS.max, Math.max(ZOOM_LIMITS.min, view.zoom * factor));
  const before = toCanvas(screenMapping(canvas, width, height, view), sx, sy);
  const scaled = { ...view, zoom };
  const after = toCanvas(screenMapping(canvas, width, height, scaled), sx, sy);
  return { zoom, panX: view.panX + before[0] - after[0], panY: view.panY + before[1] - after[1] };
}

/**
 * Pans by a screen offset.
 *
 * @param canvas - Model canvas information.
 * @param width - Viewport width.
 * @param height - Viewport height.
 * @param view - Current view.
 * @param dx - Screen x offset in pixels.
 * @param dy - Screen y offset in pixels.
 * @returns The new view.
 */
export function panBy(
  canvas: CanvasInfo,
  width: number,
  height: number,
  view: ViewState,
  dx: number,
  dy: number,
): ViewState {
  const { scale } = screenMapping(canvas, width, height, view);
  return { ...view, panX: view.panX - dx / scale, panY: view.panY - dy / scale };
}

/** A rectangle inside the viewport, in screen pixels from its top left corner. */
export interface ScreenRect {
  /** Left edge. */
  left: number;
  /** Top edge. */
  top: number;
  /** Width. */
  width: number;
  /** Height. */
  height: number;
}

/**
 * The view that fits the whole canvas inside a rectangle of the viewport,
 * such as the space left between the panels.
 *
 * @param canvas - Model canvas information.
 * @param width - Viewport width.
 * @param height - Viewport height.
 * @param rect - Where the canvas should fit.
 * @returns The view, centred in the rectangle.
 */
export function viewInside(
  canvas: CanvasInfo,
  width: number,
  height: number,
  rect: ScreenRect,
): ViewState {
  const full = screenMapping(canvas, width, height, DEFAULT_VIEW).scale;
  const ppu = canvas.pixelsPerUnit || 1;
  const inside = Math.min(
    (Math.max(1, rect.width) * ppu) / canvas.width,
    (Math.max(1, rect.height) * ppu) / canvas.height,
  );
  const zoom = Math.min(ZOOM_LIMITS.max, Math.max(ZOOM_LIMITS.min, inside / full));
  return panBy(
    canvas,
    width,
    height,
    { ...DEFAULT_VIEW, zoom },
    rect.left + rect.width / 2 - width / 2,
    rect.top + rect.height / 2 - height / 2,
  );
}

/** Closest that zooming to something goes, so a tiny part keeps its surroundings. */
const FOCUS_ZOOM_MAX = 12;
/** Share of the space that something zoomed to fills. */
const FOCUS_FILL = 0.84;

/**
 * The view that shows an area of the canvas as large as fits inside a
 * rectangle of the viewport.
 *
 * @param canvas - Model canvas information.
 * @param width - Viewport width.
 * @param height - Viewport height.
 * @param rect - Where the area should fit.
 * @param area - The area, in canvas units.
 * @returns The view, with the area centred in the rectangle.
 */
export function viewOf(
  canvas: CanvasInfo,
  width: number,
  height: number,
  rect: ScreenRect,
  area: Bounds,
): ViewState {
  const full = screenMapping(canvas, width, height, DEFAULT_VIEW).scale;
  const scale =
    FOCUS_FILL *
    Math.min(
      Math.max(1, rect.width) / Math.max(1e-6, area.maxX - area.minX),
      Math.max(1, rect.height) / Math.max(1e-6, area.maxY - area.minY),
    );
  const zoom = Math.min(FOCUS_ZOOM_MAX, Math.max(ZOOM_LIMITS.min, scale / full));
  const view = { ...DEFAULT_VIEW, zoom };
  const [x, y] = toScreen(
    screenMapping(canvas, width, height, view),
    (area.minX + area.maxX) / 2,
    (area.minY + area.maxY) / 2,
  );
  return panBy(
    canvas,
    width,
    height,
    view,
    rect.left + rect.width / 2 - x,
    rect.top + rect.height / 2 - y,
  );
}

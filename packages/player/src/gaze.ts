/**
 * Gaze towards things on the page: turning a point on screen (the pointer,
 * a text box, a new message) into a `look_at` direction for an avatar shown
 * in a box on the same screen.
 *
 * No browser dependencies.
 *
 * @module
 */

/** A rectangle on screen, as `getBoundingClientRect` gives it. */
export interface ScreenBox {
  /** Left edge, in pixels. */
  left: number;
  /** Top edge, in pixels. */
  top: number;
  /** Width in pixels. */
  width: number;
  /** Height in pixels. */
  height: number;
}

/** A point on screen, in pixels. */
export interface ScreenPoint {
  /** From the left. */
  x: number;
  /** From the top. */
  y: number;
}

/** Options for {@link gazeTowards}. */
export interface GazeOptions {
  /**
   * Where the eyes are in the avatar's box, as a fraction of its height from
   * the top. Defaults to {@link EYE_HEIGHT}; use less for a full figure.
   */
  eyeHeight?: number;
  /**
   * Distance at which the avatar looks as far as it can, in pixels. Defaults
   * to the larger side of the box.
   */
  reach?: number;
}

/** A `look_at` direction. */
export interface Gaze {
  /** From -1 (left) to 1 (right). */
  x: number;
  /** From -1 (down) to 1 (up). */
  y: number;
}

/** Usual height of the eyes in an avatar's box: head-and-shoulders framing. */
export const EYE_HEIGHT = 0.3;

/**
 * The `look_at` direction from an avatar towards a point on screen. Nearby
 * points turn the eyes and head a little, distant ones as far as they go.
 *
 * @param box - The avatar's box on screen.
 * @param point - What to look at.
 * @param options - Where the eyes are, and how far away is far.
 * @returns `x` and `y`, each from -1 to 1 (`y` up).
 */
export function gazeTowards(box: ScreenBox, point: ScreenPoint, options: GazeOptions = {}): Gaze {
  const eyeX = box.left + box.width / 2;
  const eyeY = box.top + box.height * (options.eyeHeight ?? EYE_HEIGHT);
  const reach = Math.max(options.reach ?? Math.max(box.width, box.height), 1);
  const dx = (point.x - eyeX) / reach;
  const dy = (eyeY - point.y) / reach;
  /**
   * Eases off towards the limit, so far things don't all look the same.
   *
   * @param d - Distance in reaches.
   * @returns From -1 to 1.
   */
  const ease = (d: number) => Math.tanh(1.3 * d);
  return { x: ease(dx), y: ease(dy) };
}

/**
 * The middle of a box, for looking at an element.
 *
 * @param box - The element's box.
 * @returns Its centre.
 */
export function centreOfBox(box: ScreenBox): ScreenPoint {
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

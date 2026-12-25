/**
 * Shared pointer types for the editor components.
 *
 * @module
 */

/** The part of a mouse or pointer event that gives its position. */
export interface PointerPosition {
  /** X in viewport pixels. */
  clientX: number;
  /** Y in viewport pixels. */
  clientY: number;
}

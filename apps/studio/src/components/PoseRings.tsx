/**
 * The rings on the character that are dragged to pose it.
 *
 * @module
 */
import type { Id, Model } from '@vis-anima/core';
import { useRef, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { dragRing, ringPoint, ringsOf, type PoseRing } from '../editing/rings.js';
import { toScreen, type ScreenMapping } from '../editing/viewport.js';
import { currentModel, studioStore, useStudio, valueLookup, type Studio } from '../store.js';

/** How far an arrow key drags a ring, in screen pixels. */
const KEY_STEP_PX = 10;
/** Directions of the arrow keys. */
const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/**
 * Whether the rings are shown: wherever the character is posed, except
 * while editing points, which they would cover.
 *
 * @param state - Store state.
 * @returns True when they are.
 */
export function showsRings(state: Pick<Studio, 'tab' | 'detail'>): boolean {
  if (state.tab === 'rig') return !state.detail;
  if (state.tab === 'physics') return !state.detail;
  return state.tab !== 'preview';
}

/**
 * Moves the rings to where the character is now.
 *
 * @param host - The element {@link PoseRings} fills, or null.
 * @param model - The model, or null.
 * @param values - Current parameter values.
 * @param m - The canvas-to-screen mapping, or null.
 */
export function placeRings(
  host: HTMLElement | null,
  model: Model | null,
  values: Record<Id, number>,
  m: ScreenMapping | null,
): void {
  if (!host?.childElementCount || !model || !m) return;
  const valueOf = valueLookup(model, values);
  for (const ring of ringsOf(model)) {
    const element = host.querySelector<HTMLElement>(`[data-ring="${ring.id}"]`);
    if (!element) continue;
    const [x, y] = toScreen(m, ...ringPoint(model, ring.anchor, valueOf));
    element.style.transform = `translate(${x}px, ${y}px)`;
  }
}

/** Props for {@link PoseRings}. */
export interface PoseRingsProps {
  /** Receives the element to pass to {@link placeRings}. */
  host: RefObject<HTMLDivElement | null>;
  /**
   * Reads the canvas-to-screen mapping.
   *
   * @returns The mapping, or null when nothing is open.
   */
  mapping: () => ScreenMapping | null;
}

/** A ring being dragged. */
interface RingDrag {
  /** Pointer x when it began. */
  x: number;
  /** Pointer y when it began. */
  y: number;
  /** Parameter values when it began. */
  values: Record<Id, number>;
}

/**
 * The rings. The viewport places them each time it draws.
 *
 * @param props - The host and mapping.
 * @returns The rings.
 */
export function PoseRings({ host, mapping }: PoseRingsProps) {
  const model = useStudio(currentModel);
  const shown = useStudio(showsRings);
  const drag = useRef<RingDrag | null>(null);

  /**
   * Poses the character for a drag.
   *
   * @param ring - The ring.
   * @param values - Parameter values when the drag began.
   * @param dx - Screen pixels dragged right.
   * @param dy - Screen pixels dragged down.
   */
  const pose = (ring: PoseRing, values: Record<Id, number>, dx: number, dy: number) => {
    const m = mapping();
    if (!model || !m) return;
    studioStore
      .getState()
      .setValues(
        dragRing(model, ring, valueLookup(model, values), dx / m.scale, dy / m.scale, m.scale),
      );
  };

  /**
   * Starts a drag, and opens the ring's part in Build.
   *
   * @param event - The pointer event.
   * @param ring - The ring.
   */
  const start = (event: PointerEvent<HTMLButtonElement>, ring: PoseRing) => {
    if (event.button !== 0) return;
    // Otherwise the viewport would pick what is under the ring.
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const state = studioStore.getState();
    drag.current = { x: event.clientX, y: event.clientY, values: state.values };
    if (state.tab === 'rig') state.select(ring.part.ids);
  };

  /**
   * Continues a drag.
   *
   * @param event - The pointer event.
   * @param ring - The ring.
   */
  const move = (event: PointerEvent<HTMLButtonElement>, ring: PoseRing) => {
    const d = drag.current;
    if (!d) {
      const state = studioStore.getState();
      if (state.tab === 'rig') state.setHovered(ring.part.ids);
      event.stopPropagation();
      return;
    }
    event.stopPropagation();
    pose(ring, d.values, event.clientX - d.x, event.clientY - d.y);
  };

  /**
   * Drags with the arrow keys.
   *
   * @param event - The key event.
   * @param ring - The ring.
   */
  const nudge = (event: KeyboardEvent, ring: PoseRing) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    pose(ring, studioStore.getState().values, arrow[0] * KEY_STEP_PX, arrow[1] * KEY_STEP_PX);
  };

  /**
   * Puts what a ring moves back to rest.
   *
   * @param ring - The ring.
   */
  const reset = (ring: PoseRing) => {
    const ids = [...ring.reach, ...ring.axes.map((a) => a.parameter)];
    studioStore
      .getState()
      .setValues(
        Object.fromEntries(
          (model?.parameters ?? []).filter((p) => ids.includes(p.id)).map((p) => [p.id, p.default]),
        ),
      );
  };

  /** Ends a drag. */
  const end = () => {
    drag.current = null;
  };

  return (
    <div ref={host} className="rings">
      {shown &&
        model &&
        ringsOf(model).map((ring) => (
          <button
            key={ring.id}
            type="button"
            className="ring"
            data-ring={ring.id}
            aria-label={`Pose: ${ring.name}`}
            title="Drag to pose. Double-click to reset."
            onPointerDown={(e) => start(e, ring)}
            onPointerMove={(e) => move(e, ring)}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={end}
            onKeyDown={(e) => nudge(e, ring)}
            onDoubleClick={() => reset(ring)}
          >
            <span className="ring__name">{ring.name}</span>
          </button>
        ))}
    </div>
  );
}

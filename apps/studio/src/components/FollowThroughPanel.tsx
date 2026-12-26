/**
 * The right panel in Animate: how hair, a tail and the like trail behind.
 *
 * @module
 */
import type { Model } from '@vis-anima/core';
import type { CSSProperties } from 'react';
import { feelOf, pushersOf, setFeel, trailsOf, type Trail } from '../editing/follow-through.js';
import { swayThrough } from '../rehearsal.js';
import { currentModel, studioStore, useStudio } from '../store.js';

/** Props for {@link FeelSlider}. */
interface FeelSliderProps {
  /** What it changes, for assistive technology. */
  label: string;
  /** What the left and right ends mean. */
  ends: readonly [string, string];
  /** The value, from 0 to 1. */
  value: number;
  /**
   * Called while it is dragged.
   *
   * @param value - The new value.
   */
  onDrag: (value: number) => void;
  /** Called when it is let go. */
  onDone: () => void;
}

/**
 * A slider with a word at each end. A whole drag is one step to undo.
 *
 * @param props - What it changes.
 * @returns The slider.
 */
function FeelSlider({ label, ends, value, onDrag, onDone }: FeelSliderProps) {
  /** Finishes a drag, if there was one. */
  const done = () => {
    if (!studioStore.getState().gesture) return;
    studioStore.getState().endGesture();
    onDone();
  };
  return (
    <div className="feel__slider">
      <input
        type="range"
        aria-label={label}
        min={0}
        max={1}
        step={0.01}
        value={value}
        style={{ '--fill': `${value * 100}%` } as CSSProperties}
        onChange={(e) => {
          const state = studioStore.getState();
          if (!state.gesture) state.beginGesture(`Change ${label.toLowerCase()}`);
          onDrag(Number(e.target.value));
        }}
        onPointerUp={done}
        onPointerCancel={done}
        onKeyUp={done}
        onBlur={done}
      />
      <div className="param__ends">
        <span>{ends[0]}</span>
        <span>{ends[1]}</span>
      </div>
    </div>
  );
}

/** Props for {@link TrailControls}. */
interface TrailControlsProps {
  /** The model. */
  model: Model;
  /** What trails. */
  trail: Trail;
}

/**
 * The sliders for one thing that trails behind.
 *
 * @param props - The model and trail.
 * @returns The sliders.
 */
function TrailControls({ model, trail }: TrailControlsProps) {
  const feel = feelOf(model, trail);
  /** Shows how it swings now. */
  const tryIt = () => {
    const now = currentModel(studioStore.getState());
    if (now) swayThrough(pushersOf(now, trail));
  };
  return (
    <section className="feel">
      <header className="feel__head">
        <h3>{trail.label}</h3>
        <button onClick={tryIt} aria-label={`Swing ${trail.label.toLowerCase()}`}>
          Swing it
        </button>
      </header>
      <FeelSlider
        label={`${trail.label} swing`}
        ends={['Still', 'Wild']}
        value={feel.swing}
        onDrag={(swing) =>
          studioStore.getState().updateGesture((m) => setFeel(m, trail, { swing }))
        }
        onDone={tryIt}
      />
      <FeelSlider
        label={`${trail.label} softness`}
        ends={['Springy', 'Drifting']}
        value={feel.softness}
        onDrag={(softness) =>
          studioStore.getState().updateGesture((m) => setFeel(m, trail, { softness }))
        }
        onDone={tryIt}
      />
    </section>
  );
}

/**
 * The follow-through panel.
 *
 * @returns The panel.
 */
export function FollowThroughPanel() {
  const model = useStudio(currentModel);
  const revision = useStudio((s) => s.doc?.revision ?? 0);
  if (!model) return <p className="hint">Open a character to set how its hair moves.</p>;
  const trails = trailsOf(model);
  return (
    <>
      <p className="pane__lead">How things trail behind when the character moves.</p>
      {trails.length === 0 && (
        <p className="hint">
          Nothing trails behind yet. Auto-rig sets this up for hair, a tail and arms.
        </p>
      )}
      {trails.map((trail) => (
        <TrailControls key={`${revision}:${trail.label}`} model={model} trail={trail} />
      ))}
    </>
  );
}

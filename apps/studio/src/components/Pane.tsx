/**
 * The glass panels beside the character.
 *
 * @module
 */
import type { ReactNode } from 'react';

/** Props for {@link Pane}. */
export interface PaneProps {
  /** Which side of the character it is on. */
  side: 'left' | 'right';
  /** Name for assistive technology. */
  label: string;
  /** Face the viewer squarely instead of angling in, for dense editors. */
  flat: boolean;
  /** Content. */
  children: ReactNode;
}

/**
 * A glass panel beside the character.
 *
 * @param props - Side, label and content.
 * @returns The panel.
 */
export function Pane({ side, label, flat, children }: PaneProps) {
  return (
    <section
      className={`pane pane--${side}${flat ? ' pane--flat' : ''}`}
      aria-label={label}
      data-testid={`pane-${side}`}
    >
      <div className="pane__glass" aria-hidden="true" />
      <div className="pane__content">{children}</div>
    </section>
  );
}

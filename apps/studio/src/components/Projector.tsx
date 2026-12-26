/**
 * The light around the character: a ring behind it with one segment per
 * part, and the projector on the floor.
 *
 * @module
 */
import { isFinished, partsOf } from '../editing/parts.js';
import { useRehearsal } from '../rehearsal.js';
import { currentModel, useStudio } from '../store.js';

/** A full turn, in radians. */
const TURN = Math.PI * 2;
/** Marks in each part's segment of the ring. */
const MARKS = 10;
/** Gap between segments, in radians. */
const GAP = 0.03;

/**
 * A point on a circle about the origin, as SVG path text.
 *
 * @param radius - The circle's radius.
 * @param angle - Clockwise from the top, in radians.
 * @returns Such as "0 -100".
 */
function point(radius: number, angle: number): string {
  return `${(radius * Math.sin(angle)).toFixed(1)} ${(-radius * Math.cos(angle)).toFixed(1)}`;
}

/**
 * Path data for part of a circle.
 *
 * @param radius - The circle's radius.
 * @param from - Start angle.
 * @param to - End angle, clockwise of the start.
 * @returns SVG path data.
 */
export function arcPath(radius: number, from: number, to: number): string {
  const large = to - from > Math.PI ? 1 : 0;
  return `M${point(radius, from)}A${radius} ${radius} 0 ${large} 1 ${point(radius, to)}`;
}

/**
 * Path data for evenly spaced marks around part of a circle.
 *
 * @param inner - Radius where the marks start.
 * @param outer - Radius where they end.
 * @param count - How many.
 * @param from - Start angle.
 * @param to - End angle.
 * @returns SVG path data.
 */
export function marksPath(
  inner: number,
  outer: number,
  count: number,
  from = 0,
  to = TURN,
): string {
  return Array.from({ length: count }, (_, i) => {
    const angle = from + ((to - from) * (i + 0.5)) / count;
    return `M${point(inner, angle)}L${point(outer, angle)}`;
  }).join('');
}

/** The fine scale around the ring. */
const SCALE = marksPath(462, 478, 240);
/** The heavier arcs outside and inside the ring. */
const ARCS = [
  arcPath(490, 5.8, 6.8),
  arcPath(490, 2.2, 2.9),
  arcPath(490, 3.6, 4),
  arcPath(366, 0.9, 1.7),
  arcPath(366, 4.1, 5.6),
].join('');

/**
 * The ring and floor. Decoration only: the parts list says the same in words.
 *
 * @returns The drawings.
 */
export function Projector() {
  const model = useStudio(currentModel);
  const selection = useStudio((s) => s.selection);
  const parts = partsOf(model);
  const share = TURN / Math.max(1, parts.length);
  return (
    <div className="projector" aria-hidden="true">
      <svg className="projector__ring" viewBox="-500 -500 1000 1000">
        <circle r="478" />
        <circle r="394" />
        <circle r="340" strokeDasharray="2 9" />
        <path className="projector__scale" d={SCALE} />
        <path className="projector__arcs" d={ARCS} />
        {parts.map((part, i) => (
          <path
            key={part.id}
            className={`projector__part${part.ids.length ? '' : ' is-missing'}${
              model && isFinished(model, part) ? ' is-finished' : ''
            }${part.ids.some((id) => selection.includes(id)) ? ' is-selected' : ''}`}
            d={marksPath(412, 446, MARKS, i * share + GAP, (i + 1) * share - GAP)}
          />
        ))}
        <MoveProgress />
      </svg>
      <svg className="projector__floor" viewBox="-500 -80 1000 160">
        <ellipse rx="470" ry="74" />
        <ellipse rx="330" ry="52" strokeDasharray="3 9" />
        <ellipse className="projector__source" rx="190" ry="30" />
      </svg>
    </div>
  );
}

/** Marks all the way round, for showing progress. */
const PROGRESS_MARKS = 120;

/**
 * How far through a move the character is: marks that fill the ring.
 *
 * @returns The marks, or nothing between moves.
 */
function MoveProgress() {
  const done = useRehearsal((s) => (s.move === null ? 0 : Math.ceil(s.progress * PROGRESS_MARKS)));
  if (done === 0) return null;
  return (
    <path
      className="projector__progress"
      d={marksPath(412, 446, done, 0, (done / PROGRESS_MARKS) * TURN)}
    />
  );
}

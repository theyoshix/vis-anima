/**
 * The Motions tab and the motion timeline: a list of motions with their
 * settings, and a curve editor for the selected motion.
 *
 * @module
 */
import type { CurvePoint, Model, Motion, MotionCurve } from '@vis-anima/core';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { nameOf, sliderLabel } from '../editing/labels.js';
import { create } from 'zustand';
import { uniqueName, updateMotion } from '../editing/behaviour-edit.js';
import {
  createCurve,
  createMotion,
  curvePoints,
  deleteCurvePoint,
  insertCurvePoint,
  motionValuesAt,
  playheadAt,
  moveBezierHandle,
  moveCurvePoint,
  replaceCurve,
  sampleCurve,
  setMotionDuration,
  setSegmentType,
  timeTicks,
  type SegmentType,
} from '../editing/motion-edit.js';
import type { PointerPosition } from './pointer.js';
import { currentModel, studioStore, useStudio } from '../store.js';
import {
  Fold,
  formatNumber,
  NumberField,
  PickList,
  Section,
  SelectField,
  TextField,
} from './fields.js';

/** What is selected in the motion editor. */
interface MotionUiState {
  /** Selected motion index. */
  motion: number;
  /** Selected curve index. */
  curve: number;
  /** Selected point index on the selected curve, or -1. */
  point: number;
  /** Playhead time in seconds. */
  time: number;
  /** Whether the motion is playing in the viewport. */
  playing: boolean;
  /**
   * Changes the selection.
   *
   * @param patch - Fields to change.
   */
  set(patch: Partial<Omit<MotionUiState, 'set'>>): void;
}

/** Selection state shared by the Motions tab and the timeline. */
export const useMotionUi = create<MotionUiState>()((set) => ({
  motion: 0,
  curve: 0,
  point: -1,
  time: 0,
  playing: false,
  /**
   * See {@link MotionUiState.set}.
   *
   * @param patch - Fields to change.
   */
  set: (patch) => {
    set(patch);
  },
}));

/** Segment type choices. */
const SEGMENT_TYPES: readonly (readonly [SegmentType, string])[] = [
  ['bezier', 'Smoothly'],
  ['linear', 'In a straight line'],
  ['stepped', 'Hold, then jump'],
  ['inverseStepped', 'Jump, then hold'],
];

/**
 * Applies a motion change as one undo step.
 *
 * @param label - Undo label.
 * @param index - Motion index.
 * @param update - Returns the new motion.
 */
function editMotion(label: string, index: number, update: (motion: Motion) => Motion): void {
  studioStore.getState().edit(label, (m) => {
    const motion = m.motions?.[index];
    return motion ? updateMotion(m, index, update(motion)) : m;
  });
}

/** Deletes the selected point of the selected curve; a curve keeps at least two. */
export function deleteSelectedPoint(): void {
  const s = studioStore.getState();
  const ui = useMotionUi.getState();
  const motions = currentModel(s)?.motions ?? [];
  const index = Math.min(ui.motion, motions.length - 1);
  const curve = motions[index]?.curves[ui.curve];
  if (!curve || ui.point < 0 || curve.segments.length < 2) return;
  s.edit('Delete point', (m) =>
    replaceCurve(m, index, ui.curve, deleteCurvePoint(curve, ui.point)),
  );
  ui.set({ point: -1 });
}

/**
 * What a curve moves, in plain words.
 *
 * @param model - The model.
 * @param curve - The curve.
 * @returns Its name.
 */
function curveName(model: Model, curve: MotionCurve): string {
  if (curve.target === 'parameter') return nameOf(model, curve.id);
  return `${model.parts.find((p) => p.id === curve.id)?.name ?? curve.id} visibility`;
}

/**
 * The Motions tab.
 *
 * @returns The panel.
 */
export function MotionEditor() {
  const model = useStudio(currentModel);
  const ui = useMotionUi();
  if (!model) return null;
  const s = studioStore.getState();
  const motions = model.motions ?? [];
  const index = Math.min(ui.motion, motions.length - 1);
  const motion = motions[index];
  const curve = motion?.curves[ui.curve];
  const segmentIndex = ui.point - 1;
  const segment = curve?.segments[segmentIndex];

  return (
    <div className="inspector">
      <Section
        title="Motions"
        actions={
          <button
            onClick={() => {
              const name = uniqueName(
                motions.map((x) => x.name),
                'motion',
              );
              if (
                s.edit('Add motion', (m) => ({ ...m, motions: [...motions, createMotion(name)] }))
              )
                ui.set({ motion: motions.length, curve: 0, point: -1, time: 0 });
            }}
          >
            + Add
          </button>
        }
      >
        {motions.length === 0 && <p className="hint">No motions yet.</p>}
        <PickList
          label="Motions"
          items={motions.map((x, i) => ({
            key: i,
            name: x.name,
            note: `${formatNumber(x.duration)} s`,
          }))}
          selected={index}
          onSelect={(i) => ui.set({ motion: i, curve: 0, point: -1, time: 0, playing: false })}
        />
      </Section>
      {motion && (
        <>
          <Section title="What moves">
            {motion.curves.length === 0 && (
              <p className="hint">Nothing yet. Add what this motion should move.</p>
            )}
            <ul className="curves">
              {motion.curves.map((c, i) => (
                <li key={`${c.target}:${c.id}`}>
                  <button
                    className="row curve"
                    aria-pressed={i === ui.curve}
                    onClick={() => ui.set({ curve: i, point: -1 })}
                  >
                    <span className="row__name">{curveName(model, c)}</span>
                    <span className="curve__strip" aria-hidden="true">
                      {curvePoints(c).map((p, k) => (
                        <i key={k} style={{ left: `${(p.time / motion.duration) * 100}%` }} />
                      ))}
                    </span>
                  </button>
                  <button
                    className="cross"
                    title={`Stop moving ${curveName(model, c)}`}
                    aria-label={`Stop moving ${curveName(model, c)}`}
                    onClick={() => {
                      if (s.edit('Remove curve', (m) => replaceCurve(m, index, i, null)))
                        ui.set({
                          curve: Math.max(0, ui.curve - (i <= ui.curve ? 1 : 0)),
                          point: -1,
                        });
                    }}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <AddCurve model={model} motion={motion} index={index} />
          </Section>
          {curve && ui.point >= 0 && (
            <Section
              title={`Point ${ui.point + 1}`}
              actions={
                <button disabled={curve.segments.length < 2} onClick={deleteSelectedPoint}>
                  Delete point
                </button>
              }
            >
              <PointFields
                curve={curve}
                motionIndex={index}
                curveIndex={ui.curve}
                point={ui.point}
              />
              {segment && (
                <SelectField
                  label="How it gets here"
                  value={segment.type}
                  options={SEGMENT_TYPES}
                  onChange={(type) =>
                    s.edit('Change segment', (m) =>
                      replaceCurve(m, index, ui.curve, setSegmentType(curve, segmentIndex, type)),
                    )
                  }
                />
              )}
            </Section>
          )}
          <Fold title="Motion settings" note={`${motion.group}${motion.loop ? ', loops' : ''}`}>
            <div className="grid-fields">
              <TextField
                label="Name"
                value={motion.name}
                onCommit={(name) => editMotion('Rename motion', index, (x) => ({ ...x, name }))}
              />
              <TextField
                label="Group"
                value={motion.group}
                onCommit={(group) => editMotion('Change group', index, (x) => ({ ...x, group }))}
              />
              <NumberField
                label="Length (s)"
                value={motion.duration}
                min={0.01}
                onCommit={(d) => editMotion('Change length', index, (x) => setMotionDuration(x, d))}
              />
              <NumberField
                label="Fade in (s)"
                value={motion.fadeIn}
                min={0}
                onCommit={(fadeIn) => editMotion('Change fade', index, (x) => ({ ...x, fadeIn }))}
              />
              <NumberField
                label="Fade out (s)"
                value={motion.fadeOut}
                min={0}
                onCommit={(fadeOut) => editMotion('Change fade', index, (x) => ({ ...x, fadeOut }))}
              />
            </div>
            <label className="field field--inline">
              <input
                type="checkbox"
                checked={motion.loop}
                onChange={(e) =>
                  editMotion('Change loop', index, (x) => ({ ...x, loop: e.target.checked }))
                }
              />
              <span>Play over and over</span>
            </label>
            <div className="buttons">
              <button
                className="danger"
                onClick={() => {
                  if (s.edit('Delete motion', (m) => updateMotion(m, index, null)))
                    ui.set({ curve: 0, point: -1, time: 0, playing: false });
                }}
              >
                Delete motion
              </button>
            </div>
          </Fold>
        </>
      )}
    </div>
  );
}

/** Props for {@link PointFields}. */
interface PointFieldsProps {
  /** The curve. */
  curve: MotionCurve;
  /** Motion index. */
  motionIndex: number;
  /** Curve index. */
  curveIndex: number;
  /** Point index. */
  point: number;
}

/**
 * Time and value inputs for one curve point.
 *
 * @param props - The point.
 * @returns The fields.
 */
function PointFields({ curve, motionIndex, curveIndex, point }: PointFieldsProps) {
  const p = curvePoints(curve)[point];
  if (!p) return null;
  const s = studioStore.getState();
  /**
   * Moves the point.
   *
   * @param next - New time and value.
   */
  const move = (next: CurvePoint) => {
    s.edit('Move point', (m) =>
      replaceCurve(m, motionIndex, curveIndex, moveCurvePoint(curve, point, next.time, next.value)),
    );
  };
  return (
    <div className="grid-fields">
      <NumberField
        label="Time (s)"
        value={p.time}
        min={0}
        onCommit={(time) => move({ ...p, time })}
      />
      <NumberField label="Value" value={p.value} onCommit={(value) => move({ ...p, value })} />
    </div>
  );
}

/** Props for {@link AddCurve}. */
interface AddCurveProps {
  /** The model. */
  model: Model;
  /** The motion. */
  motion: Motion;
  /** Motion index. */
  index: number;
}

/**
 * Adds a parameter curve to a motion.
 *
 * @param props - Model and motion.
 * @returns The control.
 */
function AddCurve({ model, motion, index }: AddCurveProps) {
  const free = model.parameters.filter(
    (p) => !motion.curves.some((c) => c.target === 'parameter' && c.id === p.id),
  );
  if (!free.length) return null;
  return (
    <SelectField
      label="Also move"
      value=""
      options={[
        ['', 'Choose a slider…'],
        ...free.map((p): [string, string] => [p.id, sliderLabel(p).name]),
      ]}
      onChange={(id) => {
        const def = model.parameters.find((p) => p.id === id);
        if (!def) return;
        if (
          studioStore.getState().edit('Add curve', (m) =>
            updateMotion(m, index, {
              ...motion,
              curves: [
                ...motion.curves,
                createCurve('parameter', id, def.default, motion.duration),
              ],
            }),
          )
        )
          useMotionUi.getState().set({ curve: motion.curves.length, point: -1 });
      }}
    />
  );
}

/** Layout constants of the timeline, in pixels. */
const PAD = { left: 40, right: 12, top: 8, bottom: 22 };

/** What a timeline drag is doing. */
type TimelineDrag =
  | {
      /** Discriminator. */
      kind: 'point';
      /** Point index. */
      index: number;
    }
  | {
      /** Discriminator. */
      kind: 'handle';
      /** Segment index. */
      segment: number;
      /** Which handle. */
      handle: 1 | 2;
    }
  | {
      /** Discriminator. */
      kind: 'scrub';
    };

/**
 * The timeline: curves of the selected motion over time.
 *
 * @returns The timeline, or a hint when no motion is selected.
 */
export function Timeline() {
  const model = useStudio(currentModel);
  const ui = useMotionUi();
  const box = useRef<HTMLDivElement>(null);
  const hasMotion = !!model?.motions?.length;
  const [{ width, height }, setSize] = useState({ width: 600, height: 160 });
  const drag = useRef<TimelineDrag | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      setSize({ width: el.clientWidth, height: el.clientHeight }),
    );
    observer.observe(el);
    return () => observer.disconnect();
    // The plot is only there once there is a motion.
  }, [hasMotion]);

  const motions = model?.motions ?? [];
  const motionIndex = Math.min(ui.motion, motions.length - 1);
  const motion = motions[motionIndex];
  const curve = motion?.curves[ui.curve];
  const def = curve && model ? model.parameters.find((p) => p.id === curve.id) : undefined;
  const range =
    curve?.target === 'parameter' && def ? { min: def.min, max: def.max } : { min: 0, max: 1 };
  const duration = motion?.duration ?? 1;
  const plotW = Math.max(10, width - PAD.left - PAD.right);
  const plotH = Math.max(10, height - PAD.top - PAD.bottom);

  /**
   * Time to x.
   *
   * @param t - Seconds.
   * @returns Pixels.
   */
  const x = (t: number) => PAD.left + (t / duration) * plotW;
  /**
   * Value to y.
   *
   * @param v - Value.
   * @returns Pixels.
   */
  const y = (v: number) => PAD.top + (1 - (v - range.min) / (range.max - range.min || 1)) * plotH;

  /**
   * Reads a pointer position as time and value.
   *
   * @param event - Pointer event.
   * @returns Time and value.
   */
  const at = (event: PointerPosition): CurvePoint => {
    const rect = box.current?.getBoundingClientRect();
    const px = event.clientX - (rect?.left ?? 0);
    const py = event.clientY - (rect?.top ?? 0);
    const time = Math.max(0, ((px - PAD.left) / plotW) * duration);
    const value = range.min + (1 - (py - PAD.top) / plotH) * (range.max - range.min);
    return { time, value: Math.min(range.max, Math.max(range.min, value)) };
  };

  /**
   * Moves the playhead and shows the motion's pose.
   *
   * @param time - Seconds.
   */
  const scrub = (time: number) => {
    const t = Math.min(duration, Math.max(0, time));
    ui.set({ time: t });
    if (motion) studioStore.getState().setValues(motionValuesAt(motion, t));
  };

  // Real-time playback: advance the playhead every frame from where it was.
  useEffect(() => {
    if (!ui.playing || !motion) return;
    const from = useMotionUi.getState().time >= motion.duration ? 0 : useMotionUi.getState().time;
    const start = performance.now();
    let frame = 0;
    /**
     * Shows one frame of the motion.
     *
     * @param now - Frame time in milliseconds.
     */
    const step = (now: number) => {
      const head = playheadAt(from, (now - start) / 1000, motion.duration, motion.loop);
      useMotionUi.getState().set({ time: head.time });
      studioStore.getState().setValues(motionValuesAt(motion, head.time));
      if (head.done) useMotionUi.getState().set({ playing: false });
      else frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [ui.playing, motion]);

  if (!model || !motion)
    return (
      <div className="timeline timeline--empty">
        <p>Add a motion to draw how it moves over time.</p>
      </div>
    );
  const s = studioStore.getState();

  /**
   * Starts a drag on the background (scrub) or on a point or handle.
   *
   * @param event - Pointer event.
   * @param target - What was pressed.
   */
  const down = (event: PointerEvent, target: TimelineDrag) => {
    event.stopPropagation();
    box.current?.setPointerCapture(event.pointerId);
    drag.current = target;
    if (target.kind === 'point') {
      ui.set({ point: target.index });
      s.beginGesture('Move point');
    } else if (target.kind === 'handle') {
      s.beginGesture('Move handle');
    } else {
      scrub(at(event).time);
    }
  };

  /**
   * Continues a drag.
   *
   * @param event - Pointer event.
   */
  const move = (event: PointerEvent) => {
    const d = drag.current;
    if (!d || !curve) return;
    const p = at(event);
    if (d.kind === 'scrub') scrub(p.time);
    else if (d.kind === 'point')
      s.updateGesture((m) =>
        replaceCurve(m, motionIndex, ui.curve, moveCurvePoint(curve, d.index, p.time, p.value)),
      );
    else
      s.updateGesture((m) =>
        replaceCurve(
          m,
          motionIndex,
          ui.curve,
          moveBezierHandle(curve, d.segment, d.handle, p.time, p.value),
        ),
      );
  };

  /** Finishes a drag. */
  const up = () => {
    if (drag.current && drag.current.kind !== 'scrub') s.endGesture();
    drag.current = null;
  };

  const points = curve ? curvePoints(curve) : [];
  const rest = curve?.target === 'parameter' ? def?.default : undefined;

  /**
   * Selects a point and shows the pose there.
   *
   * @param index - Point index.
   */
  const goTo = (index: number) => {
    const p = points[index];
    if (!p) return;
    ui.set({ point: index, playing: false });
    scrub(p.time);
  };

  /**
   * Adds a point to the selected curve.
   *
   * @param p - Where.
   */
  const add = (p: CurvePoint) => {
    if (!curve) return;
    const out = insertCurvePoint(curve, p.time, p.value);
    if (s.edit('Add point', (m) => replaceCurve(m, motionIndex, ui.curve, out.curve)))
      ui.set({ point: out.index });
  };

  // The points on either side of the selected one, or of the playhead.
  const before =
    ui.point >= 0 ? ui.point - 1 : points.findLastIndex((p) => p.time < ui.time - 1e-3);
  const after = ui.point >= 0 ? ui.point + 1 : points.findIndex((p) => p.time > ui.time + 1e-3);

  return (
    <div className="timeline">
      <div className="timeline__bar">
        <button
          className="timeline__play"
          onClick={() => ui.set({ playing: !ui.playing })}
          title={motion.loop ? 'Play the motion over and over' : 'Play the motion'}
        >
          {ui.playing ? 'Stop' : 'Play'}
        </button>
        <output className="timeline__time">
          {ui.time.toFixed(2)} of {formatNumber(duration)} s
        </output>
        <span className="timeline__name">{curve && curveName(model, curve)}</span>
        {curve && (
          <>
            <button
              disabled={!points[before]}
              onClick={() => goTo(before)}
              title="Previous point"
              aria-label="Previous point"
            >
              ‹
            </button>
            <button
              disabled={!points[after]}
              onClick={() => goTo(after)}
              title="Next point"
              aria-label="Next point"
            >
              ›
            </button>
            <button
              title="Add a point where the orange line is; double-click the timeline to add one anywhere"
              onClick={() => {
                const value = studioStore.getState().values[curve.id];
                const drawn = motionValuesAt(motion, ui.time)[curve.id];
                add({ time: ui.time, value: value ?? drawn ?? rest ?? range.max });
              }}
            >
              + Point
            </button>
          </>
        )}
      </div>
      <div
        className="timeline__area"
        ref={box}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onDoubleClick={(e) => {
          // Pointer capture sends the double-click here rather than to the svg.
          add(at(e));
        }}
      >
        <svg width={width} height={height} onPointerDown={(e) => down(e, { kind: 'scrub' })}>
          <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} className="timeline__plot" />
          {timeTicks(duration, plotW).map((t) => (
            <g key={t}>
              <line
                x1={x(t)}
                x2={x(t)}
                y1={PAD.top}
                y2={PAD.top + plotH}
                className="timeline__grid"
              />
              <text x={x(t)} y={height - 6} className="timeline__label" textAnchor="middle">
                {formatNumber(t)}
              </text>
            </g>
          ))}
          {rest !== undefined && rest > range.min && rest < range.max && (
            <line
              x1={PAD.left}
              x2={PAD.left + plotW}
              y1={y(rest)}
              y2={y(rest)}
              className="timeline__rest"
            />
          )}
          <text x={PAD.left - 6} y={y(range.max) + 4} className="timeline__label" textAnchor="end">
            {formatNumber(range.max)}
          </text>
          <text x={PAD.left - 6} y={y(range.min)} className="timeline__label" textAnchor="end">
            {formatNumber(range.min)}
          </text>
          {motion.curves.map((c, i) =>
            i === ui.curve ? null : (
              <polyline
                key={i}
                className="timeline__curve timeline__curve--other"
                points={sampleCurve(c, duration)
                  .map((p) => `${x(p.time)},${y(p.value)}`)
                  .join(' ')}
              />
            ),
          )}
          {curve && (
            <>
              <polyline
                className="timeline__curve"
                points={sampleCurve(curve, duration)
                  .map((p) => `${x(p.time)},${y(p.value)}`)
                  .join(' ')}
              />
              {curve.segments.map((seg, i) => {
                if (seg.type !== 'bezier') return null;
                const start = points[i] as CurvePoint;
                return (
                  <g key={`h${i}`} className="timeline__handles">
                    <line
                      x1={x(start.time)}
                      y1={y(start.value)}
                      x2={x(seg.control1.time)}
                      y2={y(seg.control1.value)}
                    />
                    <line
                      x1={x(seg.end.time)}
                      y1={y(seg.end.value)}
                      x2={x(seg.control2.time)}
                      y2={y(seg.control2.value)}
                    />
                    <rect
                      x={x(seg.control1.time) - 4}
                      y={y(seg.control1.value) - 4}
                      width={8}
                      height={8}
                      onPointerDown={(e) => down(e, { kind: 'handle', segment: i, handle: 1 })}
                    />
                    <rect
                      x={x(seg.control2.time) - 4}
                      y={y(seg.control2.value) - 4}
                      width={8}
                      height={8}
                      onPointerDown={(e) => down(e, { kind: 'handle', segment: i, handle: 2 })}
                    />
                  </g>
                );
              })}
              {points.map((p, i) => (
                <circle
                  key={i}
                  cx={x(p.time)}
                  cy={y(p.value)}
                  r={5}
                  className={`timeline__point${i === ui.point ? ' is-selected' : ''}`}
                  onPointerDown={(e) => down(e, { kind: 'point', index: i })}
                />
              ))}
            </>
          )}
          <line
            x1={x(ui.time)}
            x2={x(ui.time)}
            y1={PAD.top}
            y2={PAD.top + plotH}
            className="timeline__playhead"
          />
          <path d={`M${x(ui.time) - 5} ${PAD.top - 8}h10l-5 8Z`} className="timeline__grip" />
        </svg>
      </div>
    </div>
  );
}

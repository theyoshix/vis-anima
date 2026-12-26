/**
 * The Perform panel: the document in the real `<vis-anima>` player, full size
 * on the stage, driven by bridge commands the same way an LLM will drive it. Lists the model's own
 * expressions, motions, the built-in gestures, conversational states and part
 * switching options, and can follow the mouse (to try physics) and speak text
 * with inline cues (to try lip-sync and cue timing).
 *
 * @module
 */
import {
  AVATAR_STATES,
  GESTURES,
  gesturesFor,
  type AvatarState,
  type BridgeCommand,
} from '@vis-anima/bridge';
import type { Model } from '@vis-anima/core';
import { decodeImage, type CommandEventDetail, type VisAnimaElement } from '@vis-anima/player';
import {
  useEffect,
  useRef,
  useState,
  type DetailedHTMLProps,
  type FormEvent,
  type HTMLAttributes,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import type { Framing } from '@vis-anima/core';
import { PNG_FILTERS, saveBytes } from '../platform.js';
import { currentModel, studioStore, useStudio } from '../store.js';

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    /** Lets JSX use the `<vis-anima>` tag. */
    interface IntrinsicElements {
      /** The Vis Anima avatar element. */
      'vis-anima': DetailedHTMLProps<HTMLAttributes<VisAnimaElement>, VisAnimaElement> & {
        /** Ref to the element instance. */
        ref?: Ref<VisAnimaElement>;
      };
    }
  }
}

/** Moods an app commonly tracks for a companion, for trying `avatar.mood`. */
export const SAMPLE_MOODS = [
  'idle',
  'listening',
  'thinking',
  'talking',
  'happy',
  'concerned',
  'curious',
  'focused',
  'sad',
  'surprised',
  'sorry',
  'grateful',
] as const;

/** How long to wait after an edit before reloading the preview, in milliseconds. */
export const RELOAD_DELAY_MS = 400;

/** A part switching option, for the buttons. */
export interface PartOption {
  /** Part id. */
  id: string;
  /** Button text. */
  label: string;
}

/**
 * Lists the part switching options of a model, one list per group.
 *
 * @param model - The model.
 * @returns Options by group, labelled with part names.
 */
export function partOptions(model: Model): PartOption[][] {
  const names = new Map(model.parts.map((p) => [p.id, p.name || p.id]));
  return (model.partSwitching?.groups ?? []).map((g) =>
    g.entries.map((e) => ({ id: e.part, label: names.get(e.part) ?? e.part })),
  );
}

/**
 * Turns a pointer position over an element into a `look_at` target.
 *
 * @param rect - The element's box.
 * @param clientX - Pointer x.
 * @param clientY - Pointer y.
 * @returns The command.
 */
export function lookAtPointer(
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
  clientX: number,
  clientY: number,
): BridgeCommand {
  /**
   * Keeps a value within -1..1.
   *
   * @param v - Any number.
   * @returns The clamped value.
   */
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  return {
    type: 'look_at',
    x: clamp(((clientX - rect.left) / rect.width) * 2 - 1),
    y: clamp(1 - ((clientY - rect.top) / rect.height) * 2),
  };
}

/** Props for {@link PreviewPanel}. */
export interface PreviewPanelProps {
  /** Where the avatar is shown, or null until the page is ready. */
  stage: HTMLElement | null;
}

/**
 * The Perform panel.
 *
 * @param props - Where to show the avatar.
 * @returns The panel, with the avatar on the stage.
 */
export function PreviewPanel({ stage }: PreviewPanelProps) {
  const avatar = useRef<VisAnimaElement>(null);
  const model = useStudio(currentModel);
  const revision = useStudio((s) => s.doc?.revision ?? 0);
  const [log, setLog] = useState<string[]>([]);
  const [idle, setIdle] = useState(true);
  const [follow, setFollow] = useState(false);
  const [loop, setLoop] = useState(false);
  const [speech, setSpeech] = useState(
    'Hello! [nod] Nice to meet you. [tilt] What brings you here?',
  );
  const [intensity, setIntensity] = useState(1);
  const [state, setState] = useState<AvatarState>('idle');
  const [expression, setExpression] = useState('neutral');
  const [framing, setFraming] = useState<Framing>('portrait');
  const [mood, setMood] = useState('');
  const view = useStudio((s) => s.view);

  // Load the document into the player, and again shortly after each edit.
  useEffect(() => {
    const state = studioStore.getState();
    const el = avatar.current;
    if (!model || !state.doc || !el) return;
    const textures = state.doc.textures;
    const delay = el.model ? RELOAD_DELAY_MS : 0;
    let cancelled = false;
    const timer = setTimeout(() => {
      Promise.all(textures.map(decodeImage))
        .then((images) => (cancelled ? undefined : el.setModel(model, images)))
        .catch((e: unknown) => setLog((prev) => [`Could not load: ${String(e)}`, ...prev]));
    }, delay);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [model, revision, stage]);

  // The avatar stands where the model does in the other modes, and follows pan and zoom.
  useEffect(() => {
    if (avatar.current) avatar.current.view = view;
  }, [view, stage]);

  useEffect(() => {
    const el = avatar.current;
    if (!el) return;
    /**
     * Records each accepted command in the log.
     *
     * @param event - The player's `command` event.
     */
    const onCommand = (event: Event) => {
      const { command, handled } = (event as CustomEvent<CommandEventDetail>).detail;
      if (command.type === 'set_state') setState(command.state);
      if (command.type === 'look_at' && handled) return; // too frequent to log while following
      const line = `${JSON.stringify(command)}${handled ? '' : '  (the model has nothing for this)'}`;
      setLog((prev) => [line, ...prev].slice(0, 50));
    };
    el.addEventListener('command', onCommand);
    return () => el.removeEventListener('command', onCommand);
  }, [stage]);

  /**
   * Sends a command to the preview.
   *
   * @param command - The command.
   */
  const send = (command: BridgeCommand) => {
    avatar.current?.send(command);
  };

  // Turn the head towards the pointer while following is on.
  useEffect(() => {
    if (!follow) return;
    let last = 0;
    /**
     * Looks at the pointer, a few times a second.
     *
     * @param event - Pointer move anywhere in the window.
     */
    const onMove = (event: PointerEvent) => {
      const el = avatar.current;
      if (!el || event.timeStamp - last < 50) return;
      last = event.timeStamp;
      el.send(lookAtPointer(el.getBoundingClientRect(), event.clientX, event.clientY));
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [follow]);

  /**
   * Speaks the text in the field, acting on any cues in it.
   *
   * @param event - Form submit.
   */
  const speak = (event: FormEvent) => {
    event.preventDefault();
    const el = avatar.current;
    if (!el) return;
    setState('talking');
    void el.speak(speech).then(() => setState(el.state));
  };

  /** Saves a still picture of the current expression, strength and state. */
  const saveSnapshot = async () => {
    const el = avatar.current;
    if (!el?.model) return;
    try {
      const blob = await el.snapshot({ expression, intensity, state, framing, width: 512 });
      const name = `${studioStore.getState().doc?.name ?? 'model'}-${expression}.png`;
      await saveBytes(new Uint8Array(await blob.arrayBuffer()), name, null, PNG_FILTERS);
    } catch (e) {
      setLog((prev) => [`Could not save the snapshot: ${String(e)}`, ...prev]);
    }
  };

  const expressions = model?.expressions ?? [];
  const motions = model?.motions ?? [];
  const groups = model ? partOptions(model) : [];

  return (
    <div className="inspector">
      {stage && createPortal(<vis-anima ref={avatar} className="stage__avatar" />, stage)}
      <h2 className="pane__title">Try it out</h2>
      <div className="buttons">
        <label className="field field--inline">
          <input
            type="checkbox"
            checked={idle}
            onChange={(e) => {
              setIdle(e.target.checked);
              if (avatar.current) avatar.current.idle = e.target.checked;
            }}
          />
          <span>Idle breathing and blinking</span>
        </label>
        <label
          className="field field--inline"
          title="The head turns towards the mouse; good for trying physics"
        >
          <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
          <span>Follow the mouse</span>
        </label>
      </div>

      <h2>Expressions</h2>
      <div className="buttons">
        {['neutral', ...expressions.map((e) => e.name)].map((name) => (
          <button
            key={name}
            aria-pressed={expression === name}
            onClick={() => {
              setExpression(name);
              send({ type: 'set_expression', name, intensity });
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <label className="field field--inline" title="How strongly the expression shows">
        <span>Strength</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={intensity}
          onChange={(e) => setIntensity(Number(e.target.value))}
        />
        <span>{intensity.toFixed(2)}</span>
      </label>

      <h2>State</h2>
      <div className="buttons">
        {AVATAR_STATES.map((s) => (
          <button
            key={s}
            aria-pressed={state === s}
            onClick={() => {
              setState(s);
              if (avatar.current) avatar.current.state = s;
            }}
          >
            {s}
          </button>
        ))}
      </div>

      <h2>Moods</h2>
      <div className="buttons">
        {SAMPLE_MOODS.map((m) => (
          <button
            key={m}
            aria-pressed={mood === m}
            onClick={() => {
              const el = avatar.current;
              if (!el) return;
              setMood(m);
              el.mood = '';
              el.mood = m;
              setState(el.state);
            }}
          >
            {m}
          </button>
        ))}
      </div>
      <p className="hint">
        What an app gets from <code>avatar.mood</code>: a state, or an expression with a fitting
        gesture. A mood the model has no expression for uses a similar one.
      </p>

      <h2>Gestures</h2>
      <div className="buttons">
        {GESTURES.filter((g) =>
          gesturesFor({ parameters: model?.parameters.map((p) => p.id) ?? [] }).includes(g.name),
        ).map((g) => (
          <button
            key={g.name}
            title={g.description}
            onClick={() => send({ type: 'play_motion', name: g.name })}
          >
            {g.name}
          </button>
        ))}
      </div>

      <h2>Motions</h2>
      <div className="buttons">
        {motions.length === 0 && <span className="hint">None yet; add them in Animate.</span>}
        {motions.map((m) => (
          <button
            key={`${m.group}:${m.name}`}
            onClick={() => send({ type: 'play_motion', name: m.name, loop })}
          >
            {m.name}
          </button>
        ))}
        {motions.length > 0 && (
          <label className="field field--inline">
            <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} />
            <span>Loop</span>
          </label>
        )}
      </div>

      {groups.length > 0 && (
        <>
          <h2>Part switching</h2>
          {groups.map((options, i) => (
            <div className="buttons" key={i}>
              {options.map((o) => (
                <button key={o.id} onClick={() => avatar.current?.showPart(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
          ))}
        </>
      )}

      <h2>Look and speak</h2>
      <div className="buttons">
        <button onClick={() => send({ type: 'look_at', x: -0.8, y: 0 })}>Look left</button>
        <button onClick={() => send({ type: 'look_at', x: 0, y: 0 })}>Ahead</button>
        <button onClick={() => send({ type: 'look_at', x: 0.8, y: 0.2 })}>Look right</button>
      </div>
      <form className="buttons" onSubmit={speak}>
        <input
          value={speech}
          onChange={(e) => setSpeech(e.target.value)}
          aria-label="Text to speak"
        />
        <button>Speak</button>
      </form>
      <p className="hint">
        Cues in brackets act as they are reached: an expression (<code>[happy]</code>,{' '}
        <code>[happy:0.4]</code>, <code>[a bit sad]</code>, <code>[smiles]</code>), a gesture or
        motion (<code>[nod]</code>, <code>[shrugs]</code>) or a look (<code>[look:left]</code>,{' '}
        <code>[looks away]</code>).
      </p>

      <h2>Snapshot</h2>
      <div className="buttons">
        <select
          value={framing}
          onChange={(e) => setFraming(e.target.value as Framing)}
          aria-label="Framing"
        >
          <option value="face">Face</option>
          <option value="portrait">Head and shoulders</option>
          <option value="full">Whole model</option>
        </select>
        <button onClick={() => void saveSnapshot()} disabled={!model}>
          Save snapshot…
        </button>
      </div>
      <p className="hint">
        A still of the current expression, strength and state, as apps get from{' '}
        <code>avatar.snapshot()</code> for chat portraits.
      </p>

      <h2>Command log</h2>
      <ol className="log">
        {log.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ol>
      <p className="hint">
        LLM tools for this model:{' '}
        {avatar.current
          ?.tools()
          .map((t) => t.name)
          .join(', ') ?? '…'}
      </p>
    </div>
  );
}

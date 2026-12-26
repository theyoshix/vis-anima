/**
 * The Perform view: the document in the real `<vis-anima>` player, full size
 * on the stage, as an app will show it. The character looks at the mouse and
 * says what is typed below it. A panel, closed at first, has its expressions
 * and moves, and what an app maker needs: states, moods, still pictures and
 * the commands sent.
 *
 * @module
 */
import {
  AVATAR_STATES,
  gesturesFor,
  type AvatarState,
  type BridgeCommand,
} from '@vis-anima/bridge';
import type { Framing, Model } from '@vis-anima/core';
import { decodeImage, type CommandEventDetail, type VisAnimaElement } from '@vis-anima/player';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type DetailedHTMLProps,
  type FormEvent,
  type HTMLAttributes,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import { withCue } from '../editing/cues.js';
import { PNG_FILTERS, saveBytes } from '../platform.js';
import { NEUTRAL_PICTURE, useMoves, usePosePictures } from '../pose-pictures.js';
import { currentModel, studioStore, useStudio } from '../store.js';
import { expressionChoices } from './MovesPanel.js';
import { Pane } from './Pane.js';
import { PictureGrid } from './PictureGrid.js';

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

/** Where the eyes are in the window, as a share of its height, for looking at the mouse. */
const EYE_HEIGHT = 0.25;
/** How long the last line stays up after it has been said, in milliseconds. */
const CAPTION_MS = 2500;

/** What each state is called. */
const STATE_LABELS: Readonly<Record<AvatarState, string>> = {
  idle: 'Relaxed',
  listening: 'Listening',
  thinking: 'Thinking',
  talking: 'Talking',
};

/** Props for {@link PerformView}. */
export interface PerformViewProps {
  /** Where the avatar is shown, or null until the page is ready. */
  stage: HTMLElement | null;
  /** Whether the panel is open. */
  open: boolean;
  /**
   * Opens or closes the panel.
   *
   * @param open - Whether it should be open.
   */
  onOpen: (open: boolean) => void;
}

/**
 * The Perform view.
 *
 * @param props - Where to show the avatar, and whether the panel is open.
 * @returns The line to say and the panel, with the avatar on the stage.
 */
export function PerformView({ stage, open, onOpen }: PerformViewProps) {
  const avatar = useRef<VisAnimaElement>(null);
  const model = useStudio(currentModel);
  const revision = useStudio((s) => s.doc?.revision ?? 0);
  const [log, setLog] = useState<string[]>([]);
  const [idle, setIdle] = useState(true);
  const [follow, setFollow] = useState(true);
  const [line, setLine] = useState('');
  const [caption, setCaption] = useState('');
  const [intensity, setIntensity] = useState(1);
  const [state, setState] = useState<AvatarState>('idle');
  const [expression, setExpression] = useState<string | null>(null);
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
        .catch((e: unknown) =>
          studioStore.getState().setStatus(`Could not show the character: ${String(e)}`, true),
        );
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
      const entry = `${JSON.stringify(command)}${handled ? '' : '  (the model has nothing for this)'}`;
      setLog((prev) => [entry, ...prev].slice(0, 50));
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

  // Look at the pointer, and ahead again when it leaves the window.
  useEffect(() => {
    if (!follow) return;
    let last = 0;
    /**
     * Looks at the pointer, a few times a second.
     *
     * @param event - Pointer move anywhere in the window.
     */
    const onMove = (event: PointerEvent) => {
      if (event.timeStamp - last < 50) return;
      last = event.timeStamp;
      avatar.current?.lookAt({ x: event.clientX, y: event.clientY }, { eyeHeight: EYE_HEIGHT });
    };
    /** Looks ahead. */
    const onLeave = () => {
      avatar.current?.lookAt(null);
    };
    window.addEventListener('pointermove', onMove);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      onLeave();
    };
  }, [follow]);

  // The last line fades once it has been said.
  useEffect(() => {
    if (!caption || state === 'talking') return;
    const timer = setTimeout(() => setCaption(''), CAPTION_MS);
    return () => clearTimeout(timer);
  }, [caption, state]);

  const moves = useMoves();
  const pictures = usePosePictures();

  /**
   * Says the line, acting on any cues in it, or with a gesture that fits.
   *
   * @param event - Form submit.
   */
  const say = (event: FormEvent) => {
    event.preventDefault();
    const el = avatar.current;
    if (!el?.model || !line.trim()) return;
    const can = gesturesFor({ parameters: el.model.parameters.map((p) => p.id) });
    const reply = el.reply();
    const start = reply.push(withCue(line, can));
    const { text, done } = reply.end();
    setState('talking');
    setCaption((start + text).trim());
    setLine('');
    void done.then(() => setState(el.state));
  };

  /**
   * Changes expression.
   *
   * @param name - The expression, or null for none.
   * @param strength - How strongly it shows, from 0 to 1.
   */
  const wear = (name: string | null, strength: number) => {
    setExpression(name);
    setMood('');
    send({ type: 'set_expression', name: name ?? 'neutral', intensity: strength });
  };

  const expressions = [...new Set(model?.expressions?.map((e) => e.name))];
  const groups = model ? partOptions(model) : [];

  return (
    <>
      {stage && createPortal(<vis-anima ref={avatar} className="stage__avatar" />, stage)}
      <div className="say">
        <p className="say__caption" aria-live="polite">
          {caption}
        </p>
        <form className="say__line" onSubmit={say}>
          <input
            value={line}
            onChange={(e) => setLine(e.target.value)}
            placeholder="Type something for them to say"
            aria-label="Something to say"
            disabled={!model}
          />
          <button className="button--primary" disabled={!model || !line.trim()}>
            Say it
          </button>
          <button
            type="button"
            aria-expanded={open}
            aria-pressed={open}
            disabled={!model}
            onClick={() => onOpen(!open)}
          >
            Moods and moves
          </button>
        </form>
      </div>
      {open && model && (
        <Pane side="right" label="Moods and moves" flat={false}>
          <h2 className="pane__title">Moods and moves</h2>
          {expressions.length > 0 && (
            <>
              <PictureGrid
                choices={expressionChoices(expressions, expression)}
                pictures={pictures}
                onChoose={(key) => wear(key.slice(NEUTRAL_PICTURE.length) || null, intensity)}
              />
              <label className="field field--inline">
                <span>Strength</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={intensity}
                  style={{ '--fill': `${intensity * 100}%` } as CSSProperties}
                  onChange={(e) => {
                    const strength = Number(e.target.value);
                    setIntensity(strength);
                    if (expression !== null) wear(expression, strength);
                  }}
                />
              </label>
            </>
          )}
          <h2>Moves</h2>
          <PictureGrid
            choices={moves.map((m) => ({
              key: `move:${m.name}`,
              label: m.label,
              hint: m.hint,
              on: false,
            }))}
            pictures={pictures}
            onChoose={(key) => send({ type: 'play_motion', name: key.slice('move:'.length) })}
          />
          {groups.length > 0 && <h2>Looks</h2>}
          {groups.map((options, i) => (
            <div className="buttons" key={i}>
              {options.map((o) => (
                <button key={o.id} onClick={() => avatar.current?.showPart(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
          ))}
          <h2>Doing</h2>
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
                {STATE_LABELS[s]}
              </button>
            ))}
          </div>
          <label className="field field--inline">
            <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
            <span>Look at the mouse</span>
          </label>
          <label className="field field--inline">
            <input
              type="checkbox"
              checked={idle}
              onChange={(e) => {
                setIdle(e.target.checked);
                if (avatar.current) avatar.current.idle = e.target.checked;
              }}
            />
            <span>Breathe, blink and look around</span>
          </label>
          <details className="maker">
            <summary>For app makers</summary>
            <h3>Moods an app might send</h3>
            <div className="buttons">
              {SAMPLE_MOODS.map((m) => (
                <button
                  key={m}
                  aria-pressed={mood === m}
                  onClick={() => {
                    const el = avatar.current;
                    if (!el) return;
                    setMood(m);
                    setExpression(null);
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
              What <code>avatar.mood</code> does: a state, or an expression with a fitting gesture.
              A mood without an expression of its own uses a similar one.
            </p>
            <h3>Cues in a line</h3>
            <p className="hint">
              Words in brackets are acted on as they are reached: an expression (
              <code>[happy]</code>, <code>[happy:0.4]</code>, <code>[a bit sad]</code>), a move (
              <code>[nod]</code>, <code>[shrugs]</code>) or a look (<code>[look:left]</code>,{' '}
              <code>[looks away]</code>). A line without any gets a gesture that fits, here only.
            </p>
            <Still
              onSave={async (framing) => {
                const el = avatar.current;
                if (!el?.model) return;
                try {
                  const worn = expression ?? 'neutral';
                  const blob = await el.snapshot({
                    expression: worn,
                    intensity,
                    state,
                    framing,
                    width: 512,
                  });
                  const name = `${studioStore.getState().doc?.name ?? 'model'}-${worn}.png`;
                  await saveBytes(
                    new Uint8Array(await blob.arrayBuffer()),
                    name,
                    null,
                    PNG_FILTERS,
                  );
                } catch (e) {
                  studioStore
                    .getState()
                    .setStatus(`Could not save the picture: ${String(e)}`, true);
                }
              }}
            />
            <h3>Commands sent</h3>
            {log.length === 0 && <p className="hint">None yet.</p>}
            <ol className="log">
              {log.map((entry, i) => (
                <li key={i}>{entry}</li>
              ))}
            </ol>
            <p className="hint">
              LLM tools for this model:{' '}
              {avatar.current
                ?.tools()
                .map((t) => t.name)
                .join(', ') ?? '…'}
            </p>
          </details>
        </Pane>
      )}
    </>
  );
}

/** Props for {@link Still}. */
interface StillProps {
  /**
   * Saves the picture.
   *
   * @param framing - How much of the character it shows.
   * @returns Resolves when saved or cancelled.
   */
  onSave: (framing: Framing) => Promise<void>;
}

/**
 * Saves a still picture of the character as it is.
 *
 * @param props - What to do.
 * @returns The controls.
 */
function Still({ onSave }: StillProps) {
  const [framing, setFraming] = useState<Framing>('portrait');
  return (
    <>
      <h3>Still picture</h3>
      <div className="buttons">
        <select
          value={framing}
          onChange={(e) => setFraming(e.target.value as Framing)}
          aria-label="How much of the character to show"
        >
          <option value="face">Face</option>
          <option value="portrait">Head and shoulders</option>
          <option value="full">Whole character</option>
        </select>
        <button onClick={() => void onSave(framing)}>Save picture…</button>
      </div>
    </>
  );
}

/**
 * The `<vis-anima>` custom element: drop it into any page to show an avatar.
 *
 * @module
 */
import {
  CueParser,
  cueInstructions,
  moodCommands,
  moodPlan,
  parseCommand,
  toolsForModel,
  type AvatarState,
  type BridgeCommand,
  type CueChunk,
  type ListedAbilities,
  type ToolDefinition,
} from '@vis-anima/bridge';
import {
  createPoseEvaluator,
  imageExtension,
  readAnima,
  type AnimaMeta,
  type Id,
  type Model,
  type PoseEvaluator,
} from '@vis-anima/core';
import {
  createRenderer,
  createRendererFor,
  type BackendChoice,
  type Renderer,
  type RendererBackend,
  type ViewOptions,
} from '@vis-anima/renderer';
import { Animator } from './animator.js';
import { AudioLipSync, type AudioLipSyncOptions, type LipSyncSource } from './lip-sync.js';
import { snapshot, type SnapshotOptions } from './snapshot.js';
import { centreOfBox, gazeTowards, type GazeOptions, type ScreenPoint } from './gaze.js';

/** Options for {@link VisAnimaElement.lookAt}. */
export interface LookOptions extends GazeOptions {
  /** Look back ahead after this many milliseconds; by default the gaze stays. */
  holdMs?: number;
}
import { SpeechQueue } from './speech.js';

/** How long to wait before trying again when no renderer could start, in milliseconds. */
const RENDERER_RETRY_MS = 1000;

/** Base class that still loads (without working) outside a browser, e.g. during server rendering. */
const ElementBase = (
  typeof HTMLElement === 'undefined' ? class {} : HTMLElement
) as typeof HTMLElement;

/** Detail of the `command` event fired for every command the element accepts. */
export interface CommandEventDetail {
  /** The command that was applied. */
  command: BridgeCommand;
  /** False when the current model has nothing to act on (for example, no expressions yet). */
  handled: boolean;
}

/** An unvalidated command, such as `{ type: call.name, ...call.input }` from an LLM tool call. */
export interface CommandInput extends Record<string, unknown> {
  /** Command type. */
  type: string;
}

/** A texture given as an image or a URL to load. */
export type TextureSource = TexImageSource | string;

/**
 * How a reply's mouth movement and cues are timed:
 * - `text`: the mouth moves to the text at a speaking pace, and each cue
 *   fires when its place in the text is reached. For apps without voice.
 * - `audio`: the mouth follows the attached audio, and cues fire as soon as
 *   they arrive. For apps that speak the cleaned text with text-to-speech.
 */
export type ReplyVoice = 'text' | 'audio';

/** Options for {@link VisAnimaElement.reply} and {@link VisAnimaElement.speak}. */
export interface ReplyOptions {
  /** Defaults to `audio` while audio is attached, otherwise `text`. */
  voice?: ReplyVoice;
  /** Set the state to `talking` while speaking, and back to `idle` after. Defaults to true. */
  autoState?: boolean;
}

/** A reply being streamed into the avatar, from {@link VisAnimaElement.reply}. */
export interface ReplyStream {
  /**
   * Adds the next chunk of the LLM's reply.
   *
   * @param chunk - Raw text, possibly containing cues such as `[happy]`.
   * @returns The text with cues removed, ready to show or send to text-to-speech.
   */
  push(chunk: string): string;
  /**
   * Marks the reply complete.
   *
   * @returns The last of the cleaned text, and a promise that resolves once it has all been spoken.
   */
  end(): ReplyEnd;
}

/** The end of a reply, from {@link ReplyStream.end}. */
export interface ReplyEnd {
  /** The last of the cleaned text. */
  text: string;
  /** Resolves once everything has been spoken. */
  done: Promise<void>;
}

/** A loaded model with everything needed to animate and draw it. */
interface Loaded {
  /** The model. */
  model: Model;
  /** Its texture images. */
  textures: TexImageSource[];
  /** Parameter state. */
  animator: Animator;
  /** Pose evaluator. */
  evaluator: PoseEvaluator;
}

/**
 * Displays a Vis Anima model and accepts bridge commands.
 *
 * Load a model with the `src` attribute (a `.anima` file URL),
 * {@link VisAnimaElement.loadAnima} or {@link VisAnimaElement.setModel}. Idle
 * movement (breathing, blinking, drift, eye movement) runs by default; turn it
 * off with the `idle` property. Drive it with commands ({@link VisAnimaElement.send}),
 * the conversational {@link VisAnimaElement.state}, and replies with inline
 * cues ({@link VisAnimaElement.reply}).
 *
 * Events:
 * - `command`: fired with a {@link CommandEventDetail} after a command is accepted.
 * - `load`: fired when a model from `src` is on screen.
 * - `modelchange`: fired whenever a new model is shown, however it was loaded.
 * - `rendererchange`: fired when the renderer has started; see {@link VisAnimaElement.backend}.
 * - `error`: fired when `src` could not be loaded; `detail` is the error.
 */
export class VisAnimaElement extends ElementBase {
  /** Attributes the element reacts to. */
  static readonly observedAttributes = ['src', 'renderer', 'mood', 'chatter'];

  /** Zoom, pan and axis direction used when drawing. */
  view: ViewOptions = {};
  /** Descriptive information from the last `.anima` file loaded. */
  meta: AnimaMeta = {};

  #canvas: HTMLCanvasElement | null = null;
  #renderer: Renderer | null = null;
  #rendererToken = 0;
  /** A pending retry of a renderer that failed to start. */
  #retry: ReturnType<typeof setTimeout> | undefined;
  #resizeObserver: ResizeObserver | null = null;
  #frame = 0;
  #loaded: Loaded | null = null;
  #idle = true;
  #audio: AudioLipSync | null = null;
  #speech = new SpeechQueue();
  #speaking = false;
  #talkingFor = 0;
  #waiters: (() => void)[] = [];
  #state: AvatarState = 'idle';
  #mood = '';
  #chatter = true;
  #lookBack: ReturnType<typeof setTimeout> | undefined;
  /** Portraits of the current model, as object URLs, by their options. */
  #portraits = new Map<string, Promise<string>>();
  /** The reply still streaming in text mode (its `#talkingFor`), or 0. */
  #replyOpen = 0;
  #lastFrame: number | null = null;
  #loadToken = 0;

  /**
   * The current model.
   *
   * @returns The model, or null before one is loaded.
   */
  get model(): Model | null {
    return this.#loaded?.model ?? null;
  }

  /**
   * Whether idle movement (breathing, blinking, drift, eye movement) is running.
   *
   * @returns The current setting.
   */
  get idle(): boolean {
    return this.#idle;
  }

  /** Turns idle movement on or off. Gestures and cues work either way. */
  set idle(value: boolean) {
    this.#idle = value;
    if (this.#loaded) this.#loaded.animator.idle = value;
  }

  /** Called by the browser when the element is added to a page. */
  connectedCallback(): void {
    const root = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
    root.innerHTML =
      '<style>:host{display:block;position:relative}canvas{width:100%;height:100%;display:block}</style>';
    void this.#startRenderer();

    this.#resizeObserver = new ResizeObserver(() => this.#resize());
    this.#resizeObserver.observe(this);
    this.#resize();
    this.#frame = requestAnimationFrame((t) => this.#tick(t));
  }

  /**
   * Called by the browser when an observed attribute changes.
   *
   * @param name - Attribute name.
   * @param old - Previous value.
   * @param value - New value.
   */
  attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    if (name === 'renderer') {
      if (old !== value && this.#canvas) void this.#startRenderer();
      return;
    }
    if (name === 'mood') {
      if (old !== value) this.mood = value ?? '';
      return;
    }
    if (name === 'chatter') {
      this.chatter = value === null || !['off', 'false', 'no', '0'].includes(value.toLowerCase());
      return;
    }
    if (name !== 'src' || !value) return;
    this.load(value).then(
      () => this.dispatchEvent(new Event('load')),
      (error: unknown) => this.dispatchEvent(new CustomEvent('error', { detail: error })),
    );
  }

  /** Called by the browser when the element is removed; frees GPU resources. */
  disconnectedCallback(): void {
    clearTimeout(this.#lookBack);
    clearTimeout(this.#retry);
    this.detachAudio();
    this.#speech.clear();
    this.#settle();
    cancelAnimationFrame(this.#frame);
    this.#resizeObserver?.disconnect();
    this.#rendererToken++;
    this.#renderer?.dispose();
    this.#renderer = null;
    this.#canvas?.remove();
    this.#canvas = null;
  }

  /**
   * The graphics API drawing the avatar, set with the `renderer` attribute:
   * `webgl2` (the default), `webgpu`, or `auto` (WebGPU when available).
   *
   * @returns The API in use, or null before the renderer has started.
   */
  get backend(): RendererBackend | null {
    return this.#renderer?.backend ?? null;
  }

  /**
   * Starts (or restarts) the renderer on a fresh canvas, with the graphics
   * API the `renderer` attribute asks for. Falls back to WebGL2 when WebGPU
   * cannot start.
   *
   * @returns Resolves once drawing can begin.
   */
  async #startRenderer(): Promise<void> {
    const token = ++this.#rendererToken;
    clearTimeout(this.#retry);
    const root = this.shadowRoot;
    if (!root) return;
    this.#renderer?.dispose();
    this.#renderer = null;
    this.#canvas?.remove();
    /**
     * Puts a new canvas in the shadow root. A canvas keeps the first kind of
     * context it gets, so each attempt needs a new one.
     *
     * @returns The canvas.
     */
    const fresh = () => {
      const canvas = document.createElement('canvas');
      this.#canvas?.remove();
      this.#canvas = canvas;
      root.append(canvas);
      return canvas;
    };
    let renderer: Renderer;
    try {
      renderer = await createRendererFor(fresh(), parseBackend(this.getAttribute('renderer')));
    } catch (error) {
      if (token !== this.#rendererToken) return;
      console.warn('vis-anima: falling back to WebGL2:', error);
      try {
        renderer = createRenderer(fresh());
      } catch (failure) {
        // The GPU may still be resetting: try again shortly.
        console.warn('vis-anima: could not start a renderer; retrying:', failure);
        this.#retry = setTimeout(() => {
          if (token === this.#rendererToken && this.isConnected) void this.#startRenderer();
        }, RENDERER_RETRY_MS);
        return;
      }
    }
    if (token !== this.#rendererToken) {
      renderer.dispose();
      return;
    }
    this.#renderer = renderer;
    if (this.#loaded) renderer.setModel(this.#loaded.model, this.#loaded.textures);
    this.#resize();
    this.dispatchEvent(new Event('rendererchange'));
  }

  /**
   * Shows a model, replacing the current one.
   *
   * @param model - The model, for example from a `.anima` file.
   * @param textures - Images or image URLs, indexed like `model.textures`.
   * @returns Resolves once the textures are loaded and the model is on screen.
   */
  async setModel(model: Model, textures: readonly TextureSource[]): Promise<void> {
    const images = await Promise.all(textures.map(loadTexture));
    const animator = new Animator(model, { idle: this.#idle });
    animator.setState(this.#state);
    // A mood set before the model arrived shows on it (without its gesture).
    if (this.#mood) {
      const plan = moodPlan(this.#mood);
      animator.setExpression(plan.expression, 0, plan.intensity);
    }
    this.#loaded = { model, textures: images, animator, evaluator: createPoseEvaluator(model) };
    this.#clearPortraits();
    this.#renderer?.setModel(model, images);
    this.dispatchEvent(new Event('modelchange'));
  }

  /**
   * Loads a `.anima` file from a URL. Setting the `src` attribute does the same.
   *
   * @param url - The file's URL.
   * @returns Resolves once the model is on screen.
   * @throws AnimaFormatError when the file is not a readable `.anima` file.
   */
  async load(url: string): Promise<void> {
    const token = ++this.#loadToken;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load ${url}: HTTP ${response.status}.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    // A newer load started while this one was downloading; let it win.
    if (token !== this.#loadToken) return;
    await this.loadAnima(bytes);
  }

  /**
   * Shows a model from the contents of a `.anima` file.
   *
   * @param bytes - The file's bytes.
   * @returns Resolves once the model is on screen.
   * @throws AnimaFormatError when the bytes are not a readable `.anima` file.
   */
  async loadAnima(bytes: Uint8Array): Promise<void> {
    const { model, textures, meta } = readAnima(bytes);
    const images = await Promise.all(textures.map(decodeImage));
    this.meta = meta;
    await this.setModel(model, images);
  }

  /**
   * The conversational state: `idle`, `listening`, `thinking` or `talking`.
   * Each has its own posture, gaze and liveliness. Set it from what your app
   * is doing, e.g. `thinking` while waiting for the LLM.
   *
   * @returns The current state.
   */
  get state(): AvatarState {
    return this.#state;
  }

  /** Changes the conversational state; the change cross-fades. */
  set state(value: AvatarState) {
    this.#state = value;
    this.#loaded?.animator.setState(value);
  }

  /**
   * Whether the mouth babbles while the state is `talking` and nothing else
   * drives it: no audio attached and no text being spoken. Apps that show a
   * reply as text and just set `state` (or `mood`) to `talking` get a moving
   * mouth this way. Set the `chatter="off"` attribute or this to false when
   * the mouth should stay still instead.
   *
   * @returns True by default.
   */
  get chatter(): boolean {
    return this.#chatter;
  }

  /** Turns chatter on or off. */
  set chatter(value: boolean) {
    this.#chatter = value;
  }

  /**
   * The mood last shown with the `mood` attribute or property, or an empty
   * string.
   *
   * @returns The mood.
   */
  get mood(): string {
    return this.#mood;
  }

  /**
   * Shows a mood an app tracks: a state (`thinking`) with a resting face, or
   * an expression such as `happy` or `concerned` (a similar one when the
   * model lacks it) with a gesture that fits, such as a tilt for `curious`.
   * See `moodPlan` in `@vis-anima/bridge`. An empty string clears it.
   */
  set mood(value: string) {
    if (value === this.#mood) return;
    this.#mood = value;
    for (const command of moodCommands(value || 'idle')) this.send(command);
  }

  /**
   * The current model's expression and motion names.
   *
   * @returns The names; empty lists when no model is loaded.
   */
  abilities(): ListedAbilities {
    const animator = this.#loaded?.animator;
    if (!animator) return { expressions: [], motions: [] };
    return {
      expressions: animator.expressionNames,
      motions: animator.motionNames,
      parameters: animator.parameterIds,
    };
  }

  /**
   * Tool definitions for the LLM, tailored to the current model: its
   * expression names, and its motion names plus the built-in gestures, are
   * listed as the allowed values.
   *
   * @returns The definitions; the generic set when no model is loaded.
   */
  tools(): ToolDefinition[] {
    return toolsForModel(this.abilities());
  }

  /**
   * System-prompt text that teaches the LLM the inline cues this model
   * understands, such as `[happy]` or `[nod]`. Use with {@link VisAnimaElement.reply}.
   *
   * @returns Instructions to add to the character's system prompt.
   */
  cueInstructions(): string {
    return cueInstructions(this.abilities());
  }

  /**
   * Shows a part from a part switching group (such as an outfit), hiding the others in its group.
   *
   * @param part - Part id.
   * @returns False when there is no model or the part is in no group.
   */
  showPart(part: Id): boolean {
    return this.#loaded?.animator.showPart(part) ?? false;
  }

  /**
   * Moves the mouth with an audio source, such as the `<audio>` element playing
   * text-to-speech output. Replaces any audio attached before.
   *
   * @param source - An `<audio>`/`<video>` element (still heard), a media stream, or an audio node.
   * @param options - Audio context and sensitivity.
   * @returns A function that detaches the audio again.
   */
  attachAudio(source: LipSyncSource, options: AudioLipSyncOptions = {}): () => void {
    this.detachAudio();
    const audio = new AudioLipSync(source, options);
    this.#audio = audio;
    return () => {
      if (this.#audio === audio) this.detachAudio();
    };
  }

  /** Stops following audio and hands the mouth back. */
  detachAudio(): void {
    this.#audio?.dispose();
    this.#audio = null;
    this.#loaded?.animator.setLipSync(null);
  }

  /**
   * Streams an LLM reply into the avatar as it arrives. Inline cues (such as
   * `[happy]`, `[smug:0.4]`, `[nod]`, `[look:away]`) are taken out of the
   * text and acted on; see {@link VisAnimaElement.cueInstructions} for the
   * prompt that teaches them. A new reply cuts off one still being spoken.
   *
   * ```ts
   * const reply = avatar.reply();
   * for await (const chunk of llmStream) chatBubble.append(reply.push(chunk));
   * const { text, done } = reply.end();
   * chatBubble.append(text);
   * ```
   *
   * @param options - Timing and state options.
   * @returns The stream to push chunks into.
   */
  reply(options: ReplyOptions = {}): ReplyStream {
    const voice = options.voice ?? (this.#audio ? 'audio' : 'text');
    const autoState = options.autoState ?? true;
    const parser = new CueParser(this.abilities());
    this.#speech.clear();
    this.#settle();
    const talkingFor = ++this.#talkingFor;
    if (autoState) this.state = 'talking';
    // While text may still arrive, a pause in it is a pause, not a cue to babble.
    if (voice === 'text') this.#replyOpen = talkingFor;
    /**
     * Acts on a piece of parsed text.
     *
     * @param chunk - Cleaned text and cues.
     * @returns The cleaned text.
     */
    const take = (chunk: CueChunk) => {
      if (voice === 'audio') {
        for (const cue of chunk.cues) this.#sendCue(cue.command);
      } else if (chunk.text !== '' || chunk.cues.length > 0) {
        this.#speech.push(chunk.text, chunk.cues, performance.now());
        this.#speaking = true;
      }
      return chunk.text;
    };
    return {
      /**
       * Adds a chunk.
       *
       * @param chunk - Raw text.
       * @returns Cleaned text.
       */
      push: (chunk) => take(parser.push(chunk)),
      /**
       * Finishes the reply.
       *
       * @returns The rest of the text and a completion promise.
       */
      end: () => {
        const text = take(parser.end());
        if (this.#replyOpen === talkingFor) this.#replyOpen = 0;
        const done =
          voice === 'audio' || !this.#speaking
            ? Promise.resolve()
            : new Promise<void>((resolve) => this.#waiters.push(resolve));
        void done.then(() => {
          if (autoState && this.#talkingFor === talkingFor && this.#state === 'talking')
            this.state = 'idle';
        });
        return { text, done };
      },
    };
  }

  /**
   * Says a complete piece of text: shorthand for {@link VisAnimaElement.reply}
   * with a single chunk. Cues in the text are acted on.
   *
   * @param text - What to say, possibly with cues.
   * @param options - Timing and state options.
   * @returns Resolves when it has been said (at once in `audio` mode).
   */
  speak(text: string, options: ReplyOptions = {}): Promise<void> {
    const stream = this.reply(options);
    stream.push(text);
    return stream.end().done;
  }

  /**
   * Takes a still picture of the current model in a chosen pose, such as a
   * chat portrait. It doesn't disturb the live avatar, works while the
   * element is off the page, and gives the same picture for the same options.
   *
   * ```ts
   * const blob = await avatar.snapshot({ expression: 'happy', intensity: 0.6, framing: 'face' });
   * ```
   *
   * @param options - Pose, size, framing and format.
   * @returns The encoded image.
   * @throws Error when no model is loaded.
   */
  snapshot(options: SnapshotOptions = {}): Promise<Blob> {
    if (!this.#loaded) return Promise.reject(new Error('No model is loaded.'));
    return snapshot(this.#loaded.model, this.#loaded.textures, options);
  }

  /**
   * A still picture of the current model showing a mood, as an object URL
   * for an `<img>`. Pictures are made once and kept, so the same few moods
   * can stamp every message in a long chat cheaply.
   *
   * ```ts
   * img.src = await avatar.portrait(message.mood, { width: 48, framing: 'face' });
   * ```
   *
   * The URLs stay valid until another model is shown (listen for
   * `modelchange` to ask again).
   *
   * @param mood - A mood, as for {@link VisAnimaElement.mood}.
   * @param options - Size, framing, format and any other pose settings.
   * @returns The picture's URL.
   * @throws Error when no model is loaded.
   */
  portrait(mood: string, options: SnapshotOptions = {}): Promise<string> {
    if (!this.#loaded) return Promise.reject(new Error('No model is loaded.'));
    const key = JSON.stringify([mood.trim().toLowerCase(), options]);
    let url = this.#portraits.get(key);
    if (!url) {
      const portraits = this.#portraits;
      url = this.snapshot({ ...options, mood }).then((blob) => URL.createObjectURL(blob));
      url.catch(() => portraits.delete(key));
      portraits.set(key, url);
    }
    return url;
  }

  /** Forgets the portraits of the previous model and frees their URLs. */
  #clearPortraits(): void {
    for (const url of this.#portraits.values())
      url.then(
        (u) => URL.revokeObjectURL(u),
        () => undefined,
      );
    this.#portraits = new Map();
  }

  /**
   * Looks towards something on the page: an element (such as the text box
   * the user is typing in, or a message that just arrived), a point on
   * screen in client pixels, or `null` to look ahead again. Uses where the
   * avatar is on screen, so it looks the right way wherever it sits.
   *
   * ```ts
   * input.addEventListener('focus', () => avatar.lookAt(input));
   * avatar.lookAt(newMessage, { holdMs: 1500 }); // a glance, then back
   * ```
   *
   * @param target - What to look at.
   * @param options - Where the eyes are in the box (see `gazeTowards`), and
   *   `holdMs` to look back ahead after that long.
   */
  lookAt(target: Element | ScreenPoint | null, options: LookOptions = {}): void {
    clearTimeout(this.#lookBack);
    if (target === null) {
      this.send({ type: 'look_at', x: 0, y: 0 });
      return;
    }
    const point =
      'getBoundingClientRect' in target ? centreOfBox(target.getBoundingClientRect()) : target;
    const { x, y } = gazeTowards(this.getBoundingClientRect(), point, options);
    this.send({ type: 'look_at', x, y });
    if (options.holdMs !== undefined)
      this.#lookBack = setTimeout(() => this.lookAt(null), options.holdMs);
  }

  /**
   * Sets a parameter directly.
   *
   * @param id - Parameter id.
   * @param value - Value; constrained to the parameter's range.
   * @param durationMs - Ease time; 0 for instant.
   */
  setParameter(id: Id, value: number, durationMs = 0): void {
    this.#loaded?.animator.setParameter(id, value, durationMs);
  }

  /**
   * Reads a parameter's current value, including idle animation.
   *
   * @param id - Parameter id.
   * @returns The value, or 0 when there is no model or no such parameter.
   */
  getParameter(id: Id): number {
    return this.#loaded?.animator.valueOf(id) ?? 0;
  }

  /**
   * Applies a command, such as one produced by an LLM tool call.
   *
   * @param command - A typed command, or a `{ type, ...args }` object to validate.
   * @returns The validated command.
   * @throws BridgeCommandError when the command is invalid.
   */
  send(command: BridgeCommand | CommandInput): BridgeCommand {
    const parsed = parseCommand(command.type, command);
    if (parsed.type === 'set_state') this.#state = parsed.state;
    const handled = this.#loaded?.animator.apply(parsed) ?? false;
    this.dispatchEvent(
      new CustomEvent<CommandEventDetail>('command', { detail: { command: parsed, handled } }),
    );
    return parsed;
  }

  /** Matches the drawing buffer to the element's on-screen size. */
  #resize(): void {
    const rect = this.getBoundingClientRect();
    this.#renderer?.resize(rect.width, rect.height, window.devicePixelRatio);
  }

  /**
   * Advances the animation, draws one frame and schedules the next.
   *
   * @param time - Frame timestamp in milliseconds.
   */
  #tick(time: number): void {
    const loaded = this.#loaded;
    const elapsed = this.#lastFrame === null ? 0 : (time - this.#lastFrame) / 1000;
    this.#lastFrame = time;
    if (this.#renderer?.isLost()) {
      // The browser took the GPU away (a reset or driver update): start over
      // on a new canvas, so the avatar comes back without a reload.
      console.warn('vis-anima: the GPU context was lost; restarting the renderer.');
      void this.#startRenderer();
    }
    if (loaded && this.#renderer) {
      this.#updateLipSync(loaded.animator, time, elapsed);
      loaded.animator.update(time);
      const pose = loaded.evaluator.evaluate((id) => loaded.animator.valueOf(id), {
        /**
         * Gives a part's opacity from motions and part switching.
         *
         * @param id - Part id.
         * @returns The multiplier.
         */
        partOpacity: (id) => loaded.animator.partOpacity(id),
      });
      this.#renderer.draw(pose, this.view);
    } else {
      this.#renderer?.clear();
    }
    this.#frame = requestAnimationFrame((t) => this.#tick(t));
  }

  /**
   * Feeds the current lip-sync source to the animator.
   *
   * @param animator - The animator.
   * @param time - Frame time in milliseconds.
   * @param elapsed - Seconds since the last frame.
   */
  #updateLipSync(animator: Animator, time: number, elapsed: number): void {
    animator.chatter = this.#chatter && this.#replyOpen === 0;
    if (this.#speaking) {
      const frame = this.#speech.update(time);
      for (const command of frame.cues) this.#sendCue(command);
      if (!this.#audio) animator.setLipSync(frame.speaking ? frame.open : null);
      if (!frame.speaking) this.#settle();
    }
    if (this.#audio) animator.setLipSync(this.#audio.sample(elapsed));
  }

  /** Ends text speech and resolves everything waiting for it. */
  #settle(): void {
    if (this.#speaking && !this.#audio) this.#loaded?.animator.setLipSync(null);
    this.#speaking = false;
    const waiters = this.#waiters;
    this.#waiters = [];
    for (const resolve of waiters) resolve();
  }

  /**
   * Applies a cue's command, firing the `command` event like {@link VisAnimaElement.send}.
   *
   * @param command - The command.
   */
  #sendCue(command: BridgeCommand): void {
    this.send(command);
  }
}

/**
 * Reads the `renderer` attribute.
 *
 * @param value - The attribute value.
 * @returns The graphics API choice; `webgl2` for anything unrecognised.
 */
export function parseBackend(value: string | null): BackendChoice {
  return value === 'webgpu' || value === 'auto' ? value : 'webgl2';
}

/**
 * Decodes an encoded image (PNG, JPEG or WebP).
 *
 * @param bytes - The encoded image.
 * @returns The decoded image.
 */
export async function decodeImage(bytes: Uint8Array): Promise<ImageBitmap> {
  const type = `image/${imageExtension(bytes) === 'jpg' ? 'jpeg' : imageExtension(bytes)}`;
  return createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>], { type }));
}

/**
 * Loads a texture from a URL, or passes an image through.
 *
 * @param source - An image or a URL.
 * @returns The decoded image.
 */
export async function loadTexture(source: TextureSource): Promise<TexImageSource> {
  if (typeof source !== 'string') return source;
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = source;
  await image.decode();
  return image;
}

/**
 * Registers the element so `<vis-anima>` (or a custom tag) works in HTML.
 * Safe to call more than once.
 *
 * @param tagName - Tag to register under. Must contain a hyphen.
 */
export function defineVisAnimaElement(tagName = 'vis-anima'): void {
  if (typeof customElements === 'undefined' || customElements.get(tagName)) return;
  customElements.define(tagName, class extends VisAnimaElement {});
}

declare global {
  /** Lets `document.querySelector('vis-anima')` return the right type. */
  interface HTMLElementTagNameMap {
    /** The Vis Anima avatar element. */
    'vis-anima': VisAnimaElement;
  }
}

/**
 * Snapshots: still images of a model in a chosen pose, such as a portrait
 * for each chat message showing the mood it was written in.
 *
 * A snapshot doesn't need a `<vis-anima>` element on the page, and is not
 * affected by what a live avatar is doing. The pose is the same every time
 * for the same options (no random drift or blinking), and physics is given
 * time to settle first, so hair hangs naturally.
 *
 * ```ts
 * const blob = await avatar.snapshot({ expression: 'happy', framing: 'face', width: 128 });
 * img.src = URL.createObjectURL(blob);
 * ```
 *
 * All snapshots share one off-screen WebGL context, since browsers limit how
 * many a page may have.
 *
 * @module
 */
import { moodPlan, type AvatarState } from '@vis-anima/bridge';
import {
  createPoseEvaluator,
  findHeadMeshes,
  framingRegion,
  type Framing,
  type Id,
  type Model,
  type PoseEvaluator,
  type Region,
} from '@vis-anima/core';
import { createRenderer, viewForRegion, type Renderer } from '@vis-anima/renderer';
import { Animator } from './animator.js';

/** How long the pose is simulated before the picture is taken, in milliseconds. */
export const SETTLE_MS = 3000;
/** Simulation step while settling, in milliseconds. */
const SETTLE_STEP_MS = 1000 / 60;

/** The pose to photograph. Everything is optional; the default is the model at rest. */
export interface SnapshotPose {
  /**
   * A mood, as for the player's `mood`: sets the state and expression (and
   * their strength) unless those are given too. Handy for a portrait per mood.
   */
  mood?: string;
  /** Conversational state, for its posture and gaze (`thinking` looks up and away). */
  state?: AvatarState;
  /** Expression name; omitted or `neutral` for none. */
  expression?: string;
  /** Expression strength from 0 to 1. Defaults to 1. */
  intensity?: number;
  /** Where to look, each from -1 to 1, like `look_at`. */
  look?: LookTarget;
  /** Mouth opening from 0 to 1. */
  mouth?: number;
  /** Parts to show from part switching groups, such as an outfit. */
  parts?: readonly Id[];
  /** Raw parameter values, applied last. */
  parameters?: Readonly<Record<Id, number>>;
}

/** A point to look at. */
export interface LookTarget {
  /** -1 (left) to 1 (right). */
  x: number;
  /** -1 (down) to 1 (up). */
  y: number;
}

/** Options for a snapshot: the pose, plus the picture's size, framing and format. */
export interface SnapshotOptions extends SnapshotPose {
  /** Width in pixels. Defaults to 256. */
  width?: number;
  /** Height in pixels. Defaults to the width. */
  height?: number;
  /** `face`, `portrait` (head and shoulders, the default), `full`, or a region in model units. */
  framing?: Framing | Region;
  /** CSS colour behind the model; transparent when omitted. */
  background?: string;
  /** Image type, such as `image/png` (the default), `image/webp` or `image/jpeg`. */
  type?: string;
  /** Quality from 0 to 1, for lossy types. */
  quality?: number;
  /** Render this many times larger and scale down, for smoother edges. Defaults to 2. */
  supersample?: number;
}

/**
 * Animates a model into a pose, deterministically, and lets it settle.
 *
 * @param model - The model.
 * @param pose - The pose.
 * @returns An animator holding the settled values.
 */
export function settlePose(model: Model, pose: SnapshotPose): Animator {
  // A random source of 0.5 makes drift and eye darting sit at their centres.
  /**
   * A random source fixed at the middle of its range.
   *
   * @returns 0.5.
   */
  const centre = () => 0.5;
  const animator = new Animator(model, { random: centre, chatter: false });
  const mood = pose.mood ? moodPlan(pose.mood) : undefined;
  animator.setState(pose.state ?? mood?.state ?? 'idle');
  const expression = pose.expression ?? mood?.expression;
  if (expression) animator.setExpression(expression, 0, pose.intensity ?? mood?.intensity ?? 1);
  if (pose.look) animator.apply({ type: 'look_at', x: pose.look.x, y: pose.look.y });
  for (const part of pose.parts ?? []) animator.showPart(part);
  if (pose.mouth !== undefined) animator.setLipSync(pose.mouth);
  for (const [id, value] of Object.entries(pose.parameters ?? {})) animator.setParameter(id, value);
  for (let t = 0; t <= SETTLE_MS; t += SETTLE_STEP_MS) animator.update(t);
  return animator;
}

/** The model a {@link Snapshotter} has uploaded. */
interface Prepared {
  /** The model. */
  model: Model;
  /** Its textures. */
  textures: readonly TexImageSource[];
  /** Its pose evaluator. */
  evaluator: PoseEvaluator;
  /** Its head meshes, for framing. */
  head: Set<Id>;
}

/** Takes snapshots with one off-screen renderer. */
export class Snapshotter {
  #canvas: OffscreenCanvas | null = null;
  #renderer: Renderer | null = null;
  #prepared: Prepared | null = null;

  /**
   * Takes a snapshot.
   *
   * @param model - The model.
   * @param textures - Its texture images, indexed like `model.textures`.
   * @param options - Pose, size, framing and format.
   * @returns The encoded image.
   * @throws Error when off-screen WebGL2 is unavailable.
   */
  async render(
    model: Model,
    textures: readonly TexImageSource[],
    options: SnapshotOptions = {},
  ): Promise<Blob> {
    const width = Math.max(1, Math.round(options.width ?? 256));
    const height = Math.max(1, Math.round(options.height ?? width));
    const scale = Math.max(1, options.supersample ?? 2);
    const bitmap = this.renderBitmap(model, textures, options, width * scale, height * scale);

    const out = new OffscreenCanvas(width, height);
    const ctx = out.getContext('2d');
    if (!ctx) throw new Error('2D canvas is not available.');
    if (options.background) {
      ctx.fillStyle = options.background;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const encode: ImageEncodeOptions = { type: options.type ?? 'image/png' };
    if (options.quality !== undefined) encode.quality = options.quality;
    return out.convertToBlob(encode);
  }

  /**
   * Draws a pose and returns the raw image, without scaling or encoding.
   *
   * @param model - The model.
   * @param textures - Its texture images.
   * @param pose - Pose and framing.
   * @param width - Width in pixels.
   * @param height - Height in pixels.
   * @returns The image; the caller must close it.
   */
  renderBitmap(
    model: Model,
    textures: readonly TexImageSource[],
    pose: SnapshotOptions,
    width: number,
    height: number,
  ): ImageBitmap {
    const renderer = this.#ensureRenderer();
    const prepared = this.#prepare(renderer, model, textures);
    const animator = settlePose(model, pose);
    const posed = prepared.evaluator.evaluate((id) => animator.valueOf(id), {
      /**
       * Gives a part's opacity from part switching.
       *
       * @param id - Part id.
       * @returns The multiplier.
       */
      partOpacity: (id) => animator.partOpacity(id),
    });
    const framing = pose.framing ?? 'portrait';
    const region =
      typeof framing === 'string' ? framingRegion(framing, posed, prepared.head) : framing;
    const view = viewForRegion(model.canvas, region, width, height);
    renderer.resize(width, height);
    renderer.draw(posed, view);
    if (renderer.isLost()) {
      // Lost while drawing: the picture is blank. Draw once more on a new context.
      const fresh = this.#ensureRenderer();
      this.#prepare(fresh, model, textures);
      fresh.resize(width, height);
      fresh.draw(posed, view);
    }
    return (this.#canvas as OffscreenCanvas).transferToImageBitmap();
  }

  /** Releases the WebGL context. The snapshotter can still be used; it starts a new one. */
  dispose(): void {
    this.#renderer?.dispose();
    this.#renderer = null;
    this.#canvas = null;
    this.#prepared = null;
  }

  /**
   * Creates the renderer on first use, and again whenever the browser has
   * taken its WebGL context away (the GPU was reset, or too many contexts were
   * open), so snapshots recover on their own instead of failing from then on.
   *
   * @returns The renderer.
   */
  #ensureRenderer(): Renderer {
    if (this.#renderer?.isLost()) {
      // A lost context never comes back on its canvas for us: start over.
      this.#renderer = null;
      this.#canvas = null;
      this.#prepared = null;
    }
    if (!this.#renderer) {
      if (typeof OffscreenCanvas === 'undefined')
        throw new Error('Snapshots need OffscreenCanvas, which this browser lacks.');
      this.#canvas = new OffscreenCanvas(1, 1);
      this.#renderer = createRenderer(this.#canvas, { transparent: true });
    }
    return this.#renderer;
  }

  /**
   * Uploads a model unless it is the one already uploaded.
   *
   * @param renderer - The renderer.
   * @param model - The model.
   * @param textures - Its textures.
   * @returns The prepared model.
   */
  #prepare(renderer: Renderer, model: Model, textures: readonly TexImageSource[]): Prepared {
    const current = this.#prepared;
    if (current && current.model === model && sameTextures(current.textures, textures))
      return current;
    renderer.setModel(model, textures);
    const evaluator = createPoseEvaluator(model);
    this.#prepared = { model, textures, evaluator, head: findHeadMeshes(model, evaluator) };
    return this.#prepared;
  }
}

/**
 * Checks whether two texture lists hold the same images.
 *
 * @param a - First list.
 * @param b - Second list.
 * @returns True when they match item for item.
 */
export function sameTextures(a: readonly TexImageSource[], b: readonly TexImageSource[]): boolean {
  return a.length === b.length && a.every((t, i) => t === b[i]);
}

/** The snapshotter shared by {@link snapshot} and the element. */
let shared: Snapshotter | null = null;

/**
 * Takes a snapshot of a model, with the shared off-screen renderer. Use it
 * when there is no `<vis-anima>` element, for example to make portraits from
 * a `.anima` file:
 *
 * ```ts
 * const { model, textures } = readAnima(bytes);
 * const images = await Promise.all(textures.map(decodeImage));
 * const blob = await snapshot(model, images, { expression: 'happy', framing: 'face' });
 * ```
 *
 * Snapshots run one after another; each takes a few milliseconds for a
 * typical model. Cache them: the same options always give the same picture.
 *
 * @param model - The model.
 * @param textures - Its texture images, indexed like `model.textures`.
 * @param options - Pose, size, framing and format.
 * @returns The encoded image.
 */
export function snapshot(
  model: Model,
  textures: readonly TexImageSource[],
  options: SnapshotOptions = {},
): Promise<Blob> {
  shared ??= new Snapshotter();
  return shared.render(model, textures, options);
}

/**
 * The `VisAnima` component.
 *
 * @module
 */
import type { Model } from '@vis-anima/core';
import {
  defineVisAnimaElement,
  type CommandEventDetail,
  type TextureSource,
  type VisAnimaElement,
} from '@vis-anima/player';
import type { ViewOptions } from '@vis-anima/renderer';
import {
  createElement,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
  type ReactElement,
  type Ref,
} from 'react';

/** Props of {@link VisAnima}. */
export interface VisAnimaProps {
  /** URL of a `.anima` file to show. */
  src?: string;
  /** A model to show, as an alternative to `src` (for example one imported in the page). */
  model?: Model;
  /** Textures for `model`, indexed like `model.textures`. */
  textures?: readonly TextureSource[];
  /** Whether idle breathing and blinking run. Defaults to true. */
  idle?: boolean;
  /**
   * A mood your app tracks, such as `thinking`, `happy` or `concerned`: a
   * state, or an expression with a fitting gesture. See the element's `mood`.
   */
  mood?: string;
  /** Whether the mouth babbles while `talking` with no audio or text to follow. Defaults to true. */
  chatter?: boolean;
  /** Zoom and pan. */
  view?: ViewOptions;
  /** Called after each command, with whether the model could act on it. */
  onCommand?: (detail: CommandEventDetail) => void;
  /** Called when the model from `src` is on screen. */
  onLoad?: () => void;
  /** Called when `src` could not be loaded. */
  onError?: (error: unknown) => void;
  /** CSS class for the element. */
  className?: string;
  /** Inline style for the element. Give it a size; it fills whatever box it gets. */
  style?: CSSProperties;
  /** Receives the underlying `<vis-anima>` element, for `send`, `attachAudio`, `reply`, `speak` and the rest. */
  ref?: Ref<VisAnimaElement | null>;
}

/**
 * Shows an avatar. Use the `ref` to drive it.
 *
 * @param props - See {@link VisAnimaProps}.
 * @returns The `<vis-anima>` element.
 */
export function VisAnima(props: VisAnimaProps): ReactElement {
  const {
    src,
    model,
    textures,
    idle = true,
    chatter = true,
    mood,
    view,
    onCommand,
    onLoad,
    onError,
    ref,
  } = props;
  defineVisAnimaElement();
  const element = useRef<VisAnimaElement | null>(null);
  useImperativeHandle(ref, () => element.current as VisAnimaElement, []);

  useEffect(() => {
    if (element.current) element.current.idle = idle;
  }, [idle]);

  useEffect(() => {
    if (element.current) element.current.chatter = chatter;
  }, [chatter]);

  useEffect(() => {
    if (element.current && view) element.current.view = view;
  }, [view]);

  useEffect(() => {
    if (element.current && mood !== undefined) element.current.mood = mood;
  }, [mood]);

  useEffect(() => {
    const el = element.current;
    if (el && model) el.setModel(model, textures ?? []).catch((error: unknown) => onError?.(error));
    // Only a new model or new textures reload; a new onError callback does not.
  }, [model, textures]);

  useEffect(() => {
    const el = element.current;
    if (!el) return;
    const handlers = eventHandlers({ onCommand, onLoad, onError });
    for (const [name, handler] of handlers) el.addEventListener(name, handler);
    return () => {
      for (const [name, handler] of handlers) el.removeEventListener(name, handler);
    };
  }, [onCommand, onLoad, onError]);

  return createElement('vis-anima', {
    ref: element,
    src,
    class: props.className,
    style: { display: 'block', ...props.style },
  });
}

/** The callback props that map to element events. */
export interface VisAnimaCallbacks {
  /** See {@link VisAnimaProps.onCommand}. */
  onCommand?: ((detail: CommandEventDetail) => void) | undefined;
  /** See {@link VisAnimaProps.onLoad}. */
  onLoad?: (() => void) | undefined;
  /** See {@link VisAnimaProps.onError}. */
  onError?: ((error: unknown) => void) | undefined;
}

/**
 * Turns callback props into DOM event listeners.
 *
 * @param callbacks - The callbacks given.
 * @returns Event name and listener pairs, for the callbacks that are set.
 */
export function eventHandlers(callbacks: VisAnimaCallbacks): [string, EventListener][] {
  const result: [string, EventListener][] = [];
  const { onCommand, onLoad, onError } = callbacks;
  if (onCommand)
    result.push(['command', (e) => onCommand((e as CustomEvent<CommandEventDetail>).detail)]);
  if (onLoad) result.push(['load', () => onLoad()]);
  if (onError) result.push(['error', (e) => onError((e as CustomEvent<unknown>).detail)]);
  return result;
}

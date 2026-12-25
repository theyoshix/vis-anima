/**
 * `@vis-anima/react`: the avatar player as a React component.
 *
 * ```tsx
 * import { VisAnima } from '@vis-anima/react';
 * import type { VisAnimaElement } from '@vis-anima/player';
 *
 * const avatar = useRef<VisAnimaElement>(null);
 * <VisAnima src="/models/lunaris.anima" ref={avatar} style={{ height: 600 }} />;
 * avatar.current?.send({ type: 'set_expression', name: 'happy' });
 * ```
 *
 * @module
 */
export * from './vis-anima.js';

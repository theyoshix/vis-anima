/**
 * `@vis-anima/player`: the package other apps embed to show an avatar.
 *
 * ```ts
 * import { defineVisAnimaElement } from '@vis-anima/player';
 * defineVisAnimaElement();
 * const avatar = document.querySelector('vis-anima')!;
 * await avatar.setModel(model, ['texture_00.png']);
 * avatar.send({ type: 'look_at', x: 0.5, y: 0 });
 * ```
 *
 * @module
 */
export * from './element.js';
export * from './animator.js';
export * from './lip-sync.js';
export * from './gestures.js';
export * from './liveliness.js';
export * from './chatter.js';
export * from './gaze.js';
export * from './relay-client.js';
export * from './speech.js';
export * from './snapshot.js';
export {
  AVATAR_STATES,
  BRIDGE_TOOLS,
  BridgeCommandError,
  COMMAND_TYPES,
  CueParser,
  DEFAULT_RELAY_PORT,
  cueInstructions,
  extractCues,
  GESTURES,
  parseCommand,
  toolsForModel,
  type AvatarState,
  type BridgeCommand,
  type CueChunk,
  type PlacedCue,
  type ModelAbilities,
  type ListedAbilities,
  gesturesFor,
  type ToolDefinition,
} from '@vis-anima/bridge';
export {
  readAnima,
  writeAnima,
  AnimaFormatError,
  type Framing,
  type Region,
} from '@vis-anima/core';

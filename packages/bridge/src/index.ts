/**
 * `@vis-anima/bridge`: the command protocol for driving an avatar from an LLM
 * or any other app. Transport-agnostic: send the commands over WebSocket,
 * `postMessage`, an MCP server, or call the player directly.
 *
 * @module
 */
export * from './commands.js';
export * from './tools.js';
export * from './cues.js';
export * from './relay.js';
export * from './synonyms.js';
export * from './moods.js';

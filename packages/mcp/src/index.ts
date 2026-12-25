/**
 * `@vis-anima/mcp`: an MCP server that lets an assistant running outside your
 * app (a desktop assistant, a coding agent, a streaming bot) drive an avatar
 * shown on a page. The page connects to the server over a local WebSocket
 * with `connectRelay` from `@vis-anima/player`.
 *
 * Run it with `vis-anima-mcp`; this module is for embedding it in your own
 * Node process instead.
 *
 * @module
 */
export * from './args.js';
export * from './mcp-server.js';
export * from './relay-server.js';

#!/usr/bin/env node
/**
 * Command line entry: `vis-anima-mcp [--port 7357] [--allow-origin URL]…`.
 * Serves MCP over stdio and waits for avatar pages on a local WebSocket.
 * Logs go to stderr, since stdout carries the MCP messages.
 *
 * @module
 */
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { parseArgs } from './args.js';
import { createMcpServer } from './mcp-server.js';
import { AvatarRelay } from './relay-server.js';

/**
 * Starts the relay and serves MCP on stdio.
 *
 * @returns Resolves once both are running.
 */
export async function main(): Promise<void> {
  const relay = new AvatarRelay(parseArgs(process.argv.slice(2)));
  const port = await relay.start();
  console.error(`vis-anima-mcp: waiting for avatar pages on ws://localhost:${port}`);
  relay.onChange(() =>
    console.error(
      `vis-anima-mcp: ${relay.connected} avatar page(s) connected${relay.modelName ? ` (${relay.modelName})` : ''}`,
    ),
  );
  const server = createMcpServer(relay);
  await server.connect(new StdioServerTransport());
  /** Shuts down when the client goes away. */
  const stop = () => {
    void relay.close().then(() => process.exit(0));
  };
  process.stdin.on('close', stop);
  process.on('SIGINT', stop);
}

main().catch((error: unknown) => {
  console.error(`vis-anima-mcp: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});

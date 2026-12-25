/**
 * Command line options of `vis-anima-mcp`.
 *
 * @module
 */
import { DEFAULT_RELAY_PORT } from '@vis-anima/bridge';
import type { AvatarRelayOptions } from './relay-server.js';

/**
 * Reads the command line.
 *
 * @param argv - Arguments after the script name.
 * @returns Relay options.
 * @throws Error on an unknown or incomplete argument.
 */
export function parseArgs(argv: readonly string[]): AvatarRelayOptions {
  const options: AvatarRelayOptions = { port: DEFAULT_RELAY_PORT };
  const origins: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = argv[i + 1];
    if ((arg === '--port' || arg === '--allow-origin') && value === undefined)
      throw new Error(`${arg} needs a value.`);
    if (arg === '--port') {
      const port = Number(value);
      if (!Number.isInteger(port) || port < 0 || port > 65535)
        throw new Error(`Invalid port "${value}".`);
      options.port = port;
      i++;
    } else if (arg === '--allow-origin') {
      origins.push(value as string);
      i++;
    } else {
      throw new Error(
        `Unknown argument "${arg}". Usage: vis-anima-mcp [--port N] [--allow-origin URL]`,
      );
    }
  }
  if (origins.length > 0) options.allowedOrigins = origins;
  return options;
}

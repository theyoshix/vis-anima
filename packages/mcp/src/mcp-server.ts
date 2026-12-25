/**
 * The MCP side: tools an assistant can call to drive the connected avatar.
 * The tool list follows the connected model, so expression and motion names
 * are always the model's real ones, and it is refreshed when the model
 * changes.
 *
 * @module
 */
import {
  AVATAR_STATES,
  BridgeCommandError,
  cueInstructions,
  parseCommand,
  toolsForModel,
  type ModelAbilities,
} from '@vis-anima/bridge';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import type { AvatarRelay, RelayRequest } from './relay-server.js';

/** Name and version the server reports to MCP clients. */
export const SERVER_INFO = { name: 'vis-anima', version: '0.0.0' };

/** Instructions the server gives the assistant when it connects. */
export const SERVER_INSTRUCTIONS =
  "These tools drive an animated avatar shown on a page. Use `speak` to say things out loud with the avatar; put cues such as [happy] or [nod] in the text where the face or body should change (the `speak` tool lists this model's cues). Use `set_state` to show that you are thinking or listening, and the other tools for deliberate actions. Call `avatar_status` to see whether an avatar is connected.";

/** An MCP tool definition. */
export interface McpTool {
  /** Tool name. */
  name: string;
  /** What it does, for the assistant. */
  description: string;
  /** JSON Schema of its arguments. */
  inputSchema: McpInputSchema;
}

/** A tool's argument schema: a JSON Schema object. */
export interface McpInputSchema {
  /** Always an object. */
  type: 'object';
  /** The rest of the schema. */
  [key: string]: unknown;
}

/** Text returned from a tool call. */
export interface ToolOutcome {
  /** What to tell the assistant. */
  text: string;
  /** True when the call failed. */
  isError?: boolean;
}

/**
 * Lists the tools for the connected model.
 *
 * @param abilities - The model's expression and motion names.
 * @returns The tools: the bridge tools (without `set_mouth`, which `speak`
 *   handles), plus `speak`, `set_state` and `avatar_status`.
 */
export function mcpTools(abilities: ModelAbilities): McpTool[] {
  const bridge = toolsForModel(abilities)
    .filter((t) => t.name !== 'set_mouth')
    .map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: { ...t.inputSchema, type: 'object' as const },
    }));
  return [
    {
      name: 'speak',
      description: `Say something out loud through the avatar. Returns once it has been said.\n\n${cueInstructions(abilities)}`,
      inputSchema: {
        type: 'object',
        properties: { text: { type: 'string', description: 'What to say, with cues.' } },
        required: ['text'],
      },
    },
    {
      name: 'set_state',
      description:
        "Set the avatar's body language for what you are doing: thinking (looks up and away), listening (attentive), talking, or idle.",
      inputSchema: {
        type: 'object',
        properties: { state: { type: 'string', enum: [...AVATAR_STATES] } },
        required: ['state'],
      },
    },
    ...bridge,
    {
      name: 'avatar_status',
      description: 'Check whether an avatar is connected, and list its expressions and motions.',
      inputSchema: { type: 'object', properties: {} },
    },
  ];
}

/**
 * Carries out a tool call.
 *
 * @param relay - The relay to the avatar pages.
 * @param name - Tool name.
 * @param args - Tool arguments.
 * @returns What to tell the assistant.
 */
export async function callTool(
  relay: AvatarRelay,
  name: string,
  args: Record<string, unknown>,
): Promise<ToolOutcome> {
  if (name === 'avatar_status') return { text: statusText(relay) };
  let request: RelayRequest;
  let timeoutMs = 10_000;
  try {
    if (name === 'speak') {
      const text = args['text'];
      if (typeof text !== 'string' || text.trim() === '')
        throw new BridgeCommandError('"text" must be a non-empty string.');
      request = { kind: 'speak', text };
      timeoutMs = 30_000 + text.length * 150;
    } else {
      request = { kind: 'command', command: parseCommand(name, args) };
    }
  } catch (error) {
    if (error instanceof BridgeCommandError) return { text: error.message, isError: true };
    throw error;
  }
  try {
    const result = await relay.request(request, timeoutMs);
    if (!result.ok) return { text: result.error ?? 'The avatar page failed.', isError: true };
    if (request.kind === 'speak') return { text: `Said: ${result.text ?? ''}` };
    if (result.handled === false) return { text: notHandledText(relay, args), isError: true };
    return { text: 'Done.' };
  } catch (error) {
    return { text: error instanceof Error ? error.message : String(error), isError: true };
  }
}

/**
 * Explains a command the model could not act on.
 *
 * @param relay - The relay, for the model's names.
 * @param args - The tool arguments.
 * @returns The explanation.
 */
export function notHandledText(relay: AvatarRelay, args: Record<string, unknown>): string {
  const { expressions, motions } = relay.abilities;
  return `The model has nothing called "${String(args['name'] ?? '')}". Expressions: ${
    expressions.join(', ') || 'none'
  }. Motions: ${motions.join(', ') || 'none'} (built-in gestures always work).`;
}

/**
 * Describes the connection for `avatar_status`.
 *
 * @param relay - The relay.
 * @returns The description.
 */
export function statusText(relay: AvatarRelay): string {
  if (relay.connected === 0) return 'No avatar is connected.';
  const { expressions, motions } = relay.abilities;
  return [
    `${relay.connected} avatar page(s) connected${relay.modelName ? `, showing ${relay.modelName}` : ''}.`,
    `Expressions: ${expressions.join(', ') || 'none'}.`,
    `Motions: ${motions.join(', ') || 'none'}.`,
  ].join('\n');
}

/**
 * Creates the MCP server for a relay. Connect it to a transport, such as
 * stdio, to serve it.
 *
 * @param relay - The relay to the avatar pages.
 * @returns The server.
 */
export function createMcpServer(relay: AvatarRelay): Server {
  const server = new Server(SERVER_INFO, {
    capabilities: { tools: { listChanged: true } },
    instructions: SERVER_INSTRUCTIONS,
  });
  server.setRequestHandler(ListToolsRequestSchema, () => ({ tools: mcpTools(relay.abilities) }));
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const outcome = await callTool(relay, request.params.name, request.params.arguments ?? {});
    return {
      content: [{ type: 'text' as const, text: outcome.text }],
      ...(outcome.isError ? { isError: true } : {}),
    };
  });
  relay.onChange(() => {
    // Only possible once a client is connected; before that there is nobody to tell.
    server.sendToolListChanged().catch(() => undefined);
  });
  return server;
}

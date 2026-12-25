import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import type { BridgeCommand } from '@vis-anima/bridge';
import { connectRelay, type RelayAvatar, type RelaySocket } from '@vis-anima/player';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';
import { parseArgs } from './args.js';
import { createMcpServer } from './mcp-server.js';
import { AvatarRelay, isAllowedOrigin } from './relay-server.js';

/** A stand-in for a `<vis-anima>` element. */
function fakeAvatar() {
  const target = new EventTarget();
  const received: BridgeCommand[] = [];
  const avatar = Object.assign(target, {
    meta: { name: 'Lunaris' },
    abilities: () => ({ expressions: ['happy'], motions: ['wave'] }),
    send: (command: BridgeCommand) => {
      received.push(command);
      const handled = command.type !== 'set_expression' || command.name === 'happy';
      target.dispatchEvent(new CustomEvent('command', { detail: { command, handled } }));
      return command;
    },
    reply: () => ({
      push: (chunk: string) => chunk.replace(/\s*\[\w+\]/g, ''),
      end: () => ({ text: '', done: Promise.resolve() }),
    }),
  }) as unknown as RelayAvatar;
  return { avatar, received };
}

const cleanups: (() => unknown)[] = [];
afterEach(async () => {
  for (const c of cleanups.splice(0).reverse()) await c();
});

async function setup() {
  const relay = new AvatarRelay({ port: 0 });
  const port = await relay.start();
  cleanups.push(() => relay.close());
  const server = createMcpServer(relay);
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test', version: '1' });
  const listChanged = vi.fn();
  await Promise.all([server.connect(a), client.connect(b)]);
  client.fallbackNotificationHandler = async (n) => {
    if (n.method === 'notifications/tools/list_changed') listChanged();
  };
  cleanups.push(() => client.close());
  return { relay, port, client, listChanged };
}

/** Reads the text of a tool result. */
function text(result: Awaited<ReturnType<Client['callTool']>>): string {
  return (result.content as { text: string }[])[0]?.text ?? '';
}

describe('MCP server', () => {
  it('explains when no avatar is connected', async () => {
    const { client } = await setup();
    const result = await client.callTool({ name: 'play_motion', arguments: { name: 'nod' } });
    expect(result.isError).toBe(true);
    expect(text(result)).toMatch(/No avatar page is connected/);
  });

  it('forwards tool calls to a connected page', async () => {
    const { relay, port, client, listChanged } = await setup();
    const { avatar, received } = fakeAvatar();
    const stop = connectRelay(avatar, `ws://127.0.0.1:${port}`, {
      open: (url) => new WebSocket(url) as unknown as RelaySocket,
    });
    cleanups.push(stop);
    await vi.waitFor(() => expect(relay.abilities.expressions).toEqual(['happy']));
    await vi.waitFor(() => expect(listChanged).toHaveBeenCalled());

    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name);
    expect(names).toEqual(
      expect.arrayContaining(['speak', 'set_state', 'set_expression', 'play_motion']),
    );
    expect(names).not.toContain('set_mouth');
    expect(tools.find((t) => t.name === 'speak')?.description).toContain('[happy]');

    expect(
      text(
        await client.callTool({
          name: 'set_expression',
          arguments: { name: 'happy', intensity: 0.5 },
        }),
      ),
    ).toBe('Done.');
    const missing = await client.callTool({ name: 'set_expression', arguments: { name: 'sad' } });
    expect(missing.isError).toBe(true);
    expect(text(missing)).toMatch(/Expressions: happy/);
    expect(
      text(await client.callTool({ name: 'speak', arguments: { text: 'Hi [happy] you' } })),
    ).toBe('Said: Hi you');
    expect(
      text(await client.callTool({ name: 'set_state', arguments: { state: 'thinking' } })),
    ).toBe('Done.');
    const bad = await client.callTool({ name: 'set_state', arguments: { state: 'dancing' } });
    expect(bad.isError).toBe(true);
    expect(text(await client.callTool({ name: 'avatar_status', arguments: {} }))).toMatch(
      /1 avatar page\(s\) connected, showing Lunaris/,
    );

    expect(received).toEqual([
      { type: 'set_expression', name: 'happy', intensity: 0.5 },
      { type: 'set_expression', name: 'sad' },
      { type: 'set_state', state: 'thinking' },
    ]);
  });
});

describe('origins and arguments', () => {
  it('turns away pages from other sites', async () => {
    const { port } = await setup();
    const socket = new WebSocket(`ws://127.0.0.1:${port}`, { origin: 'https://evil.example' });
    const outcome = await new Promise((resolve) => {
      socket.on('open', () => resolve('open'));
      socket.on('error', () => resolve('refused'));
    });
    expect(outcome).toBe('refused');
  });

  it('accepts local pages only, plus extras', () => {
    expect(isAllowedOrigin(undefined)).toBe(true);
    expect(isAllowedOrigin('null')).toBe(true);
    expect(isAllowedOrigin('http://localhost:1421')).toBe(true);
    expect(isAllowedOrigin('https://127.0.0.1')).toBe(true);
    expect(isAllowedOrigin('https://evil.example')).toBe(false);
    expect(isAllowedOrigin('http://localhost.evil.example')).toBe(false);
    expect(isAllowedOrigin('https://overlay.example', ['https://overlay.example'])).toBe(true);
  });

  it('parses the command line', () => {
    expect(parseArgs(['--port', '9000', '--allow-origin', 'https://a.example'])).toEqual({
      port: 9000,
      allowedOrigins: ['https://a.example'],
    });
    expect(() => parseArgs(['--port'])).toThrow();
    expect(() => parseArgs(['--nope'])).toThrow(/Unknown argument/);
  });
});

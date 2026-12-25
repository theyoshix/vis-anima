import type { BridgeCommand } from '@vis-anima/bridge';
import { describe, expect, it, vi } from 'vitest';
import { connectRelay, type RelayAvatar, type RelaySocket } from './relay-client.js';

class FakeSocket implements RelaySocket {
  sent: unknown[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: (() => void) | null = null;
  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  close() {
    this.onclose?.();
  }
}

function fakeAvatar() {
  const target = new EventTarget();
  const sent: BridgeCommand[] = [];
  const avatar = Object.assign(target, {
    meta: { name: 'Test' },
    abilities: () => ({ expressions: ['happy'], motions: [] }),
    send: (command: BridgeCommand) => {
      sent.push(command);
      const handled = command.type !== 'set_expression' || command.name === 'happy';
      target.dispatchEvent(new CustomEvent('command', { detail: { command, handled } }));
      return command;
    },
    reply: () => ({
      push: (chunk: string) => chunk.replace(/\s*\[nod\]/, ''),
      end: () => ({ text: '', done: Promise.resolve() }),
    }),
  }) as unknown as RelayAvatar;
  return { avatar, sent };
}

describe('connectRelay', () => {
  it('says hello, answers commands and speech, and reconnects', async () => {
    vi.useFakeTimers();
    const sockets: FakeSocket[] = [];
    const { avatar, sent } = fakeAvatar();
    const stop = connectRelay(avatar, 'ws://x', {
      retryMs: 100,
      open: () => {
        const s = new FakeSocket();
        sockets.push(s);
        return s;
      },
    });
    const s = sockets[0] as FakeSocket;
    s.onopen?.();
    expect(s.sent[0]).toEqual({
      kind: 'hello',
      version: 1,
      name: 'Test',
      abilities: { expressions: ['happy'], motions: [] },
    });

    s.onmessage?.({
      data: JSON.stringify({
        kind: 'command',
        id: 1,
        command: { type: 'set_expression', name: 'sad' },
      }),
    });
    s.onmessage?.({ data: JSON.stringify({ kind: 'speak', id: 2, text: 'Hi [nod] there' }) });
    s.onmessage?.({ data: 'garbage' });
    await vi.waitFor(() => expect(s.sent).toHaveLength(3));
    expect(sent).toEqual([{ type: 'set_expression', name: 'sad' }]);
    expect(s.sent[1]).toEqual({ kind: 'result', id: 1, ok: true, handled: false });
    expect(s.sent[2]).toEqual({ kind: 'result', id: 2, ok: true, text: 'Hi there' });

    (avatar as unknown as EventTarget).dispatchEvent(new Event('modelchange'));
    expect(s.sent).toHaveLength(4); // hello again

    s.onclose?.();
    vi.advanceTimersByTime(100);
    expect(sockets).toHaveLength(2);
    stop();
    vi.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(2);
    vi.useRealTimers();
  });
});

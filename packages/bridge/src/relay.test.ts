import { describe, expect, it } from 'vitest';
import { BridgeCommandError } from './commands.js';
import { parseAvatarMessage, parseDriverMessage } from './relay.js';

describe('relay messages', () => {
  it('reads hello and result messages, dropping junk', () => {
    expect(
      parseAvatarMessage(
        JSON.stringify({
          kind: 'hello',
          version: 1,
          name: 'Lunaris',
          abilities: { expressions: ['happy', 3], motions: 'x' },
        }),
      ),
    ).toEqual({
      kind: 'hello',
      version: 1,
      name: 'Lunaris',
      abilities: { expressions: ['happy'], motions: [] },
    });
    expect(parseAvatarMessage('{"kind":"result","id":4,"ok":true,"handled":false}')).toEqual({
      kind: 'result',
      id: 4,
      ok: true,
      handled: false,
    });
  });

  it('validates commands inside driver messages', () => {
    expect(
      parseDriverMessage(
        JSON.stringify({ kind: 'command', id: 1, command: { type: 'look_at', x: 3, y: 0 } }),
      ),
    ).toEqual({ kind: 'command', id: 1, command: { type: 'look_at', x: 1, y: 0 } });
    expect(parseDriverMessage('{"kind":"speak","id":2,"text":"Hi [nod]"}')).toEqual({
      kind: 'speak',
      id: 2,
      text: 'Hi [nod]',
    });
    for (const bad of ['nope', '[]', '{"kind":"command","id":-1}', '{"kind":"speak","id":1}'])
      expect(() => parseDriverMessage(bad)).toThrow(BridgeCommandError);
  });
});

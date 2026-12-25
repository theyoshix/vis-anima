import { describe, expect, it } from 'vitest';
import { BridgeCommandError, COMMAND_TYPES, findGesture, parseCommand } from './commands.js';
import { BRIDGE_TOOLS, toolsForModel } from './tools.js';

describe('parseCommand', () => {
  it('parses and clamps look_at', () => {
    expect(parseCommand('look_at', { x: 2, y: -0.5 })).toEqual({ type: 'look_at', x: 1, y: -0.5 });
  });

  it('keeps optional fields only when given', () => {
    expect(parseCommand('set_expression', { name: 'happy' })).toEqual({
      type: 'set_expression',
      name: 'happy',
    });
    expect(parseCommand('set_expression', { name: 'happy', durationMs: 300 })).toEqual({
      type: 'set_expression',
      name: 'happy',
      durationMs: 300,
    });
  });

  it('clamps expression intensity', () => {
    expect(parseCommand('set_expression', { name: 'happy', intensity: 1.4 })).toEqual({
      type: 'set_expression',
      name: 'happy',
      intensity: 1,
    });
  });

  it('parses states and rejects unknown ones', () => {
    expect(parseCommand('set_state', { state: 'thinking' })).toEqual({
      type: 'set_state',
      state: 'thinking',
    });
    expect(() => parseCommand('set_state', { state: 'dancing' })).toThrow(BridgeCommandError);
  });

  it('finds gestures loosely', () => {
    expect(findGesture('Lean In')).toBe('lean_in');
    expect(findGesture('Open Arms')).toBe('open_arms');
    expect(findGesture('dance')).toBeUndefined();
  });

  it('validates parameter values', () => {
    expect(() => parseCommand('set_parameters', { values: { a: 'x' } })).toThrow(
      BridgeCommandError,
    );
  });

  it('rejects unknown commands', () => {
    expect(() => parseCommand('explode', {})).toThrow(/Unknown command/);
  });
});

describe('BRIDGE_TOOLS', () => {
  it('covers every command type except the app-driven state', () => {
    expect(BRIDGE_TOOLS.map((t) => t.name).sort()).toEqual(
      COMMAND_TYPES.filter((t) => t !== 'set_state').sort(),
    );
  });
});

describe('toolsForModel', () => {
  it('lists the model names and drops unusable tools', () => {
    const tools = toolsForModel({ expressions: ['happy'] });
    const expression = tools.find((t) => t.name === 'set_expression');
    const props = expression?.inputSchema['properties'] as Record<string, { enum?: string[] }>;
    expect(props['name']?.enum).toEqual(['neutral', 'happy']);
    const motion = tools.find((t) => t.name === 'play_motion');
    const motionProps = motion?.inputSchema['properties'] as Record<string, { enum?: string[] }>;
    expect(motionProps['name']?.enum).toContain('nod'); // gestures need no authored motion
    const original = BRIDGE_TOOLS[0]?.inputSchema['properties'] as Record<
      string,
      { enum?: string[] }
    >;
    expect(original['name']?.enum).toBeUndefined();
  });
});

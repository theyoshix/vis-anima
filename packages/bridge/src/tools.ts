/**
 * Tool definitions that describe the bridge commands to a language model.
 *
 * They use plain JSON Schema, so they can be handed to any provider's
 * tool-calling or function-calling API (field names differ slightly between
 * providers: map `inputSchema` to whatever the provider expects).
 *
 * @module
 */
import { GESTURES, type BridgeCommand, type GestureInfo } from './commands.js';

/** A provider-neutral tool definition. */
export interface ToolDefinition {
  /** Tool name; equal to the command type it produces. */
  name: BridgeCommand['type'];
  /** What the tool does, written for the model. */
  description: string;
  /** JSON Schema for the tool's arguments. */
  inputSchema: Record<string, unknown>;
}

const duration = {
  type: 'number',
  minimum: 0,
  description: 'How long to blend into the change, in milliseconds.',
};

/**
 * Definitions for the commands an LLM should call. `set_state` is left out:
 * the app sets it from what the conversation is doing.
 */
export const BRIDGE_TOOLS: readonly ToolDefinition[] = [
  {
    name: 'set_expression',
    description:
      'Change the avatar\'s facial expression. Use "neutral" to return to the resting face.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Expression name, e.g. happy, sad, surprised, neutral.',
        },
        durationMs: duration,
        intensity: {
          type: 'number',
          minimum: 0,
          maximum: 1,
          description: 'How strongly to show it: 0.3 is a hint, 1 is the full expression.',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'play_motion',
    description: `Play a gesture or body motion. Built-in gestures: ${GESTURES.map(
      (g) => `${g.name} (${g.description})`,
    ).join(', ')}.`,
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Gesture or motion name.' },
        loop: { type: 'boolean', description: 'Keep repeating until another motion plays.' },
      },
      required: ['name'],
    },
  },
  {
    name: 'look_at',
    description: 'Turn the head and eyes toward a point in view.',
    inputSchema: {
      type: 'object',
      properties: {
        x: { type: 'number', minimum: -1, maximum: 1, description: '-1 is left, 1 is right.' },
        y: { type: 'number', minimum: -1, maximum: 1, description: '-1 is down, 1 is up.' },
      },
      required: ['x', 'y'],
    },
  },
  {
    name: 'set_mouth',
    description:
      'Set mouth openness and shape directly. Normally driven by speech audio, not the model.',
    inputSchema: {
      type: 'object',
      properties: {
        open: { type: 'number', minimum: 0, maximum: 1 },
        form: { type: 'number', minimum: -1, maximum: 1, description: '-1 frown, 1 smile.' },
      },
      required: ['open'],
    },
  },
  {
    name: 'set_parameters',
    description: 'Advanced: set raw rig parameters by id.',
    inputSchema: {
      type: 'object',
      properties: {
        values: {
          type: 'object',
          additionalProperties: { type: 'number' },
          description: 'Parameter id to value.',
        },
        durationMs: duration,
      },
      required: ['values'],
    },
  },
];

/** What a particular model can do, for {@link toolsForModel}. */
export interface ModelAbilities {
  /** Expression names the model has. */
  expressions?: readonly string[];
  /** Motion names the model has. */
  motions?: readonly string[];
  /**
   * Parameter ids the model has. When given, built-in gestures that need
   * parameters the model lacks (a tail wag without a tail) are not offered.
   */
  parameters?: readonly string[];
}

/** Abilities with the expression and motion lists always present. */
export type ListedAbilities = ModelAbilities &
  Required<Pick<ModelAbilities, 'expressions' | 'motions'>>;

/**
 * The built-in gestures a model can show.
 *
 * @param abilities - The model's abilities; without `parameters`, every gesture.
 * @returns Gesture names.
 */
export function gesturesFor(abilities: ModelAbilities): string[] {
  const have = abilities.parameters;
  return GESTURES.filter(
    (g: GestureInfo) => !have || !g.needs || g.needs.some((id) => have.includes(id)),
  ).map((g) => g.name);
}

/**
 * Tailors the tool definitions to one model: expression names, and motion
 * names together with the built-in gestures, are listed as the only allowed
 * values. `neutral` is always allowed.
 *
 * @param abilities - The model's expression and motion names.
 * @returns New definitions; {@link BRIDGE_TOOLS} is not changed.
 */
export function toolsForModel(abilities: ModelAbilities): ToolDefinition[] {
  const expressions = ['neutral', ...(abilities.expressions ?? [])];
  const motions = [...new Set([...(abilities.motions ?? []), ...gesturesFor(abilities)])];
  return BRIDGE_TOOLS.map((tool) => {
    if (tool.name === 'set_expression') return withNameEnum(tool, expressions);
    if (tool.name === 'play_motion') return withNameEnum(tool, motions);
    return tool;
  });
}

/**
 * Copies a tool, restricting its `name` argument to a list.
 *
 * @param tool - A tool with a `name` property in its schema.
 * @param names - Allowed values.
 * @returns The copy.
 */
export function withNameEnum(tool: ToolDefinition, names: string[]): ToolDefinition {
  const schema = JSON.parse(JSON.stringify(tool.inputSchema)) as Record<string, unknown>;
  const properties = schema['properties'] as Record<string, Record<string, unknown>>;
  properties['name'] = { ...properties['name'], enum: names };
  return { ...tool, inputSchema: schema };
}

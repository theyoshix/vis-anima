[Vis Anima API](../../README.md) / [@vis-anima/bridge](README.md) / tools

# tools

Tool definitions that describe the bridge commands to a language model.

They use plain JSON Schema, so they can be handed to any provider's
tool-calling or function-calling API (field names differ slightly between
providers: map `inputSchema` to whatever the provider expects).

## Interfaces

### ModelAbilities

Defined in: [packages/bridge/src/tools.ts:113](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L113)

What a particular model can do, for [toolsForModel](#toolsformodel).

#### Properties

##### expressions?

```ts
expressions?: readonly string[];
```

Defined in: [packages/bridge/src/tools.ts:115](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L115)

Expression names the model has.

##### motions?

```ts
motions?: readonly string[];
```

Defined in: [packages/bridge/src/tools.ts:117](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L117)

Motion names the model has.

##### parameters?

```ts
parameters?: readonly string[];
```

Defined in: [packages/bridge/src/tools.ts:122](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L122)

Parameter ids the model has. When given, built-in gestures that need
parameters the model lacks (a tail wag without a tail) are not offered.

***

### ToolDefinition

Defined in: [packages/bridge/src/tools.ts:13](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L13)

A provider-neutral tool definition.

#### Properties

##### description

```ts
description: string;
```

Defined in: [packages/bridge/src/tools.ts:17](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L17)

What the tool does, written for the model.

##### inputSchema

```ts
inputSchema: Record<string, unknown>;
```

Defined in: [packages/bridge/src/tools.ts:19](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L19)

JSON Schema for the tool's arguments.

##### name

```ts
name: 
  | "set_parameters"
  | "set_expression"
  | "play_motion"
  | "look_at"
  | "set_mouth"
  | "set_state";
```

Defined in: [packages/bridge/src/tools.ts:15](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L15)

Tool name; equal to the command type it produces.

## Type Aliases

### ListedAbilities

```ts
type ListedAbilities = ModelAbilities & Required<Pick<ModelAbilities, "expressions" | "motions">>;
```

Defined in: [packages/bridge/src/tools.ts:126](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L126)

Abilities with the expression and motion lists always present.

## Variables

### BRIDGE\_TOOLS

```ts
const BRIDGE_TOOLS: readonly ToolDefinition[];
```

Defined in: [packages/bridge/src/tools.ts:32](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L32)

Definitions for the commands an LLM should call. `set_state` is left out:
the app sets it from what the conversation is doing.

## Functions

### gesturesFor()

```ts
function gesturesFor(abilities): string[];
```

Defined in: [packages/bridge/src/tools.ts:135](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L135)

The built-in gestures a model can show.

#### Parameters

##### abilities

[`ModelAbilities`](#modelabilities)

The model's abilities; without `parameters`, every gesture.

#### Returns

`string`[]

Gesture names.

***

### toolsForModel()

```ts
function toolsForModel(abilities): ToolDefinition[];
```

Defined in: [packages/bridge/src/tools.ts:150](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L150)

Tailors the tool definitions to one model: expression names, and motion
names together with the built-in gestures, are listed as the only allowed
values. `neutral` is always allowed.

#### Parameters

##### abilities

[`ModelAbilities`](#modelabilities)

The model's expression and motion names.

#### Returns

[`ToolDefinition`](#tooldefinition)[]

New definitions; [BRIDGE\_TOOLS](#bridge_tools) is not changed.

***

### withNameEnum()

```ts
function withNameEnum(tool, names): ToolDefinition;
```

Defined in: [packages/bridge/src/tools.ts:167](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/tools.ts#L167)

Copies a tool, restricting its `name` argument to a list.

#### Parameters

##### tool

[`ToolDefinition`](#tooldefinition)

A tool with a `name` property in its schema.

##### names

`string`[]

Allowed values.

#### Returns

[`ToolDefinition`](#tooldefinition)

The copy.

[Vis Anima API](../../README.md) / [@vis-anima/bridge](README.md) / commands

# commands

The commands an LLM (or any app) can send to an avatar, and a validator
that turns untrusted JSON into a typed command.

## Classes

### BridgeCommandError

Defined in: [packages/bridge/src/commands.ts:158](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L158)

Thrown when input cannot be turned into a valid command.

#### Extends

- `Error`

#### Constructors

##### Constructor

```ts
new BridgeCommandError(message): BridgeCommandError;
```

Defined in: [packages/bridge/src/commands.ts:164](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L164)

Creates the error.

###### Parameters

###### message

`string`

What was wrong with the input.

###### Returns

[`BridgeCommandError`](#bridgecommanderror)

###### Overrides

`Error.constructor`

#### Properties

##### cause?

```ts
cause?: unknown;
```

Defined in: node\_modules/typescript/lib/lib.es2022.error.d.ts:24

###### Inherited from

`Error.cause`

##### message

```ts
message: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1075

###### Inherited from

`Error.message`

##### name

```ts
name: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1074

###### Inherited from

`Error.name`

##### stack?

```ts
stack?: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1076

###### Inherited from

`Error.stack`

## Interfaces

### GestureInfo

Defined in: [packages/bridge/src/commands.ts:88](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L88)

A gesture every model can perform, without any authored motion.

#### Properties

##### description

```ts
description: string;
```

Defined in: [packages/bridge/src/commands.ts:92](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L92)

What it looks like, written for the LLM.

##### name

```ts
name: string;
```

Defined in: [packages/bridge/src/commands.ts:90](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L90)

Name, used with `play_motion`.

##### needs?

```ts
needs?: readonly string[];
```

Defined in: [packages/bridge/src/commands.ts:94](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L94)

Parameters it needs, any one of them; without them it does nothing worth offering.

***

### LookAtCommand

Defined in: [packages/bridge/src/commands.ts:44](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L44)

Point the head and eyes at a spot.

#### Properties

##### type

```ts
type: "look_at";
```

Defined in: [packages/bridge/src/commands.ts:46](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L46)

Discriminator.

##### x

```ts
x: number;
```

Defined in: [packages/bridge/src/commands.ts:48](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L48)

Horizontal target from -1 (avatar's left edge of view) to 1 (right).

##### y

```ts
y: number;
```

Defined in: [packages/bridge/src/commands.ts:50](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L50)

Vertical target from -1 (down) to 1 (up).

***

### PlayMotionCommand

Defined in: [packages/bridge/src/commands.ts:34](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L34)

Play a motion authored on the model, or one of the built-in
[GESTURES](#gestures) when the model has no motion of that name.

#### Properties

##### loop?

```ts
loop?: boolean;
```

Defined in: [packages/bridge/src/commands.ts:40](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L40)

Repeat until another motion is played.

##### name

```ts
name: string;
```

Defined in: [packages/bridge/src/commands.ts:38](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L38)

Motion or gesture name, such as `wave` or `nod`.

##### type

```ts
type: "play_motion";
```

Defined in: [packages/bridge/src/commands.ts:36](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L36)

Discriminator.

***

### SetExpressionCommand

Defined in: [packages/bridge/src/commands.ts:19](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L19)

Switch to a named expression authored on the model.

#### Properties

##### durationMs?

```ts
durationMs?: number;
```

Defined in: [packages/bridge/src/commands.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L25)

Blend time in milliseconds.

##### intensity?

```ts
intensity?: number;
```

Defined in: [packages/bridge/src/commands.ts:27](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L27)

Strength from 0 to 1: 0.3 is a hint of the expression, 1 is the full expression. Defaults to 1.

##### name

```ts
name: string;
```

Defined in: [packages/bridge/src/commands.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L23)

Expression name, such as `happy`. `neutral` clears expressions.

##### type

```ts
type: "set_expression";
```

Defined in: [packages/bridge/src/commands.ts:21](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L21)

Discriminator.

***

### SetMouthCommand

Defined in: [packages/bridge/src/commands.ts:54](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L54)

Drive the mouth directly, for lip-sync.

#### Properties

##### form?

```ts
form?: number;
```

Defined in: [packages/bridge/src/commands.ts:60](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L60)

Mouth shape from -1 (frown) to 1 (smile).

##### open

```ts
open: number;
```

Defined in: [packages/bridge/src/commands.ts:58](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L58)

How open the mouth is, from 0 to 1.

##### type

```ts
type: "set_mouth";
```

Defined in: [packages/bridge/src/commands.ts:56](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L56)

Discriminator.

***

### SetParametersCommand

Defined in: [packages/bridge/src/commands.ts:9](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L9)

Set raw parameter values, optionally easing over time.

#### Properties

##### durationMs?

```ts
durationMs?: number;
```

Defined in: [packages/bridge/src/commands.ts:15](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L15)

Ease-in time in milliseconds. 0 or omitted means instant.

##### type

```ts
type: "set_parameters";
```

Defined in: [packages/bridge/src/commands.ts:11](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L11)

Discriminator.

##### values

```ts
values: Record<string, number>;
```

Defined in: [packages/bridge/src/commands.ts:13](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L13)

Parameter id to target value.

***

### SetStateCommand

Defined in: [packages/bridge/src/commands.ts:80](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L80)

Change the avatar's conversational state.

#### Properties

##### state

```ts
state: AvatarState;
```

Defined in: [packages/bridge/src/commands.ts:84](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L84)

The new state.

##### type

```ts
type: "set_state";
```

Defined in: [packages/bridge/src/commands.ts:82](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L82)

Discriminator.

## Type Aliases

### AvatarState

```ts
type AvatarState = "idle" | "listening" | "thinking" | "talking";
```

Defined in: [packages/bridge/src/commands.ts:69](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L69)

What the avatar is doing in the conversation. Usually set by the app, not
the LLM: `thinking` while waiting for a reply, `talking` while speaking it,
`listening` while the user types or speaks, `idle` otherwise. Each state
has its own body language.

***

### BridgeCommand

```ts
type BridgeCommand = 
  | SetParametersCommand
  | SetExpressionCommand
  | PlayMotionCommand
  | LookAtCommand
  | SetMouthCommand
  | SetStateCommand;
```

Defined in: [packages/bridge/src/commands.ts:139](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L139)

Any command the bridge understands.

***

### GestureName

```ts
type GestureName = typeof GESTURES[number]["name"];
```

Defined in: [packages/bridge/src/commands.ts:136](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L136)

Name of a built-in gesture.

## Variables

### AVATAR\_STATES

```ts
const AVATAR_STATES: readonly ["idle", "listening", "thinking", "talking"];
```

Defined in: [packages/bridge/src/commands.ts:72](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L72)

Every avatar state.

***

### COMMAND\_TYPES

```ts
const COMMAND_TYPES: readonly ["set_parameters", "set_expression", "play_motion", "look_at", "set_mouth", "set_state"];
```

Defined in: [packages/bridge/src/commands.ts:148](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L148)

Every command type, in a stable order.

***

### GESTURES

```ts
const GESTURES: readonly [{
  description: "nod yes";
  name: "nod";
}, {
  description: "shake the head no";
  name: "shake";
}, {
  description: "tilt the head, curious or puzzled";
  name: "tilt";
}, {
  description: "a small excited hop";
  name: "bounce";
}, {
  description: "a tired or exasperated sigh";
  name: "sigh";
}, {
  description: "lean in, interested";
  name: "lean_in";
}, {
  description: "a startled double take";
  name: "double_take";
}, {
  description: "shrug the shoulders: who knows, or it's no big deal";
  name: "shrug";
}, {
  description: "a polite bow, for a greeting, thanks or an apology";
  name: "bow";
}, {
  description: "perk up, ears twitching: something caught your attention";
  name: "perk";
  needs: readonly ["ParamEarL", "ParamEarR"];
}, {
  description: "wag the tail, happy or playful";
  name: "wag";
  needs: readonly ["ParamTailWag"];
}, {
  description: "raise a hand and wave: hello, goodbye, or over here";
  name: "wave";
  needs: readonly ["ParamArmLA", "ParamArmRA"];
}, {
  description: "throw both arms up: celebrating, yay";
  name: "cheer";
  needs: readonly ["ParamArmLA", "ParamArmRA"];
}, {
  description: "open the arms wide: welcome, ta-da, or here I am";
  name: "open_arms";
  needs: readonly ["ParamArmLA", "ParamArmRA"];
}];
```

Defined in: [packages/bridge/src/commands.ts:102](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L102)

Gestures built into the player. They move the standard head, body, eye
and arm parameters, so they work on any model that has those; `perk` and
`wag` need animal ears or a tail, and `wave`, `cheer` and `open_arms` arms.

***

### TRAILING\_PARTICLES

```ts
const TRAILING_PARTICLES: readonly string[];
```

Defined in: [packages/bridge/src/commands.ts:380](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L380)

Words that may follow a gesture's verb without changing it: `perks up`.

## Functions

### asRecord()

```ts
function asRecord(value, field?): Record<string, unknown>;
```

Defined in: [packages/bridge/src/commands.ts:265](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L265)

Checks that a value is a plain object.

#### Parameters

##### value

`unknown`

The value to check.

##### field?

`string` = `'input'`

Field name for the error message.

#### Returns

`Record`\<`string`, `unknown`\>

The value as a record.

***

### clamp()

```ts
function clamp(
   value, 
   min, 
   max
): number;
```

Defined in: [packages/bridge/src/commands.ts:308](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L308)

Restricts a number to a range.

#### Parameters

##### value

`number`

The number.

##### min

`number`

Lower bound.

##### max

`number`

Upper bound.

#### Returns

`number`

The number, clamped.

***

### findGesture()

```ts
function findGesture(name): 
  | "nod"
  | "shake"
  | "tilt"
  | "bounce"
  | "sigh"
  | "lean_in"
  | "double_take"
  | "shrug"
  | "bow"
  | "perk"
  | "wag"
  | "wave"
  | "cheer"
  | "open_arms"
  | undefined;
```

Defined in: [packages/bridge/src/commands.ts:352](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L352)

Finds a built-in gesture by name, ignoring case, and accepting verb forms
such as `nods`, `shrugging` or `leans in`.

#### Parameters

##### name

`string`

The name.

#### Returns

  \| `"nod"`
  \| `"shake"`
  \| `"tilt"`
  \| `"bounce"`
  \| `"sigh"`
  \| `"lean_in"`
  \| `"double_take"`
  \| `"shrug"`
  \| `"bow"`
  \| `"perk"`
  \| `"wag"`
  \| `"wave"`
  \| `"cheer"`
  \| `"open_arms"`
  \| `undefined`

The gesture name in its canonical form, or undefined.

***

### isAvatarState()

```ts
function isAvatarState(value): value is AvatarState;
```

Defined in: [packages/bridge/src/commands.ts:318](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L318)

Checks whether a string is an avatar state.

#### Parameters

##### value

`string`

The string.

#### Returns

`value is AvatarState`

True for one of [AVATAR\_STATES](#avatar_states).

***

### optionalDuration()

```ts
function optionalDuration(args): number | undefined;
```

Defined in: [packages/bridge/src/commands.ts:253](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L253)

Reads the optional `durationMs` field.

#### Parameters

##### args

`Record`\<`string`, `unknown`\>

Command arguments.

#### Returns

`number` \| `undefined`

A non-negative duration, or undefined when absent.

***

### parseCommand()

```ts
function parseCommand(type, input): BridgeCommand;
```

Defined in: [packages/bridge/src/commands.ts:181](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L181)

Validates untrusted input (such as an LLM tool call) and returns a typed command.

Numbers are clamped to their documented ranges rather than rejected, since
language models often overshoot slightly.

#### Parameters

##### type

`string`

The command type, usually the tool name the LLM called.

##### input

`unknown`

The command's arguments.

#### Returns

[`BridgeCommand`](#bridgecommand)

The validated command.

#### Throws

BridgeCommandError when the type is unknown or a required field is missing or the wrong type.

***

### requireNumber()

```ts
function requireNumber(value, field): number;
```

Defined in: [packages/bridge/src/commands.ts:279](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L279)

Checks that a value is a finite number.

#### Parameters

##### value

`unknown`

The value to check.

##### field

`string`

Field name for the error message.

#### Returns

`number`

The number.

***

### requireString()

```ts
function requireString(value, field): string;
```

Defined in: [packages/bridge/src/commands.ts:293](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L293)

Checks that a value is a non-empty string.

#### Parameters

##### value

`unknown`

The value to check.

##### field

`string`

Field name for the error message.

#### Returns

`string`

The string.

***

### withOptional()

```ts
function withOptional<T, K, V>(
   base, 
   key, 
   value
): T & Partial<Record<K, V>>;
```

Defined in: [packages/bridge/src/commands.ts:239](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L239)

Returns a copy of `base` with `key` set, or `base` unchanged when the value is undefined.

#### Type Parameters

##### T

`T` *extends* `object`

##### K

`K` *extends* `string`

##### V

`V`

#### Parameters

##### base

`T`

The object to extend.

##### key

`K`

The optional field to set.

##### value

`V` \| `undefined`

The value, or undefined to leave the field out.

#### Returns

`T` & `Partial`\<`Record`\<`K`, `V`\>\>

The object, with the field when a value was given.

***

### wordForms()

```ts
function wordForms(word): string[];
```

Defined in: [packages/bridge/src/commands.ts:331](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/commands.ts#L331)

The base forms a verb-like word may come from, so that `nods`, `nodding`,
`shrugged` and `leaning in` find `nod`, `shrug` and `lean_in`. Each word of
the name is tried as written, then without `s`, `es`, `ing` or `ed`
(restoring a dropped `e` or undoing a doubled consonant).

#### Parameters

##### word

`string`

One lower-case word.

#### Returns

`string`[]

Candidate base forms, the word itself first.

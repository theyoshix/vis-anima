[Vis Anima API](../../README.md) / [@vis-anima/bridge](README.md) / relay

# relay

The relay protocol: messages between an avatar page and a process that
drives it from elsewhere, such as the Vis Anima MCP server. The page
connects (usually over a local WebSocket), says what its model can do, and
then receives commands and text to speak, answering each one.

Apps that run their LLM in the same page don't need this; they call the
player directly.

## Interfaces

### CommandMessage

Defined in: [packages/bridge/src/relay.ts:52](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L52)

Asks the page to apply a command.

#### Properties

##### command

```ts
command: BridgeCommand;
```

Defined in: [packages/bridge/src/relay.ts:58](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L58)

The command.

##### id

```ts
id: number;
```

Defined in: [packages/bridge/src/relay.ts:56](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L56)

Request id, echoed in the result.

##### kind

```ts
kind: "command";
```

Defined in: [packages/bridge/src/relay.ts:54](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L54)

Discriminator.

***

### HelloMessage

Defined in: [packages/bridge/src/relay.ts:21](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L21)

Sent by the page on connecting, and again whenever its model changes.

#### Properties

##### abilities

```ts
abilities: ListedAbilities;
```

Defined in: [packages/bridge/src/relay.ts:27](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L27)

The loaded model's expression and motion names.

##### kind

```ts
kind: "hello";
```

Defined in: [packages/bridge/src/relay.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L23)

Discriminator.

##### name?

```ts
name?: string;
```

Defined in: [packages/bridge/src/relay.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L29)

The model's name, when known.

##### version

```ts
version: number;
```

Defined in: [packages/bridge/src/relay.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L25)

Protocol version, [RELAY\_VERSION](#relay_version).

***

### ResultMessage

Defined in: [packages/bridge/src/relay.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L33)

Sent by the page when it has dealt with a request.

#### Properties

##### error?

```ts
error?: string;
```

Defined in: [packages/bridge/src/relay.ts:45](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L45)

What went wrong.

##### handled?

```ts
handled?: boolean;
```

Defined in: [packages/bridge/src/relay.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L41)

For commands: false when the model has nothing to act on.

##### id

```ts
id: number;
```

Defined in: [packages/bridge/src/relay.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L37)

The request's id.

##### kind

```ts
kind: "result";
```

Defined in: [packages/bridge/src/relay.ts:35](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L35)

Discriminator.

##### ok

```ts
ok: boolean;
```

Defined in: [packages/bridge/src/relay.ts:39](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L39)

False when the request failed; `error` says why.

##### text?

```ts
text?: string;
```

Defined in: [packages/bridge/src/relay.ts:43](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L43)

For speech: the text as spoken, without cues.

***

### SpeakMessage

Defined in: [packages/bridge/src/relay.ts:62](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L62)

Asks the page to say some text, acting on its inline cues. Answered once it has been said.

#### Properties

##### id

```ts
id: number;
```

Defined in: [packages/bridge/src/relay.ts:66](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L66)

Request id, echoed in the result.

##### kind

```ts
kind: "speak";
```

Defined in: [packages/bridge/src/relay.ts:64](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L64)

Discriminator.

##### text

```ts
text: string;
```

Defined in: [packages/bridge/src/relay.ts:68](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L68)

The text, possibly with cues.

## Type Aliases

### AvatarMessage

```ts
type AvatarMessage = HelloMessage | ResultMessage;
```

Defined in: [packages/bridge/src/relay.ts:49](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L49)

Anything an avatar page sends.

***

### DriverMessage

```ts
type DriverMessage = CommandMessage | SpeakMessage;
```

Defined in: [packages/bridge/src/relay.ts:72](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L72)

Anything a driving process sends.

## Variables

### DEFAULT\_RELAY\_PORT

```ts
const DEFAULT_RELAY_PORT: 7357 = 7357;
```

Defined in: [packages/bridge/src/relay.ts:18](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L18)

Port the MCP server listens on for avatar pages by default.

***

### RELAY\_VERSION

```ts
const RELAY_VERSION: 1 = 1;
```

Defined in: [packages/bridge/src/relay.ts:16](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L16)

Version of the relay protocol. A page and a server must agree on it.

## Functions

### isRecord()

```ts
function isRecord(value): value is Record<string, unknown>;
```

Defined in: [packages/bridge/src/relay.ts:166](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L166)

Checks for a plain object.

#### Parameters

##### value

`unknown`

Anything.

#### Returns

`value is Record<string, unknown>`

True for a non-null, non-array object.

***

### parseAvatarMessage()

```ts
function parseAvatarMessage(data): AvatarMessage;
```

Defined in: [packages/bridge/src/relay.ts:81](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L81)

Reads a message from an avatar page.

#### Parameters

##### data

`string`

The raw message text.

#### Returns

[`AvatarMessage`](#avatarmessage)

The validated message.

#### Throws

BridgeCommandError when it is not a valid message.

***

### parseDriverMessage()

```ts
function parseDriverMessage(data): DriverMessage;
```

Defined in: [packages/bridge/src/relay.ts:123](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L123)

Reads a message from a driving process.

#### Parameters

##### data

`string`

The raw message text.

#### Returns

[`DriverMessage`](#drivermessage)

The validated message; commands are checked with [parseCommand](commands.md#parsecommand).

#### Throws

BridgeCommandError when it is not a valid message.

***

### parseJsonObject()

```ts
function parseJsonObject(data): Record<string, unknown>;
```

Defined in: [packages/bridge/src/relay.ts:149](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L149)

Parses JSON that must be an object.

#### Parameters

##### data

`string`

JSON text.

#### Returns

`Record`\<`string`, `unknown`\>

The object.

#### Throws

BridgeCommandError when it is not a JSON object.

***

### requireId()

```ts
function requireId(value): number;
```

Defined in: [packages/bridge/src/relay.ts:187](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L187)

Checks a request id.

#### Parameters

##### value

`unknown`

Anything.

#### Returns

`number`

The id.

#### Throws

BridgeCommandError when it is not a non-negative integer.

***

### stringList()

```ts
function stringList(value): string[];
```

Defined in: [packages/bridge/src/relay.ts:176](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/relay.ts#L176)

Keeps the strings of a list.

#### Parameters

##### value

`unknown`

Anything.

#### Returns

`string`[]

The strings, or an empty list.

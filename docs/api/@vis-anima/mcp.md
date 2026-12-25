[Vis Anima API](../README.md) / @vis-anima/mcp

# @vis-anima/mcp

`@vis-anima/mcp`: an MCP server that lets an assistant running outside your
app (a desktop assistant, a coding agent, a streaming bot) drive an avatar
shown on a page. The page connects to the server over a local WebSocket
with `connectRelay` from `@vis-anima/player`.

Run it with `vis-anima-mcp`; this module is for embedding it in your own
Node process instead.

## Classes

### AvatarRelay

Defined in: [packages/mcp/src/relay-server.ts:99](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L99)

Accepts avatar pages and forwards requests to them.

#### Constructors

##### Constructor

```ts
new AvatarRelay(options?): AvatarRelay;
```

Defined in: [packages/mcp/src/relay-server.ts:113](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L113)

Prepares the relay; call [AvatarRelay.start](#start) to listen.

###### Parameters

###### options?

[`AvatarRelayOptions`](#avatarrelayoptions) = `{}`

Port, interface and allowed origins.

###### Returns

[`AvatarRelay`](#avatarrelay)

#### Accessors

##### abilities

###### Get Signature

```ts
get abilities(): ListedAbilities;
```

Defined in: [packages/mcp/src/relay-server.ts:169](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L169)

What the most recently connected (or changed) model can do.

###### Returns

[`ListedAbilities`](bridge/tools.md#listedabilities)

Its expression and motion names; empty lists when none is connected.

##### connected

###### Get Signature

```ts
get connected(): number;
```

Defined in: [packages/mcp/src/relay-server.ts:160](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L160)

How many avatar pages are connected.

###### Returns

`number`

The count.

##### modelName

###### Get Signature

```ts
get modelName(): string | undefined;
```

Defined in: [packages/mcp/src/relay-server.ts:178](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L178)

The most recent model's name.

###### Returns

`string` \| `undefined`

The name, if the page gave one.

#### Methods

##### close()

```ts
close(): Promise<void>;
```

Defined in: [packages/mcp/src/relay-server.ts:148](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L148)

Stops listening and disconnects every page.

###### Returns

`Promise`\<`void`\>

Resolves once closed.

##### onChange()

```ts
onChange(listener): () => void;
```

Defined in: [packages/mcp/src/relay-server.ts:188](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L188)

Calls a function whenever pages connect, disconnect or change model.

###### Parameters

###### listener

() => `void`

The function.

###### Returns

A function that stops the calls.

() => `void`

##### request()

```ts
request(request, timeoutMs?): Promise<ResultMessage>;
```

Defined in: [packages/mcp/src/relay-server.ts:201](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L201)

Sends a request to every connected page and waits for the first answer.

###### Parameters

###### request

[`RelayRequest`](#relayrequest)

A command or text to speak.

###### timeoutMs?

`number` = `10_000`

How long to wait for an answer.

###### Returns

`Promise`\<[`ResultMessage`](bridge/relay.md#resultmessage)\>

The first page's result.

###### Throws

NoAvatarError when no page is connected; Error on timeout.

##### start()

```ts
start(): Promise<number>;
```

Defined in: [packages/mcp/src/relay-server.ts:122](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L122)

Starts listening.

###### Returns

`Promise`\<`number`\>

The port it listens on.

***

### NoAvatarError

Defined in: [packages/mcp/src/relay-server.ts:63](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L63)

Thrown when no avatar page is connected.

#### Extends

- `Error`

#### Constructors

##### Constructor

```ts
new NoAvatarError(): NoAvatarError;
```

Defined in: [packages/mcp/src/relay-server.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L65)

Creates the error.

###### Returns

[`NoAvatarError`](#noavatarerror)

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

##### stackTraceLimit

```ts
static stackTraceLimit: number;
```

Defined in: node\_modules/@types/node/globals.d.ts:68

The `Error.stackTraceLimit` property specifies the number of stack frames
collected by a stack trace (whether generated by `new Error().stack` or
`Error.captureStackTrace(obj)`).

The default value is `10` but may be set to any valid JavaScript number. Changes
will affect any stack trace captured _after_ the value has been changed.

If set to a non-number value, or set to a negative number, stack traces will
not capture any frames.

###### Inherited from

`Error.stackTraceLimit`

#### Methods

##### captureStackTrace()

```ts
static captureStackTrace(targetObject, constructorOpt?): void;
```

Defined in: node\_modules/@types/node/globals.d.ts:52

Creates a `.stack` property on `targetObject`, which when accessed returns
a string representing the location in the code at which
`Error.captureStackTrace()` was called.

```js
const myObject = {};
Error.captureStackTrace(myObject);
myObject.stack;  // Similar to `new Error().stack`
```

The first line of the trace will be prefixed with
`${myObject.name}: ${myObject.message}`.

The optional `constructorOpt` argument accepts a function. If given, all frames
above `constructorOpt`, including `constructorOpt`, will be omitted from the
generated stack trace.

The `constructorOpt` argument is useful for hiding implementation
details of error generation from the user. For instance:

```js
function a() {
  b();
}

function b() {
  c();
}

function c() {
  // Create an error without stack trace to avoid calculating the stack trace twice.
  const { stackTraceLimit } = Error;
  Error.stackTraceLimit = 0;
  const error = new Error();
  Error.stackTraceLimit = stackTraceLimit;

  // Capture the stack trace above function b
  Error.captureStackTrace(error, b); // Neither function c, nor b is included in the stack trace
  throw error;
}

a();
```

###### Parameters

###### targetObject

`object`

###### constructorOpt?

`Function`

###### Returns

`void`

###### Inherited from

`Error.captureStackTrace`

##### prepareStackTrace()

```ts
static prepareStackTrace(err, stackTraces): any;
```

Defined in: node\_modules/@types/node/globals.d.ts:56

###### Parameters

###### err

`Error`

###### stackTraces

`CallSite`[]

###### Returns

`any`

###### See

https://v8.dev/docs/stack-trace-api#customizing-stack-traces

###### Inherited from

`Error.prepareStackTrace`

## Interfaces

### AvatarRelayOptions

Defined in: [packages/mcp/src/relay-server.ts:24](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L24)

Options for [AvatarRelay](#avatarrelay).

#### Properties

##### allowedOrigins?

```ts
allowedOrigins?: readonly string[];
```

Defined in: [packages/mcp/src/relay-server.ts:30](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L30)

Extra page origins to accept, such as `https://overlay.example`.

##### host?

```ts
host?: string;
```

Defined in: [packages/mcp/src/relay-server.ts:28](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L28)

Interface to listen on. Defaults to `127.0.0.1`.

##### port?

```ts
port?: number;
```

Defined in: [packages/mcp/src/relay-server.ts:26](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L26)

Port to listen on; 0 picks a free one. Defaults to [DEFAULT\_RELAY\_PORT](bridge/relay.md#default_relay_port).

***

### ClientInfo

Defined in: [packages/mcp/src/relay-server.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L37)

What the WebSocket server knows about a connecting client.

#### Properties

##### origin?

```ts
origin?: string;
```

Defined in: [packages/mcp/src/relay-server.ts:39](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L39)

The `Origin` header; empty or missing for non-browser clients.

***

### McpInputSchema

Defined in: [packages/mcp/src/mcp-server.ts:39](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L39)

A tool's argument schema: a JSON Schema object.

#### Indexable

```ts
[key: string]: unknown
```

The rest of the schema.

#### Properties

##### type

```ts
type: "object";
```

Defined in: [packages/mcp/src/mcp-server.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L41)

Always an object.

***

### McpTool

Defined in: [packages/mcp/src/mcp-server.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L29)

An MCP tool definition.

#### Properties

##### description

```ts
description: string;
```

Defined in: [packages/mcp/src/mcp-server.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L33)

What it does, for the assistant.

##### inputSchema

```ts
inputSchema: McpInputSchema;
```

Defined in: [packages/mcp/src/mcp-server.ts:35](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L35)

JSON Schema of its arguments.

##### name

```ts
name: string;
```

Defined in: [packages/mcp/src/mcp-server.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L31)

Tool name.

***

### ToolOutcome

Defined in: [packages/mcp/src/mcp-server.ts:47](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L47)

Text returned from a tool call.

#### Properties

##### isError?

```ts
isError?: boolean;
```

Defined in: [packages/mcp/src/mcp-server.ts:51](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L51)

True when the call failed.

##### text

```ts
text: string;
```

Defined in: [packages/mcp/src/mcp-server.ts:49](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L49)

What to tell the assistant.

## Type Aliases

### RelayRequest

```ts
type RelayRequest = 
  | Omit<CommandMessage, "id">
| Omit<SpeakMessage, "id">;
```

Defined in: [packages/mcp/src/relay-server.ts:34](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L34)

A request without its id; the relay assigns one.

## Variables

### SERVER\_INFO

```ts
const SERVER_INFO: object;
```

Defined in: [packages/mcp/src/mcp-server.ts:22](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L22)

Name and version the server reports to MCP clients.

#### Type Declaration

##### name

```ts
name: string = 'vis-anima';
```

##### version

```ts
version: string = '0.0.0';
```

***

### SERVER\_INSTRUCTIONS

```ts
const SERVER_INSTRUCTIONS: "These tools drive an animated avatar shown on a page. Use `speak` to say things out loud with the avatar; put cues such as [happy] or [nod] in the text where the face or body should change (the `speak` tool lists this model's cues). Use `set_state` to show that you are thinking or listening, and the other tools for deliberate actions. Call `avatar_status` to see whether an avatar is connected." = "These tools drive an animated avatar shown on a page. Use `speak` to say things out loud with the avatar; put cues such as [happy] or [nod] in the text where the face or body should change (the `speak` tool lists this model's cues). Use `set_state` to show that you are thinking or listening, and the other tools for deliberate actions. Call `avatar_status` to see whether an avatar is connected.";
```

Defined in: [packages/mcp/src/mcp-server.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L25)

Instructions the server gives the assistant when it connects.

## Functions

### callTool()

```ts
function callTool(
   relay, 
   name, 
   args
): Promise<ToolOutcome>;
```

Defined in: [packages/mcp/src/mcp-server.ts:106](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L106)

Carries out a tool call.

#### Parameters

##### relay

[`AvatarRelay`](#avatarrelay)

The relay to the avatar pages.

##### name

`string`

Tool name.

##### args

`Record`\<`string`, `unknown`\>

Tool arguments.

#### Returns

`Promise`\<[`ToolOutcome`](#tooloutcome)\>

What to tell the assistant.

***

### createMcpServer()

```ts
function createMcpServer(relay): Server;
```

Defined in: [packages/mcp/src/mcp-server.ts:176](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L176)

Creates the MCP server for a relay. Connect it to a transport, such as
stdio, to serve it.

#### Parameters

##### relay

[`AvatarRelay`](#avatarrelay)

The relay to the avatar pages.

#### Returns

`Server`

The server.

***

### isAllowedOrigin()

```ts
function isAllowedOrigin(origin, extra?): boolean;
```

Defined in: [packages/mcp/src/relay-server.ts:81](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/relay-server.ts#L81)

Checks whether a page may connect.

#### Parameters

##### origin

`string` \| `undefined`

The `Origin` header; undefined for non-browser clients.

##### extra?

readonly `string`[] = `[]`

Origins allowed besides local ones.

#### Returns

`boolean`

True for non-browser clients, local files (`null`), pages served
  from this machine, and the extra origins.

***

### mcpTools()

```ts
function mcpTools(abilities): McpTool[];
```

Defined in: [packages/mcp/src/mcp-server.ts:61](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L61)

Lists the tools for the connected model.

#### Parameters

##### abilities

[`ModelAbilities`](bridge/tools.md#modelabilities)

The model's expression and motion names.

#### Returns

[`McpTool`](#mcptool)[]

The tools: the bridge tools (without `set_mouth`, which `speak`
  handles), plus `speak`, `set_state` and `avatar_status`.

***

### notHandledText()

```ts
function notHandledText(relay, args): string;
```

Defined in: [packages/mcp/src/mcp-server.ts:146](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L146)

Explains a command the model could not act on.

#### Parameters

##### relay

[`AvatarRelay`](#avatarrelay)

The relay, for the model's names.

##### args

`Record`\<`string`, `unknown`\>

The tool arguments.

#### Returns

`string`

The explanation.

***

### parseArgs()

```ts
function parseArgs(argv): AvatarRelayOptions;
```

Defined in: [packages/mcp/src/args.ts:16](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/args.ts#L16)

Reads the command line.

#### Parameters

##### argv

readonly `string`[]

Arguments after the script name.

#### Returns

[`AvatarRelayOptions`](#avatarrelayoptions)

Relay options.

#### Throws

Error on an unknown or incomplete argument.

***

### statusText()

```ts
function statusText(relay): string;
```

Defined in: [packages/mcp/src/mcp-server.ts:159](https://github.com/theyoshix/vis-anima/blob/main/packages/mcp/src/mcp-server.ts#L159)

Describes the connection for `avatar_status`.

#### Parameters

##### relay

[`AvatarRelay`](#avatarrelay)

The relay.

#### Returns

`string`

The description.

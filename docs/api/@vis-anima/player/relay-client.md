[Vis Anima API](../../README.md) / [@vis-anima/player](README.md) / relay-client

# relay-client

Connects an avatar on a page to a relay, such as the Vis Anima MCP
server, so an assistant running elsewhere can drive it. The page keeps
reconnecting while the relay is down, and tells it what the model can do
whenever the model changes.

```ts
connectRelay(avatar, 'ws://localhost:7357');
```

## Interfaces

### RelayMessageEvent

Defined in: [packages/player/src/relay-client.ts:48](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L48)

A message arriving on a [RelaySocket](#relaysocket).

#### Properties

##### data

```ts
data: unknown;
```

Defined in: [packages/player/src/relay-client.ts:50](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L50)

The message; text for relay messages.

***

### RelayOptions

Defined in: [packages/player/src/relay-client.ts:54](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L54)

Options for [connectRelay](#connectrelay).

#### Properties

##### onStatus?

```ts
onStatus?: (connected) => void;
```

Defined in: [packages/player/src/relay-client.ts:60](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L60)

Called when the connection opens or closes.

###### Parameters

###### connected

`boolean`

###### Returns

`void`

##### open?

```ts
open?: (url) => RelaySocket;
```

Defined in: [packages/player/src/relay-client.ts:58](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L58)

Opens a socket; defaults to the browser's `WebSocket`. Replaceable for tests.

###### Parameters

###### url

`string`

###### Returns

[`RelaySocket`](#relaysocket)

##### retryMs?

```ts
retryMs?: number;
```

Defined in: [packages/player/src/relay-client.ts:56](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L56)

First wait before reconnecting, in milliseconds; doubles after each failure up to [MAX\_RETRY\_MS](#max_retry_ms). Defaults to 2000.

***

### RelaySocket

Defined in: [packages/player/src/relay-client.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L31)

The parts of a WebSocket the client uses.

#### Properties

##### onclose

```ts
onclose: (() => void) | null;
```

Defined in: [packages/player/src/relay-client.ts:41](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L41)

Called when the connection closes or fails to open.

##### onmessage

```ts
onmessage: ((event) => void) | null;
```

Defined in: [packages/player/src/relay-client.ts:39](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L39)

Called with each message.

##### onopen

```ts
onopen: (() => void) | null;
```

Defined in: [packages/player/src/relay-client.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L37)

Called when the connection opens.

#### Methods

##### close()

```ts
close(): void;
```

Defined in: [packages/player/src/relay-client.ts:35](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L35)

Closes the connection.

###### Returns

`void`

##### send()

```ts
send(data): void;
```

Defined in: [packages/player/src/relay-client.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L33)

Sends text.

###### Parameters

###### data

`string`

###### Returns

`void`

## Type Aliases

### RelayAvatar

```ts
type RelayAvatar = Pick<VisAnimaElement, 
  | "abilities"
  | "reply"
  | "send"
  | "meta"
  | "addEventListener"
| "removeEventListener">;
```

Defined in: [packages/player/src/relay-client.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L25)

What the relay client needs from the avatar; a `<vis-anima>` element has it all.

## Variables

### MAX\_RETRY\_MS

```ts
const MAX_RETRY_MS: 30000 = 30_000;
```

Defined in: [packages/player/src/relay-client.ts:45](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L45)

Longest wait between reconnection attempts, in milliseconds.

## Functions

### connectRelay()

```ts
function connectRelay(
   avatar, 
   url, 
   options?
): () => void;
```

Defined in: [packages/player/src/relay-client.ts:71](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L71)

Connects an avatar to a relay and keeps it connected.

#### Parameters

##### avatar

[`RelayAvatar`](#relayavatar)

The avatar, usually a `<vis-anima>` element.

##### url

`string`

The relay's WebSocket URL, such as `ws://localhost:7357`.

##### options?

[`RelayOptions`](#relayoptions) = `{}`

Retry, socket and status options.

#### Returns

A function that disconnects for good.

() => `void`

***

### handleDriverMessage()

```ts
function handleDriverMessage(avatar, message): Promise<ResultMessage>;
```

Defined in: [packages/player/src/relay-client.ts:174](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L174)

Carries out a request from the relay.

#### Parameters

##### avatar

[`RelayAvatar`](#relayavatar)

The avatar.

##### message

[`DriverMessage`](../bridge/relay.md#drivermessage)

The request.

#### Returns

`Promise`\<[`ResultMessage`](../bridge/relay.md#resultmessage)\>

The result to send back; for speech, once it has been said.

***

### helloMessage()

```ts
function helloMessage(avatar): HelloMessage;
```

Defined in: [packages/player/src/relay-client.ts:157](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L157)

Describes the avatar's model for the relay.

#### Parameters

##### avatar

[`RelayAvatar`](#relayavatar)

The avatar.

#### Returns

[`HelloMessage`](../bridge/relay.md#hellomessage)

The hello message.

***

### sendAndCheck()

```ts
function sendAndCheck(avatar, command): boolean;
```

Defined in: [packages/player/src/relay-client.ts:200](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/relay-client.ts#L200)

Sends a command and reports whether the model acted on it.

#### Parameters

##### avatar

[`RelayAvatar`](#relayavatar)

The avatar.

##### command

[`BridgeCommand`](index.md#bridgecommand)

The command.

#### Returns

`boolean`

The `handled` flag of the resulting `command` event.

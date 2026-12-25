# Driving an avatar over MCP

Apps that call their LLM themselves should embed the player and drive it directly (see
[embedding](embedding.md)); they need nothing here. The MCP server is for the other case: an
assistant that runs **outside** your code, such as a desktop assistant, a coding agent or a
streaming bot, driving an avatar shown on a page, for example a stream overlay in OBS.

```
assistant ──MCP (stdio)──▶ vis-anima-mcp ──WebSocket (localhost)──▶ page with <vis-anima>
```

## 1. Show the avatar on a page that connects

The demo does it with `?relay`:

```
http://localhost:1421/?relay&src=/models/lunaris.anima           # with the control panel
http://localhost:1421/?relay&overlay&src=/models/lunaris.anima   # just the avatar, transparent
```

`?relay` uses `ws://localhost:7357`; `?relay=ws://localhost:9000` picks another address. Use the
overlay URL as an OBS browser source.

In your own page, one call does it:

```ts
import { connectRelay } from '@vis-anima/player';

const disconnect = connectRelay(avatar, 'ws://localhost:7357', {
  onStatus: (connected) => console.log(connected ? 'connected' : 'waiting for the server'),
});
```

The page keeps retrying while the server is down (backing off to every 30 seconds), and tells the
server about the model again whenever it changes.

## 2. Register the server with your assistant

Build once (`npm run build`), then add the server to the assistant's MCP configuration. Most
clients take a command and arguments:

```json
{
  "mcpServers": {
    "vis-anima": {
      "command": "node",
      "args": ["C:/path/to/vis-anima/packages/mcp/dist/cli.js"]
    }
  }
}
```

Options: `--port N` (default 7357) and `--allow-origin URL` (repeatable; see below).

## Tools

The tool list follows the connected model, so names are always the model's real ones, and the
client is told when it changes.

| Tool             | Does                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `speak`          | Says text through the avatar, acting on inline cues (`[happy]`, `[nod]`); returns when done. |
| `set_state`      | `thinking`, `listening`, `talking` or `idle` body language.                                  |
| `set_expression` | One of the model's expressions, with an optional strength.                                   |
| `play_motion`    | One of the model's motions, or a built-in gesture.                                           |
| `look_at`        | Turns the head and eyes.                                                                     |
| `set_parameters` | Raw parameters, for anything else.                                                           |
| `avatar_status`  | Whether an avatar is connected, and its expressions and motions.                             |

The `speak` tool's description carries the cue instructions for the connected model, so the
assistant learns the cues without any prompt work on your side. Without audio, the page moves
the mouth to the text; with audio attached to the element (`avatar.attachAudio`), it follows the
audio and the cues fire at once.

## Safety

The server only listens on `127.0.0.1`. Browsers let any web page open a WebSocket to localhost,
so the server also checks the page's origin: it accepts local files, pages served from
`localhost`, `127.0.0.1` or `[::1]`, and clients that are not browsers. Pass `--allow-origin` for
an overlay hosted anywhere else. Pages can only receive avatar commands and report results; they
cannot reach the assistant.

## Protocol

The page and the server exchange the JSON messages in `@vis-anima/bridge`'s `relay` module:
the page sends `hello` (protocol version and the model's names) and `result`; the server sends
`command` and `speak`, each with an id the result echoes. Any other process can drive pages the
same way.

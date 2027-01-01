# Vis Anima

A 2D puppet rigging editor and an embeddable avatar runtime that a language model can drive.
Built to give an AI companion a face: rig a character once, then drop it into any app and let the
LLM change its expression, gaze, gestures and lip-sync.

> Early, but it works: the player already runs inside other apps, and the editor can take a character
> from a layered PSD to a finished rig. Things may still change. See
> [the roadmap](docs/roadmap.md).

## What it does

- **Rigs a character for you.** Import a layered PSD, and the auto-rig sets up blinking, a mouth that
  talks, breathing, head and body turns, and arms that bend, then lets you refine all of it by hand.
- **Lets an AI act.** The avatar gives your language model a set of tools (expressions, gaze,
  gestures, motions), and picks up cues like `[happy]` or `[nod]` as a reply streams in.
- **Feels alive on its own.** Breathing, blinking, hair and cloth physics, twitching ears, wagging
  tails, and lip-sync from audio or text.
- **Drops into any page.** One `<vis-anima>` element with no dependencies, drawn with WebGL2 or WebGPU.
- **Uses an open format.** `.anima` files are [documented](docs/format/anima-format.md), so anyone can
  write a reader.

It is made for characters an AI drives, so face tracking is out of scope.

## Packages

| Package                                      | What it is                                                                                   |
| -------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [`@vis-anima/core`](packages/core)           | Model data, parameters, keyform interpolation, deformers, physics. No browser dependencies.  |
| [`@vis-anima/renderer`](packages/renderer)   | WebGL2 renderer that draws a posed model.                                                    |
| [`@vis-anima/player`](packages/player)       | The embeddable `<vis-anima>` element and JavaScript API. This is what other apps install.    |
| [`@vis-anima/bridge`](packages/bridge)       | Command protocol and LLM tool definitions for driving an avatar.                             |
| [`@vis-anima/authoring`](packages/authoring) | PSD import, auto-meshing, texture atlases and model merging.                                 |
| [`@vis-anima/react`](packages/react)         | React component wrapping the player.                                                         |
| [`@vis-anima/mcp`](packages/mcp)             | MCP server so an assistant outside your app can drive an avatar on a page or stream overlay. |
| [`apps/studio`](apps/studio)                 | The Vis Anima app, a desktop editor (Tauri + React).                                         |
| [`apps/demo`](apps/demo)                     | A minimal page embedding the player, as a reference for other apps.                          |

## Getting the app

Vis Anima is a Windows app. Its installer is on [the releases page](https://github.com/theyoshix/vis-anima/releases)
once there is a first release.

## Building it yourself

Requires Node 22+ and, for the desktop editor, Rust with the Tauri prerequisites.

```powershell
npm install
npm run check        # typecheck, lint, test, and regenerate API docs
npm run studio:web   # Editor in the browser at http://localhost:1420
npm run studio       # Editor as a desktop app
npm run studio:build # the installer, in apps/studio/src-tauri/target/release/bundle/nsis/
npm run demo:web     # embedding demo at http://localhost:1421
npm run bundle       # single-file player at packages/player/dist-bundle/
npm run pack:private # private package files for your own apps, in releases/
```

## Using the player in another app

```ts
import { defineVisAnimaElement } from '@vis-anima/player';

defineVisAnimaElement();
// <vis-anima src="/models/lunaris.anima"></vis-anima>
const avatar = document.querySelector('vis-anima')!;
const tools = avatar.tools(); // give these to your LLM
avatar.send({ type: call.name, ...call.input }); // forward each tool call
avatar.state = 'thinking'; // while waiting for the reply
const reply = avatar.reply(); // acts on cues like [happy] or [nod] as they're reached
for await (const chunk of stream) bubble.append(reply.push(chunk));
bubble.append(reply.end().text);
```

See [embedding the avatar](docs/embedding.md) for the full guide.

## Documentation

Everything lives in [`docs/`](docs/README.md). Per-function API docs are generated into
[`docs/api/`](docs/api/) from the doc comments in the source.

## License

[MIT](LICENSE): use it, learn from it, or build your own thing on top of it. Lunaris, the character it
was first made for, isn't included: she is © 2026 theyoshix, all rights reserved.

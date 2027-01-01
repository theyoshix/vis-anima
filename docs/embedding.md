# Embedding the avatar in your app

The player runs inside your app's own page and process: no server and no separate window. You
add one element, load a `.anima` file, and forward your LLM's tool calls to it.

A working example is in [`apps/demo`](../apps/demo) (`npm run demo:web`, then open
`http://localhost:1421/?src=URL-of-a-.anima-file`).

## 1. Add the player

Pick whichever fits how your app is built:

- **Your app has a bundler (Vite, webpack, esbuild…)**: install the private package files (see
  below) and import `@vis-anima/player`. Your bundler includes it in your app.
- **No bundler, or you want one file**: run `npm run bundle` here and copy
  `packages/player/dist-bundle/vis-anima-player.js` into your app (about 108 kB, 35 kB gzipped, no
  dependencies), then `import … from './vis-anima-player.js'` in a `<script type="module">`.
- **React**: install `@vis-anima/react` as well (below).

### Installing the private packages

Vis Anima is not published to any registry. Build installable package files here:

```sh
npm run pack:private
```

This writes `releases/vis-anima-player-<version>.tgz` and `releases/vis-anima-react-<version>.tgz`.
Install them into your app straight from disk (the React one needs the player one):

```sh
npm install "<path to Vis Anima>/releases/vis-anima-player-0.1.0.tgz"
npm install "<path to Vis Anima>/releases/vis-anima-react-0.1.0.tgz"
```

The player package is the single-file bundle plus type definitions. Types of the parts it is built
from come from subpaths: `import type { Model } from '@vis-anima/player/core'`, and likewise
`/renderer` and `/bridge`. Both packages are marked private, so `npm publish` refuses them. To
update, run `npm run pack:private` again (raise `version` in the root `package.json` first if your
app should see the change as a new version) and reinstall.

Desktop shells such as Tauri or Electron work the same way: the player runs in the webview. It
needs WebGL2 and, for audio lip-sync, Web Audio.

## 2. Show a model

```html
<vis-anima id="avatar" src="/models/lunaris.anima" style="width: 480px; height: 720px"></vis-anima>
<script type="module">
  import { defineVisAnimaElement } from '@vis-anima/player';
  defineVisAnimaElement();
  const avatar = document.getElementById('avatar');
  avatar.addEventListener('load', () => console.log('ready', avatar.meta.name));
  avatar.addEventListener('error', (e) => console.error(e.detail));
</script>
```

Save `.anima` files from the editor. Other ways to load:

- `await avatar.load(url)`: the same as setting `src`, but you can await it.
- `await avatar.loadAnima(bytes)`: from bytes you already have, such as a bundled asset or a file
  the user picked.
- `await avatar.setModel(model, textures)`: from a `Model` object, such as one built with
  `@vis-anima/authoring`.

The element fills its box; give it a size with CSS. `avatar.view = { zoom, panX, panY }` frames
it. Idle movement (breathing, blinking, head drift, a slow shift of weight, eye movement) runs
unless you set `avatar.idle = false`. A long glance away, such as starting to think, often comes
with a blink, as it does in people. Now and then, when idle, it glances well off to one side for a moment (the head turns a little after the eyes, as it does
whenever they move far), and a change
of expression often comes with a blink. Breathing and blinking follow the state too: slower breaths
and fewer blinks while listening or thinking, quicker ones while talking. Animal ears (`ParamEarL`, `ParamEarR`) twitch now and then,
more often while listening, and a tail (`ParamTailWag`) wags gently while the face is happy.

The avatar draws with WebGL2, which works everywhere. Add `renderer="webgpu"` to use WebGPU
instead, or `renderer="auto"` to use it when the browser has it; both fall back to WebGL2 when
WebGPU can't start, and `avatar.backend` says which is in use. The two draw the same picture;
WebGPU mainly helps on systems where WebGL is slow or deprecated. Snapshots always use WebGL2.

If the browser takes the GPU away (a GPU reset, a driver update, too many contexts open), the
avatar starts a new renderer on its next frame and carries on where it was, with no reload; it
fires `rendererchange` when it is drawing again. A custom renderer can check `isLost()` itself.

## 3. Let the LLM drive it

Give the model the avatar's tools, then forward its tool calls:

```ts
const tools = avatar.tools(); // tailored: lists this model's real expression and motion names

// Example with a provider whose tools take { name, description, input_schema }:
const response = await llm.messages.create({
  model: '…',
  tools: tools.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: t.inputSchema,
  })),
  messages,
});

for (const block of response.content) {
  if (block.type !== 'tool_use') continue;
  try {
    const command = avatar.send({ type: block.name, ...block.input });
    // Report success (and, if `command` event detail says handled: false, that the model lacks it).
  } catch (error) {
    // BridgeCommandError: return error.message to the LLM as the tool result.
  }
}
```

`avatar.tools()` is `toolsForModel` from `@vis-anima/bridge` applied to the loaded model; the
generic list is `BRIDGE_TOOLS`. The commands themselves are described in the
[bridge protocol](bridge-protocol.md).

Each accepted command also fires a `command` event whose `detail` is
`{ command, handled }`; `handled` is false when the model has nothing to act on, such as an
expression it does not have.

## 4. Bring it to life while it talks

Tool calls suit deliberate actions, but a companion feels alive when its face changes _during_
the sentence. Three things do that, and they work together.

**Conversational state.** Set `avatar.state` from what your app is doing. Each state has its own
posture, gaze and liveliness, and changes cross-fade:

| State       | Set it when                    | Looks like                                                                    |
| ----------- | ------------------------------ | ----------------------------------------------------------------------------- |
| `idle`      | nothing is happening           | relaxed drift, wandering eyes                                                 |
| `listening` | the user is typing or speaking | steadier, head slightly tilted, eyes on the user, animal ears up              |
| `thinking`  | waiting for the LLM            | looks up and to one side, brows raised                                        |
| `talking`   | the reply is being spoken      | livelier head movement, nods with the voice, brows lift on stressed syllables |

**Inline cues.** Teach the LLM to write short cues in its reply, and stream the reply through the
avatar. Cues are removed from the text, and each fires when its place in the sentence is reached:

```ts
const system = `${characterPrompt}\n\n${avatar.cueInstructions()}`;

avatar.state = 'thinking';
const reply = avatar.reply(); // switches to `talking`, and back to `idle` when done
for await (const chunk of llm.stream({ system, messages })) {
  bubble.textContent += reply.push(chunk); // cleaned text: show it, or send it to TTS
}
const { text, done } = reply.end();
bubble.textContent += text;
await done;
```

The cues a reply can use:

| Cue                                        | Does                                                                                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `[happy]`, `[neutral]`                     | Switches to one of the model's expressions.                                                                                                |
| `[happy:0.3]`, `[a bit happy]`             | The same at 30% (or 40%) strength: a hint of a smile, not a grin. Also `slightly`, `kind of`, `very`.                                      |
| `[worried]`, `[calm]`                      | A face the model lacks falls back to a similar one it has (verbs too: `[smiles]`, `[blushes]`); words like `calm` or `reset` mean neutral. |
| `[nod]`, `[nods]`, `[wave]`                | Plays a built-in gesture (verb forms too), or one of the model's own motions.                                                              |
| `[look:left]`, `[look:away]`, `[look:you]` | Turns the head and eyes (also `right`, `up`, `down`, `ahead`, or `x,y`); written out works too: `[looks away]`.                            |

Anything else in brackets (`[sic]`, a markdown link) stays in the text. `avatar.speak(text)` does
the same for a complete string. Without audio the mouth moves to the text at a speaking pace; with
audio attached (see below) cues fire as soon as they arrive and the mouth follows the audio.
`reply({ voice: 'text' | 'audio', autoState: false })` overrides either choice.
An app that only sets the state to `talking` (or the mood), and shows the reply as text without
passing it through `reply()`, still gets a moving mouth: the avatar babbles at a speaking pace
until the state changes. Turn that off with `avatar.chatter = false` or `<vis-anima chatter="off">`. For other UIs,
`CueParser`, `extractCues` and `cueInstructions` are exported by `@vis-anima/bridge`.

**Built-in gestures.** Every model can `nod`, `shake`, `tilt`, `bounce`, `sigh`, `lean_in`,
`double_take`, `shrug` and `bow`, with no animation work: they move the standard head, body,
shoulder, arm, eye and brow parameters (a model without `ParamShoulderY` shrugs with its head and brows
only), on top of whatever else is happening. Where the model has arms they join in: the shrug turns
the palms up, the bow brings the hands in, the bounce flicks the arms. A model with arms
(`ParamArmLA`, `ParamArmRA`) can also `wave` (one arm up, bent, the hand waving), `cheer` (both arms
up) and `open_arms` (a wide, welcoming spread). Auto-rigged arms lift above the head for these
(see [authoring.md](authoring.md)); a rig of your own moves as far as its arm parameters reach; a model with animal ears can `perk` (the ears
twitch), and one with a tail can `wag`. They are listed in `avatar.tools()` and the cue
instructions (only for models that can) and used through `play_motion`; a model without the
parameters a gesture needs reports it as not handled. A model's own motion of the same name wins.
Verb forms work too, which helps in cues an LLM writes: `[nods]`, `[waving]`, `[shrugging]`,
`[leans in]`, `[perks up]`.

Between gestures the arms are never quite still: they drift a little, and more while talking, so a
speaking avatar moves its hands as people do. Auto-rigged arms also sway with the body through
physics, on top of any gesture.

### Mapping an app's moods

An app that already tracks a mood for its companion can hand it straight to the avatar:

```ts
avatar.mood = 'concerned'; // or <vis-anima mood="concerned">, or <VisAnima mood={mood} />
```

A conversational state (`idle`, `listening`, `thinking`, `talking`) is used as one, with a resting
face. Anything else becomes an expression at 70% strength, from the idle state, with a gesture that
fits when there is one: `curious` tilts the head, `focused` leans in, `sorry` and `grateful` bow,
`sad` sighs, `celebrating` cheers, `welcoming` opens the arms and `greeting` waves. A name the model lacks falls back to a similar expression (`concerned` to `worried`,
then `sad`), and words such as `calm` mean the resting face. A strength can be written into the mood as in
cues: `happy:0.4`, `a bit sad`, `very excited`. Auto-rigged models have `happy`,
`concerned`, `curious` and `focused` among their expressions.

Apps that send commands instead can use `moodCommands(mood)` from `@vis-anima/bridge`, and
`moodPlan(mood)` says what a mood will do. Snapshots take a mood too, for a portrait per mood:
`avatar.snapshot({ mood: 'curious', framing: 'face' })`.

## 5. Snapshots for chat portraits

`avatar.snapshot()` renders a still picture of the model in a chosen pose, for example a small
portrait beside each chat message showing the mood it was written in. It doesn't disturb the live
avatar, works while the element is off the page, and the same options always give the same
picture, so cache the results.

```ts
const blob = await avatar.snapshot({
  expression: 'happy', // or omit for the resting face
  intensity: 0.6,
  state: 'thinking', // posture and gaze of a state
  framing: 'face', // 'face', 'portrait' (head and shoulders, the default) or 'full'
  width: 128, // height defaults to the width
});
img.src = URL.createObjectURL(blob);
```

For a stamp per message, `avatar.portrait(mood, options)` does the caching for you: it gives an
object URL, makes each mood's picture once, and keeps it until another model is shown (the
`modelchange` event says when to ask again):

```ts
img.src = await avatar.portrait(message.mood, { width: 48, framing: 'face' });
```

Snapshots share one off-screen WebGL context. If the browser takes it away (a GPU reset, a driver
update, too many contexts open), the next snapshot starts a new one, so portraits keep working
without a reload; a portrait that failed is not cached, so asking again gives a fresh one.

Other options: `look: { x, y }`, `mouth` (0 to 1), `parts` (outfits from part switching),
`parameters` (raw values), `background` (a CSS colour; transparent by default), `type` and
`quality` (such as `image/webp` at 0.9).

Framing finds the head by what moves with the head-turn parameter (`ParamAngleX`), so it works for
any rig with the standard head parameters; other models get the top of the figure. Pass a region
in model units (`{ x, y, width, height }`) to frame something else.

Without an element, use `snapshot(model, textures, options)`:

```ts
import { decodeImage, readAnima, snapshot } from '@vis-anima/player';

const { model, textures } = readAnima(bytes);
const images = await Promise.all(textures.map(decodeImage));
const portrait = await snapshot(model, images, { expression: 'sad', framing: 'face' });
```

All snapshots share one off-screen WebGL context, since browsers limit how many a page may have.
Each takes a few milliseconds.

## 6. Lip-sync

When your app plays speech audio (from a TTS service, for example), attach the element playing
it. The mouth follows the audio's loudness, and the audio still plays to the speakers:

```ts
const audio = new Audio();
const detach = avatar.attachAudio(audio); // once per <audio> element
audio.src = ttsUrl;
await audio.play();
// later: detach();
```

`attachAudio` also takes a `MediaStream` (such as a microphone) or any Web Audio `AudioNode`,
and `{ gain }` for quiet sources. Browsers only start audio after a user gesture, so the first
`play()` should follow a click or key press.

With no audio (text-only replies), `avatar.reply()` and `avatar.speak(text)` animate the mouth
from the text instead (see above).

The mouth is driven through the model's `LipSync` parameter set, or `ParamMouthOpenY` when the
model has none.

## Other controls

| Call                               | Does                                                       |
| ---------------------------------- | ---------------------------------------------------------- |
| `avatar.send(command)`             | Applies a bridge command; returns the validated command.   |
| `avatar.state = 'thinking'`        | Sets the conversational state.                             |
| `avatar.reply()`, `avatar.speak()` | Speaks a reply, acting on its inline cues.                 |
| `avatar.cueInstructions()`         | System-prompt text listing this model's cues.              |
| `avatar.snapshot(options)`         | A still image of the model in a pose, for portraits.       |
| `avatar.portrait(mood, options)`   | A cached picture URL of a mood, for chat stamps.           |
| `avatar.lookAt(target, options?)`  | Looks towards an element or a point on the page.           |
| `avatar.setParameter(id, v, ms?)`  | Sets a raw parameter, optionally easing over `ms`.         |
| `avatar.getParameter(id)`          | Reads a parameter's current value, including animation.    |
| `avatar.showPart(id)`              | Shows one part of a part switching group (an outfit, say). |
| `avatar.detachAudio()`             | Stops audio lip-sync.                                      |
| `avatar.model`, `avatar.meta`      | The loaded model, and the name, author and licence it has. |

## React

```tsx
import { VisAnima } from '@vis-anima/react';
import type { VisAnimaElement } from '@vis-anima/player';

function Companion() {
  const avatar = useRef<VisAnimaElement>(null);
  return (
    <VisAnima
      ref={avatar}
      src="/models/lunaris.anima"
      style={{ height: 720 }}
      onLoad={() => avatar.current?.send({ type: 'set_expression', name: 'happy' })}
      onCommand={({ command, handled }) => console.log(command, handled)}
    />
  );
}
```

Props: `src`, or `model` with `textures`; `idle`, `chatter`, `mood`, `view`, `onLoad`, `onError`, `onCommand`,
`className` and `style`. The `ref` is the `<vis-anima>` element, with every method above.

### Recipe: a chat companion

An app that already keeps a mood for its companion (set to `thinking` while waiting for the LLM,
`talking` while the reply streams, then something like `happy` or `concerned`) needs only this to
show it live, with a portrait in the same mood beside each message:

```tsx
import { useEffect, useRef, useState } from 'react';
import { VisAnima } from '@vis-anima/react';
import type { VisAnimaElement } from '@vis-anima/player';

/** The live avatar, which the stamps also use. */
let shared: VisAnimaElement | null = null;

function LiveCompanion({ mood }: { mood: string }) {
  const ref = useRef<VisAnimaElement>(null);
  useEffect(() => void (shared = ref.current), []);
  // `talking` with no audio: the mouth chatters until the mood changes.
  return <VisAnima ref={ref} src="/companion.anima" mood={mood} style={{ height: 320 }} />;
}

function MessageStamp({ mood }: { mood: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const avatar = shared;
    if (!avatar) return;
    // Ask now, and again whenever a model is shown (pictures of the last one are freed).
    const ask = () =>
      void avatar.portrait(mood, { width: 48, framing: 'face' }).then(setUrl, () => undefined);
    ask();
    avatar.addEventListener('modelchange', ask);
    return () => avatar.removeEventListener('modelchange', ask);
  }, [mood]);
  return url ? <img src={url} width={48} height={48} alt="" /> : null;
}
```

`shared?.lookAt(textBox)` when the user starts typing, or `lookAt(message, { holdMs: 1500 })` for
a glance at a new message, makes it feel present on the page. Put `LiveCompanion` above the messages so `shared` is set before the stamps ask. Portraits are made
once per mood and reused, so a long chat costs a handful of renders. To have
the LLM change faces mid-sentence as well, stream its reply through `avatar.reply()` with
`cueInstructions()` in the system prompt (see section 4); otherwise the mood alone is enough.

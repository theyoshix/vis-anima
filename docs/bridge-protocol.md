# Bridge protocol

Commands are plain JSON objects with a `type` field. The same shapes are used whether they come
from an LLM tool call, a WebSocket message, or direct code.

| `type`           | Fields                              | Notes                                                                                                                                                  |
| ---------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `set_expression` | `name`, `durationMs?`, `intensity?` | `neutral` returns to the resting face. `intensity` 0 to 1 (default 1). A missing name falls back to a synonym the model has (`EXPRESSION_SYNONYMS`).   |
| `play_motion`    | `name`, `loop?`                     | A model motion, or a built-in gesture (`GESTURES`): `nod`, `shake`, `tilt`, `bounce`, `sigh`, `lean_in`, `double_take`, `shrug`, `bow`, `perk`, `wag`. |
| `set_state`      | `state`                             | `idle`, `listening`, `thinking` or `talking`. Set by the app, so not in the LLM tools.                                                                 |
| `look_at`        | `x`, `y`                            | Each from -1 to 1; clamped.                                                                                                                            |
| `set_mouth`      | `open`, `form?`                     | `open` 0 to 1, `form` -1 to 1. Usually driven by speech audio.                                                                                         |
| `set_parameters` | `values`, `durationMs?`             | Raw parameter id to value. Advanced.                                                                                                                   |

## Using it with an LLM

1. Pass `avatar.tools()` (or `BRIDGE_TOOLS` from `@vis-anima/bridge`, the generic list) to the
   model as tools. `avatar.tools()` lists the loaded model's own expression and motion names. Each has `name`,
   `description` and `inputSchema` (JSON Schema); rename `inputSchema` to the field your provider
   expects.
2. When the model calls a tool, forward it: `avatar.send({ type: call.name, ...call.input })`.
   `send()` validates the input with `parseCommand` and throws `BridgeCommandError` on bad input,
   which you can return to the model as a tool error.

Numbers are clamped rather than rejected, since models often overshoot ranges slightly.

## Inline cues

Besides tools, an LLM can act mid-sentence with cues in its reply text: `[happy]`, `[happy:0.4]`,
`[a bit happy]`, `[nod]`, `[nods]`, `[look:away]`. `CueParser` strips them from a streamed reply and gives each one's
position as a command; `cueInstructions(abilities)` writes the system-prompt text that teaches
them. See [embedding](embedding.md#4-bring-it-to-life-while-it-talks).

## Transports

The bridge does not open connections itself. Common setups:

- **Same page**: call `avatar.send()` directly.
- **Avatar in another window or an OBS browser source**: send commands over a WebSocket or
  `postMessage` and call `send()` on arrival.
- **MCP**: for assistants that run outside your app, `@vis-anima/mcp` forwards their tool calls
  to the page; see [mcp.md](mcp.md). Apps that call their LLM themselves don't need it.

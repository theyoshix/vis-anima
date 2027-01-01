# Architecture

```
            ┌──────────────┐     tool calls      ┌──────────────┐
  LLM ────▶ │    bridge    │ ──── commands ────▶ │    player    │ ◀── embedded in your apps
            └──────────────┘                     │ <vis-anima>  │
                                                 └──────┬───────┘
                                                        │ poses, draws
                                     ┌──────────────────┼──────────────────┐
                                     ▼                                     ▼
                              ┌─────────────┐                      ┌─────────────┐
                              │    core     │ ◀─── reads/writes ── │  renderer   │
                              │ model, math │                      │   WebGL2    │
                              └─────────────┘                      └─────────────┘
                                     ▲
              ┌──────────────────────┼─────────────────────┐
       ┌──────┴──────┐                              ┌──────┴──────┐
       │  authoring  │  PSD import, meshing         │   studio    │  edit, rig, merge
       └─────────────┘                              └─────────────┘
```

## Packages

**core**: the data model (`Model`, parts, art meshes, warp and rotation deformers, parameters),
keyform interpolation, and later physics and motion playback. Pure TypeScript with no browser APIs,
so it runs in a worker, in Node for tests and tooling, and could be ported to Rust/WASM if profiling
ever calls for it.

**renderer**: turns a posed model into pixels: textured meshes, clipping masks, blend modes,
premultiplied alpha on a transparent background. Two backends with the same output: WebGL2 (the
default, available everywhere) and WebGPU (created asynchronously; masks use one stencil value per
masked mesh, since WebGPU cannot clear the stencil buffer mid-pass). `createRendererFor` picks
one.

**player**: the only package most apps need. A `<vis-anima>` custom element (works in plain HTML,
React, Vue, Tauri, Electron and OBS browser sources) that loads a model, runs the animation loop,
and accepts bridge commands through `send()`.

**bridge**: the command vocabulary (`set_expression`, `look_at`, `play_motion`, `set_mouth`,
`set_parameters`), a validator for untrusted input, and JSON Schema tool definitions to give an
LLM, inline cues for replies, and the relay messages a page exchanges with an outside driver. It
does not open connections itself.

**mcp**: an MCP server for assistants that run outside your app. It forwards their tool calls
over a local WebSocket to a page that called `connectRelay`. Apps that call their LLM themselves
don't use it.

**authoring**: PSD import, auto-meshing, texture atlases and model merging. Works on plain pixel
buffers, so it runs in a worker or in Node.

**studio**: the desktop editor. Tauri 2 for the native shell and file access, React for the UI,
the player for the viewport, and Zustand for the editing state.

## Key decisions

- **One language (TypeScript) everywhere** except the thin Rust shell in the editor.
- **Own WebGL2 renderer** instead of a general engine, to keep the player small and embeddable.
- **Workspace packages are consumed from source in development** through the `vis-anima-source`
  export condition; published builds use `dist/`.

# Roadmap

| #   | Milestone                                                                           | Status                                                                                                                                                                                                                                                      |
| --- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0   | Repo scaffold, docs pipeline, lint rules                                            | Done                                                                                                                                                                                                                                                        |
| 1   | Core data model and `.anima` file format (read/write)                               | Done                                                                                                                                                                                                                                                        |
| 2   | Runtime: deformers, keyforms, masks, physics, motions; renderer draws meshes        | Warp deformers, keyforms, tints, masks, drawing, motions, expressions, pendulum physics and part switching done; rotation deformers done                                                                                                                    |
| 3   | Bridge wired into the player; lip-sync from audio; idle behaviours (blink, breathe) | All commands handled; lip-sync from audio or text; `src` loads `.anima` files; breathing and blinking done                                                                                                                                                  |
| 4   | Editor: open/save, mesh editing, deformers, parameters, merging models              | Done: open/save `.anima`, PSD import, undo, auto-rig from layers, rigging (keys, vertices, lattices, rotation, deformers), mesh editing (add, move, delete vertices, re-mesh), clipping masks, glue, expression, motion and physics editors, merging models |

Embedding: the player ships as a package or a single-file bundle, with a React wrapper and a demo
app, and as private package files (`npm run pack:private`) that your own apps install from disk;
see [embedding.md](embedding.md).

Body language: arm gestures (`wave`, `cheer`, `open_arms`, and arms in `shrug`, `bow` and `bounce`),
hands that drift while talking, and arm physics that sways on top of a gesture. The auto-rig gives
art with sleeves painted into the clothes real shoulders, elbows and wrists by cutting the arms out
and gluing the seams; see [authoring.md](authoring.md#arms-painted-into-the-clothes).

Snapshots: still portraits in any pose, framed on the face automatically; see
[embedding.md](embedding.md#5-snapshots-for-chat-portraits).

Live animation: expression strength, built-in gestures, conversational states with ambient
movement, and inline cues in streamed replies; see [embedding.md](embedding.md).

Companion apps: one `mood` property (or prop) shows the mood an app already tracks; the mouth
chatters while `talking` with no audio or text; cached per-mood portraits for chat stamps; animal
ears twitch and tails wag; see [embedding.md](embedding.md#mapping-an-apps-moods).

MCP: a server for assistants that run outside your app, with a stream-overlay mode in the demo;
see [mcp.md](mcp.md).

WebGPU: a second renderer backend, matching WebGL2 pixel for pixel; opt in with
`<vis-anima renderer="webgpu">` (or `auto`).

(Human-driven input such as face tracking is out of scope: avatars are driven by AI.)

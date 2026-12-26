# The `.anima` model format

Format version 1. Read and written by `readAnima` and `writeAnima` in `@vis-anima/core`
([anima-file.ts](../../packages/core/src/anima-file.ts)).

```ts
import { readAnima, writeAnima } from '@vis-anima/core';
const bytes = writeAnima(model, [pngBytes], { name: 'Lunaris', author: 'Me' });
const { model, textures, meta } = readAnima(bytes);
```

## Container

A `.anima` file is a ZIP archive:

| Entry            | Contents                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `meta.json`      | `{ "format": "vis-anima", "formatVersion": 1, "name"?, "author"?, "license"? }`                                                |
| `model.json`     | The `Model` object (see [model.ts](../../packages/core/src/model.ts) and [behaviour.ts](../../packages/core/src/behaviour.ts)) |
| `data.bin`       | Packed binary arrays referenced from `model.json`                                                                              |
| `textures/N.png` | Texture images in `Model.textures` order; `.jpg` and `.webp` are also allowed                                                  |

Textures are stored uncompressed inside the ZIP (they are already compressed images); the JSON and
binary data are deflated.

## Binary arrays

Every typed array in the model (vertex positions, UVs, triangle indices, lattice points) is written
to `data.bin` and replaced in `model.json` by a reference:

```json
{ "$bin": "f32", "offset": 1024, "length": 350 }
```

| `$bin` | Element                 | Size    |
| ------ | ----------------------- | ------- |
| `f32`  | 32-bit float            | 4 bytes |
| `u16`  | unsigned 16-bit integer | 2 bytes |
| `i32`  | signed 32-bit integer   | 4 bytes |
| `u8`   | byte                    | 1 byte  |

`offset` is in bytes and always a multiple of 4. Data is little-endian.

## What the model holds

- **Rig**: canvas, parameters, parts, warp and rotation deformers, art meshes. Shapes vary over
  parameters through keyform grids (one form per combination of parameter keys, first parameter
  varying fastest). Meshes are listed back to front.
- **Glue** (optional): seams held closed between two meshes. Each glue names its two meshes, its
  vertex pairs (`pairs`, flat `u16` indices: first mesh, second mesh), a meeting point per pair
  (`weights`, `f32`, 0 at the first mesh's vertex to 1 at the second's) and an `intensity` from 0
  to 1. After posing, each pair moves toward its meeting point by the intensity.
- **Behaviour** (all optional): expressions, motions (curves of linear, bezier, stepped and
  inverse-stepped segments; times in seconds), physics (pendulum chains with inputs and outputs),
  part switching groups, and parameter sets such as `EyeBlink` and `LipSync`.
- **Finished** (optional): ids of the meshes the author has marked as done in the editor. Progress
  only; players ignore it.
- **Texture paths** in `Model.textures` are paths inside the archive.

## Versions

`formatVersion` in `meta.json` is the data model version (`MODEL_FORMAT_VERSION`). Adding optional
fields does not change it; any change that older readers would misread does. Readers refuse files
with a newer version and say so, rather than guessing.

## Goals

- Open and documented: anyone can write a reader.
- Complete: holds the whole rig, with its behaviour and textures, in one file.
- Diff-friendly JSON for structure, binary only for bulk numeric data.

# Authoring: PSD import, auto-mesh and merging

`@vis-anima/authoring` builds and combines models. The Studio uses it for its
PSD import and merge menus; it works just as well in a worker, in Node or in a
test, because it only works on plain RGBA buffers and never touches the DOM.

```ts
import { importPsd, mergeModels, encodePng } from '@vis-anima/authoring';
```

In the Studio: **Import PSD…** opens a layered PSD as a new document, and **Merge…** merges a
`.anima` file into the open one (choose the id prefix, how shared parameters and
parts are handled, and where it goes on the canvas). Both start a new undo history, because
textures change too; save first if you may want the old version.

## Pixels

Every function takes and returns `RgbaImage` objects: `{ width, height, data }`
with 8-bit straight-alpha RGBA bytes, rows top to bottom. Turning one into a
file is up to the caller through an `ImageEncoder`, `(image) => Uint8Array`
(or a promise of one):

- `encodePng` is a dependency-free PNG encoder. By default it stores the pixels
  uncompressed; pass `{ zlib }` (for example Node's `zlib.deflateSync`) for small
  files.
- In a browser, put the pixels on an `OffscreenCanvas` and call `convertToBlob`.

## PSD import

```ts
const { model, textures, warnings } = await importPsd(psdBytes, {
  encode: (image) => encodePng(image, { zlib: deflateSync }),
  pixelsPerUnit: 1, // document pixels per model unit
  mesh: { spacing: 24 }, // auto-mesh density, see below
  atlas: { maxSize: 2048, padding: 4 },
});
// textures[i].path is model.textures[i]; textures[i].data is the encoded file.
```

What becomes what:

| PSD                          | Model                                                                       |
| ---------------------------- | --------------------------------------------------------------------------- |
| Group                        | Part (nested groups nest parts). Group opacity is the part opacity.         |
| Pixel layer                  | Art mesh, auto-meshed from its alpha, textured from the atlas.              |
| Layer order                  | `model.meshes` order and draw order, bottom layer first.                    |
| Hidden layer or group        | Meshes with `visible: false` (or left out with `skipHidden`).               |
| Layer opacity × fill opacity | Mesh opacity.                                                               |
| Clipping layer               | Mesh masked by the nearest unclipped layer below it.                        |
| Layer mask                   | Multiplied into the layer's alpha before meshing.                           |
| Blend mode                   | `normal`, `multiply` or `additive`; others are approximated with a warning. |

The model's origin is the document centre and y points down. No deformers or
parameters are created; rigging starts from here, by hand or with the auto-rig below.

The import runs in two steps you can also call separately:

- `decodePsd(bytes)` reads the file into a `LayerDocument`: a tree of
  `ImageLayer` and `GroupLayer` objects with RGBA pixels.
- `layersToModel(doc, options)` turns any such tree into a model. The Studio
  can call it with layers it already holds in memory.

`decodePsd` installs pixel hooks into the `ag-psd` decoder so that it produces
plain buffers instead of canvases (`installPsdPixelHooks`).

## Auto-rig (Studio)

**Auto-rig…** in the Studio builds a complete starting rig from a model's
layers, as one undoable step, so a freshly imported PSD can blink, look
around, talk and show expressions straight away. Refine any key afterwards.

First it shows every mesh with a role, guessed from layer and group names
(English and common Japanese names, such as `Iris L`, `bangs`, `口`) and, for
unnamed layers, from position: the large mesh in the upper half with the most
other meshes on it is the face. Hover a row to see the mesh on the canvas.

| Role                      | What it gets                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Face                      | Turns with the head; the chin drops a little as the mouth opens. At least one mesh must be the face.                                                                                                                                                                                                                                                                                     |
| Head detail               | Hats, horns: turn with the head, a little more than the face.                                                                                                                                                                                                                                                                                                                            |
| Nose                      | Sticks out, so it turns the most, slightly more than the eyes.                                                                                                                                                                                                                                                                                                                           |
| Ear                       | At the side of the head: turns with the face outline.                                                                                                                                                                                                                                                                                                                                    |
| Blush                     | Hidden until `ParamCheek` (or the `happy` and `embarrassed` expressions); rises a little with a smile.                                                                                                                                                                                                                                                                                   |
| Glasses                   | Glasses, goggles, monocle: turn with the eyes, so the lenses stay on them.                                                                                                                                                                                                                                                                                                               |
| Tears                     | Hidden until `ParamTear` (or `crying`): they run down from where they start.                                                                                                                                                                                                                                                                                                             |
| Sweat drop                | Hidden until `ParamSweat` (`nervous`, `embarrassed`): slides in from above.                                                                                                                                                                                                                                                                                                              |
| Anger mark                | Hidden until `ParamAnger` (`angry`): pops in.                                                                                                                                                                                                                                                                                                                                            |
| Eye white                 | Fades out as the eye closes.                                                                                                                                                                                                                                                                                                                                                             |
| Iris                      | Follows `ParamEyeBallX` and `ParamEyeBallY`, clipped to the eye white; fades out as the eye closes. It narrows looking to the side, highlights follow the gaze only part of the way, and `ParamEyeBallForm` grows (+1) or shrinks (-1) it.                                                                                                                                               |
| Eyelid                    | Lashes and outline: close to a line (`ParamEyeLOpen`), smile (`EyeLSmile`); open wide above 1. The upper lid follows the gaze up and down. A whole eye painted on one layer takes this role and closes the same way.                                                                                                                                                                     |
| Closed eye                | A drawn closed eye: takes over from the open eye in the last quarter, one of the two always solid so a blink never looks washed out; `EyeLSmile` turns its curve over into a happy ^.                                                                                                                                                                                                    |
| Brow                      | `ParamBrowLY` (up and down) and `ParamBrowLAngle` (+1 raises the inner end), `ParamBrowLX` (+1 draws it towards the middle of the face, a knit) and `ParamBrowLForm` (+1 arches it, -1 flattens it); dips a little as its eye closes.                                                                                                                                                    |
| Mouth                     | `ParamMouthForm` (smile and frown; a smile also widens it) and `ParamMouthOpenY`. A mouth painted open (an open outline around its inside layer) is taken as fully open: closed, it folds up onto its upper lip and the inside fades.                                                                                                                                                    |
| Mouth inside              | Grows down from the lips and fades in as the mouth opens. Layers named teeth hang from the upper lip and the tongue (or lower teeth) sits at the bottom, both clipped to the rest of the inside.                                                                                                                                                                                         |
| Open mouth                | A drawn open mouth: grows from the lip line and replaces the closed mouth.                                                                                                                                                                                                                                                                                                               |
| Front, side and back hair | Turn with the head (back hair the other way) and swing with physics.                                                                                                                                                                                                                                                                                                                     |
| Hair shadow               | The bangs' shadow on the face: turns with the front hair, without swinging.                                                                                                                                                                                                                                                                                                              |
| Chin shadow               | The shadow under the chin: moves with the face and drops with the jaw.                                                                                                                                                                                                                                                                                                                   |
| Head accessory            | Ribbons, earrings, hair clips: hang from the top and swing (`ParamHeadSway`).                                                                                                                                                                                                                                                                                                            |
| Ears and ahoge            | Animal ears, ahoge, antennae: stand up and sway from their base (`ParamHeadUpright`). Animal ears also twitch outwards (`ParamEarL`, `ParamEarR`), which the player does now and then by itself, and droop or prick up with `ParamEarForm` (-1 to 1), which the expressions use: down when sad or scared, up when curious or surprised.                                                  |
| Neck                      | Its top follows the chin as the head turns (sideways only halfway, since a neck twists more than it leans) and bends with a tilt of the head; its base stays with the body.                                                                                                                                                                                                              |
| Body accessory            | Skirt, cape, tie, necklace, scarf: hang from the top and swing with the body (`ParamBodySway`). Ribbons and bows below the chin count as body accessories.                                                                                                                                                                                                                               |
| Tail                      | Swings about the end nearest the body (`ParamTail`), with its own pendulum. The pendulum also follows `ParamTailWag`, which the player's `wag` gesture moves.                                                                                                                                                                                                                            |
| Body                      | `ParamBodyAngleX`, `Y`, `Z` and `ParamShoulderY` (a shrug that lifts the shoulders, arms and head); carries the head. Without legs the bottom edge stays on the frame and the tilt bends the torso above it. `ParamBreath` is a key on the body meshes' own vertices: the chest rises and widens a little, fading out at the neck, shoulders and waist, so the head and arms stay still. |
| Arm                       | Arms, sleeves, hands: `ParamArmLA`, `ParamArmRA` swing them out from the shoulder; a forearm drawn apart bends at the elbow (`ParamForearmL`, `ParamForearmR`), and a hand at the wrist (`ParamHandL`, `ParamHandR`). An arm drawn in one piece is cut at the elbow and the wrist (see below).                                                                                           |
| Legs                      | Legs, feet, shoes, trousers, socks: stay planted. The body turns, leans and tilts from the hips above them, and the tops of the legs follow the hips' tilt so no gap opens at the seam.                                                                                                                                                                                                  |
| Ignore                    | Left exactly as it is. Guessed for guides, sketches and backgrounds, by name or because the layer fills the canvas.                                                                                                                                                                                                                                                                      |

Anything worth checking, such as a missing role, is listed as notes at the
bottom of the Build panel after rigging.

Sides follow the screen: the `L` eye and brow are the ones on the left of the
canvas. A layer holding both eyes (or both brows, eyelids or hands) as
separate shapes is split into a left and a right mesh (`… L`, `… R`), so each
side moves on its own. The auto-rig warns when a layer is drawn across both
eyes as one shape, since it cannot blink or move one side without the other,
and when a paired feature is only found on one side.

### Arms drawn in one piece

A layer holding a whole arm, shoulder to fingertips (a sleeve with its hand,
say), is cut into an upper arm, a forearm and a hand, so the elbow and the
wrist bend. The joints are found along the arm's middle, 45% and 78% of the
way from the shoulder to the fingertips, and cut straight across; the seams
are glued shut. The pieces are named after the layer ("… upper arm",
"… forearm", "… hand"), so running the auto-rig again rigs them as they are.
A short layer (a hand alone) and arms already drawn in pieces are left as
they are.

### Arms painted into the clothes

Art often has the sleeves painted into the body or clothes layer, with only
the hands on a layer of their own. When a side's arm layers are only a hand,
well below the shoulder, and the body art runs from the shoulder down to it,
the auto-rig cuts the arm out of the body:

- The shoulder is found from the body's outline just below the neck, the
  wrist from the hand, and the elbow halfway between.
- The cut runs from the shoulder over the shoulder cap and down through the
  gap between the sleeve and the body (scanning inwards from the arm, so a
  slit in a skirt is not mistaken for it). Triangles on the line are split,
  so the cut is straight and the picture is unchanged.
- What bulges past the line without being the sleeve (a full skirt) stays
  with the body, and stray paint high up on the hand's layer stays with the
  body or upper arm it lies on.
- The sleeve becomes two meshes, `… Arm L` and `… Forearm L`, on the usual
  `Arm`, `Forearm` and `Hand` rotations, so the arm swings at the shoulder,
  bends at the elbow and the hand turns at the wrist.
- The body beside the armpit bends with the arm (keyforms on `ParamArmLA`
  and `ParamArmRA`): fully at the cut near the shoulder, fading inwards and
  further down, where the sleeve hangs free. The cuts at the shoulder and the
  elbow are glued, so the seams stay closed.

Everything it makes is ordinary rig data: move the cut by editing the
meshes, tune the glue in the Glue section, or refine the body's keys.
Arms drawn on their own layers are rigged as drawn. With a mouth-inside layer the lips keep their shape and the inside
opens below them; without one, the lower half of the mouth is pulled down.
Layers named like `eye closed L` or `mouth open` are picked up as drawn
alternatives: the open eye still closes as it fades, so blinks look smooth,
and the drawn open mouth grows to its full size by `ParamMouthOpenY` 1.
`ParamEyeLOpen` and `ParamEyeROpen` run from 0 to 2: 1 is the eye as drawn,
and above 1 the upper lid lifts and the lower lid drops a little while the
iris shrinks slightly, for surprise. Blinks still close from wherever the eye
is, and the `surprised` expression and gestures such as `double_take` use it.

The range above 1 is an extension: the usual convention for these ids is 0
to 1. Nothing changes below 1, so motions and expressions written for the
usual range behave the same, and models imported with a 0 to 1 eye keep it
(re-running the auto-rig widens it). Tools that expect the usual range
clamp values above 1, so those models simply never open wide.

What is built:

- **Parameters** with the standard ids and ranges, in the standard order,
  listed in groups (Head, Body, Arms, Eyes, Brows, Mouth, Hair, Accessories,
  Effects) that the Parameters panel shows as collapsible sections. Existing
  parameters with the same ids are reused, keeping any group they had.
- **Deformers**: `Body Z` (rotation) > `Body` (warp) > `Head` (rotation about
  the chin) > one warp per head layer (`Hair Back`, `Face`, `Head Details`,
  `Hair Side`, `Features`, `Nose`, `Hair Front`) > a warp per eye, iris, eyeball,
  brow and the mouth, and a `… Sway` warp per hair layer. Each arm gets a
  rotation about its shoulder inside `Body`, with a `Forearm` rotation about
  the elbow inside it when the forearm is its own layer (named forearm, lower
  arm, elbow or 前腕; the rest of the arm is the upper arm) and a `Hand`
  rotation about the wrist inside that when the hand is its own layer (named
  hand, glove, fist or 手, or in a group so named). The neck gets a `Neck`
  warp whose top follows the chin, and the legs a `Legs` warp outside `Body`,
  so the body pivots at the hips rather than the feet.
- **Arm range**: the first half of each arm parameter's range is gentle (2°
  a unit at the shoulder, 3° at the elbow and wrist), so hands that drift
  while talking stay small. From 5 to 10 the arm keeps going, up to 95° out
  from the shoulder and 55° more at the elbow, far enough to raise a hand
  above the head for a wave or a cheer. Inwards (below 0) stays gentle.
- **Head turn**: each head layer moves as if drawn on a turning cylinder, at
  its own depth: the nose most, then the features, the face outline and
  ears less, back hair the other
  way. That gives parallax without a 3D model.
- **Physics**: a pendulum per hair layer, for head accessories and for
  ears and ahoge (a short, springy one), pushed by
  the head and body angles, and one per arm, forearm, hand and for body
  accessories, pushed by the body. The arm pendulums are additive: their
  sway goes on top of the arm's animated pose, so a wave keeps its raised arm. Forearms hang on a longer pendulum than the
  arms and hands on a longer one still, so each trails the one above. Pendulums scale with the art: long hair or a long
  skirt swings more slowly than short. Hair, accessories and the tail are set
  so that talking and nodding swing them freely without holding them at their
  limit; the follow-through sliders make them calmer or wilder.
  Hair drawn as several layers is split into up to three groups from left to
  right (`ParamHairFront`, `ParamHairFront2`, `ParamHairFront3`, and the same
  for side and back hair), each on a slightly longer pendulum, so strands
  sway out of step instead of as one block.
- **Parameter sets**: `EyeBlink` and `LipSync`, so the player blinks and
  lip-syncs.
- **Expressions**: `happy`, `sad`, `angry`, `surprised`, `smug`,
  `embarrassed`, `confused` (one brow up, one down), `sleepy`, `excited`,
  `wink` (the screen-right eye), `laughing` (eyes shut in happy
  arcs), `pout`, `determined`, `nervous`, `concerned`, `curious` (with a
  head tilt), `focused`, `scared`, `bored` and, when the art has tears,
  `crying`. The `sad`, `embarrassed`, `confused` and `nervous` faces also
  slump or shrug the shoulders; `angry`, `sad` and `determined` knit the
  brows, and `surprised` and `nervous` shrink the irises while `excited`
  grows them. They are the faces an assistant can ask
  for with cues such as `[wink]`, so a freshly rigged model starts with a
  useful vocabulary.

Meshes that already have deformers or keys are frozen in their rest pose
first, and deformers left empty are removed, so the auto-rig can also replace
an earlier rig. Its own pendulums from an earlier run (ids like
`PhysicsHairFront`) are rebuilt, while pendulums you made are kept, and
parameters the earlier rig used that nothing refers to any more are removed.
Built-in expressions still as the auto-rig made them are rebuilt for the new
rig (or removed when the art no longer has what they need, such as `crying`
without tears); an expression with a standard name that you have changed,
including its fade times, is kept as it is. The result is only as expressive as the art is layered: a
face drawn as one layer can turn, but not blink or talk.

## The Studio's modes

The character stands in the middle, with a panel on each side and three
modes below:

- **Build** lists the character's parts by plain name, whatever the layers
  are called. Click a part in the list or on the character to see the
  sliders that move it. Shift-click adds another part. _Needs a layer_ marks
  eyes or a mouth the art has no separate layer for.
  Every part starts as light. _Mark finished_ turns it to paint and lights
  its arc of the ring; with nothing selected, it does so for the whole
  character. This is saved in the file, only to show what is left to do.
- **Animate** has every move the character can do, and its expressions, as
  pictures to click: its own motions first, then the built-in gestures it has the
  parts for. A move plays on top of the pose with physics, the ring filling as it
  goes, and the pose comes back afterwards. An expression stays on until another
  is chosen. **Follow-through** sets how hair, a tail and arms trail behind:
  from still to wild, and from springy to drifting. Letting go of a slider swings
  that part to show the change. **Points and keys** has motions on a timeline,
  expressions value by value, the physics chains, and every slider.
- **Perform** shows the character live, the way an app embedding it will. It
  looks at the mouse and says what is typed, with any `[cues]` in it; a line
  without cues gets a gesture that fits its words (a wave for "hello"), which is
  the Studio's doing and not the player's. **Moods and moves** opens a panel
  with the same pictures, and, for app makers, moods, still pictures and the
  commands sent.

The swing slider sets the output `scale` of a trail's physics chains against the
range of what they move, in steps that grow towards wild; softness sets the
`delay` of their particles. Chains that move one thing, such as strands of the
same hair, change together and keep their proportions.

In Build and Animate, drag the **rings** on the
character to pose it: the head, body and tail follow the direction of the
drag, and a hand is brought to the pointer by bending the shoulder and elbow.
Double-click a ring to put that part back, or use the arrow keys on a focused
ring. Rings appear once the rig has the standard parameters they move.

Sliders have plain names, such as _Head turn_ for the auto-rig's `Angle X`.
Points and keys shows the names in the file, which motions made elsewhere and
other tools use. A slider you rename keeps your name everywhere.

The wheel zooms, and dragging beside the character (or with the right or
middle button anywhere) pans. In Build, _Zoom in_ (or F) fills the space with
what is selected; _Fit view_ (or Home) brings the whole character back.

**Unsaved work is kept.** Two seconds after an edit the Studio stores a copy
inside the app, never over your file. If the Studio closes before you save, it
offers the work back at the next start: _Bring them back_ opens it as an unsaved
document, and Save then asks where to put it. _Later_ asks again next time.
Saving, or choosing to discard the changes, removes the copy.

**Points and keys**, under a part's sliders in Build, opens everything
behind them: meshes, deformers, keys, clipping and glue. While it is shown,
clicking the character selects single layers, dragging edits their shape,
and _Structure_ on the left lists every deformer and layer: by _what moves
what_, or by _layers_. A hollow diamond marks what has keys. Pointing at a row
shows it on the character, and a double-click zooms to it.

In Animate, points and keys has three tabs:

- **Motions**: _What moves_ lists a motion's sliders, with a diamond for each
  point. The timeline draws the chosen one, with the others faint behind it.
  Click to move the playhead, double-click (or _+ Point_) to add a point, and
  drag points or the squares that bend a curve. The arrows step from point to
  point, and Delete removes the selected one.
- **Expressions**: each slider an expression changes, and whether it adds to
  the pose, multiplies it or sets it exactly.
- **Physics**: for each chain, the sliders it is _pulled by_ and what _swings_
  with it. Its points, limits, and the gravity and wind are folded away below.

## Refining a rig (Studio)

In Build, open _Points and keys_. Select a mesh or deformer, set the
parameters onto a key (_Key_ says which one you are editing, and _Nearest
key_ goes to one from between them), and change its shape:

- **Points**: drag a vertex or lattice point, or drag a box to select several
  (Shift adds). Dragging any selected point moves them all.
- **Rotate and scale**: with two or more points selected, a box appears
  around them. Drag a corner to scale uniformly, a side to stretch one way,
  or the knob above it to rotate about the box's centre. Hold Shift to scale
  about the centre instead of the opposite side, and Ctrl to let a corner
  stretch each way separately.
- **Soft selection**: set _Neighbours follow_ under _Moving points_, and moving, rotating or
  scaling also pulls the unselected points within that distance, fading
  smoothly to nothing at its edge, so shapes bend instead of creasing.
  Points that will follow are tinted.
- **Mirror key**: copies the current key's shape, flipped left to right,
  onto the other side, which is guessed from the name (`Eye L` and `Eye R`,
  `brow_left`, `左`). The target gets the mirrored key: side parameters swap
  (`ParamEyeLOpen` becomes `ParamEyeROpen`) and horizontal ones take the
  opposite value (`ParamAngleX` 30 becomes -30). Choose _Itself_ to rig the
  head turned one way and mirror it onto the head turned the other way. The
  two sides need not have the same mesh: each target point takes the change
  of the source points nearest its mirror image. Rotation deformers get the
  opposite angle.

## Editing a mesh (Studio)

Select a mesh and press _Edit the mesh_ under _Mesh points_ in points and keys to
change its vertices and triangles rather than its shape at a key. The
picture never moves: edits happen over the art, and every key keeps its
shape. A vertex that is added or moved takes, in every keyform, the
position its spot of the art already had there; untouched vertices keep
their exact positions. The triangles are rebuilt each time (constrained
Delaunay, keeping the outline), so there is nothing to connect by hand.

- **Add**: click on the mesh to add an interior vertex. Click just outside
  it and the outline grows out to the new vertex, to cover more of the art.
- **Move**: drag vertices to slide them over the art, for example to put
  more of them along an eyelid or the corners of a mouth. A move that would
  make the outline cross itself, or carry an interior vertex outside it,
  stops at the last position that worked.
- **Delete**: select vertices and press Delete. An outline vertex is cut
  out, so the outline runs straight between its neighbours.
- **Rebuild from the art**: rebuild the whole mesh from its art at a chosen spacing
  (smaller is denser), as the PSD import does. Only pixels the mesh already
  covers are used, so neighbouring art in the texture atlas never leaks in.

Each edit is one undo step; Escape (with no points selected) leaves mesh
mode. The same operations are in `@vis-anima/authoring` for scripts:
`addMeshVertex`, `removeMeshVertices`, `moveMeshVertices`, `remeshArtMesh`
and the lower-level `resampleMesh`, all working on texture coordinates plus
the texture's size.

## Clipping masks (Studio)

A masked mesh is drawn only where its masks are drawn: an iris inside the
white of the eye, a blush or a hair shadow on the skin. The auto-rig sets
the usual ones; the _Clipping_ section of points and keys sets any others.

- **Add a mask**: pick a mesh from _Add a mask_, or select the mesh to
  clip, Shift-click its masks in the viewport or structure, and press _Clip
  to …_. A mesh can have several masks; it shows where any of them is drawn.
- **Invert**: draw the mesh only outside its masks instead, for example a
  shadow that must not fall on the eye.
- **Remove**: the × beside a mask. Clicking a mask's name selects it, and
  a mask's own Clipping section lists the meshes it clips.

The selected mesh's masks are outlined in yellow in the viewport, and the
structure marks clipped meshes with ✂ (hover it to see by what).

## Glue (Studio)

Glue holds the seam between two separately drawn meshes closed when they
move differently: a forearm at the elbow, a neck under the chin. After the
model is posed, each glued pair of vertices is pulled toward a meeting
point between them.

- **Glue two meshes**: select one, Shift-click the other, and press _Glue
  to …_ in the _Glue_ section of points and keys. Outline vertices of the two meshes
  closer than _Within (px)_ in the rest pose are paired, closest first.
  Interior vertices are never paired, so overlapping art is left alone.
- **Strength**: 1 holds the seam closed; 0.5 closes half the gap; 0 lets it
  open.
- **Meets at**: 0.5 meets halfway; 0 keeps the first mesh still and pulls
  only the second; 1 the other way round.
- **Re-pair** finds the pairs again, for example after editing either
  mesh; **Delete** removes the glue.

Glued pairs show as short green lines in the viewport when either mesh is
selected. Deleting vertices in mesh mode keeps the other pairs; re-meshing
finds the pairs again. Because pairs are pulled together in every pose,
including the rest pose, a wide _Within_ distance can nudge the art at
rest; keep it about as small as the gap you want closed.

## Auto-mesh

`autoMesh(image, options)` turns the opaque area of an image into a triangle
mesh, in the image's own pixel coordinates:

1. The alpha channel is thresholded (`alphaThreshold`, default 8) and the mask
   grown by `margin` pixels (default 2), so soft edges stay covered.
2. The outline is traced along pixel edges into closed loops: outer outlines
   and holes. Holes smaller than `minHoleArea` are filled.
3. Each loop is simplified (Douglas-Peucker, `tolerance`, default 1.5 pixels)
   and long edges are split at `maxEdgeLength`.
4. Interior points are added on a staggered grid every `spacing` pixels
   (default: a sixth of the larger side), so the mesh can bend smoothly.
5. A constrained Delaunay triangulation (`cdt2d`) keeps the outlines as edges
   and drops triangles outside them.

The mesh covers every opaque pixel and stays within about `margin` pixels of
the art. Map positions to an atlas with `atlasUvs(positions, placement, page)`.
`outlineImage` returns just the simplified loops.

## Texture atlases

`packRectangles(sizes, { maxSize, padding, powerOfTwo })` packs rectangles
with the MaxRects best-short-side-fit rule, opening new pages when one is full.
Rectangles never overlap and keep `padding` empty pixels between each other
and the page edges. `buildAtlas(images, options)` also draws the pages.

Keep the atlas padding above the mesh margin (the PSD importer enforces this),
so a mesh's border never samples a neighbour's pixels.

## Merging models

```ts
const result = mergeModels(
  { model: body, textures: bodyImages },
  { model: hat, textures: hatImages },
  { namespace: 'hat', parameters: 'unify-standard', placement: { x: 120, y: 0 } },
);
// result.model, result.textures (repacked), result.idMap, result.warnings
```

The first model is the base: its ids, canvas and settings are kept. From the
second model:

- **Ids** of parameters, parts, deformers and meshes become `namespace.id`
  (with a numeric suffix if that is taken). `result.idMap` lists every rename.
  All references follow: mesh parts, parent deformers, masks, keyform
  parameters, motion curves, expressions, physics inputs and outputs, part
  switching and parameter sets.
- **Parameters** both models share are unified by default (`parameters:
'unify'`): one parameter whose range covers both, with the base default.
  `'unify-standard'` unifies only the common standard parameter ids
  (`STANDARD_PARAMETER_IDS`, or your own `standardParameterIds`); `'separate'`
  unifies none.
- **Parts** with the same id stay separate by default; `parts: 'merge'` puts the
  second model's contents into the base model's part instead.
- Everything else from the second model goes under a new wrapper part named
  after the namespace (`wrapPart`, or `false` for none).
- **Placement**: positions are converted from the second canvas to the base
  canvas. By default a pixel stays at the same pixel position; `placement`
  moves (`x`, `y`, in base pixels) and scales it.
- **Draw order**: the second model's meshes come after (on top of) the base
  model's.
- **Behaviour**: expressions and motions are kept, renamed with the namespace
  when their names clash; parameter sets with the same name are combined.
- **Textures**: when both sources include their texture pixels, each mesh's
  region is cut out and all regions are packed into a new atlas, with the uvs
  rewritten. Without pixels the texture lists are simply concatenated.

`mergeModels` never modifies its inputs.

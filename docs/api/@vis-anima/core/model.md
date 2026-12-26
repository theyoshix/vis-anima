[Vis Anima API](../../README.md) / [@vis-anima/core](README.md) / model

# model

The in-memory data model for a Vis Anima puppet.

A model holds parts, art meshes, warp and rotation deformers, parameters
with keyforms, draw order and masks.

## Interfaces

### ArtMesh

Defined in: [packages/core/src/model.ts:85](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L85)

A textured triangle mesh: one drawable piece of artwork.

#### Properties

##### blendMode

```ts
blendMode: BlendMode;
```

Defined in: [packages/core/src/model.ts:103](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L103)

How the mesh is composited.

##### culling

```ts
culling: boolean;
```

Defined in: [packages/core/src/model.ts:109](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L109)

When true, back-facing triangles are not drawn.

##### id

```ts
id: string;
```

Defined in: [packages/core/src/model.ts:87](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L87)

Unique identifier.

##### indices

```ts
indices: Uint16Array;
```

Defined in: [packages/core/src/model.ts:101](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L101)

Triangle vertex indices, three per triangle.

##### invertMask

```ts
invertMask: boolean;
```

Defined in: [packages/core/src/model.ts:107](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L107)

When true, the mesh is drawn only outside its masks.

##### keyforms

```ts
keyforms: KeyformGrid<ArtMeshForm>;
```

Defined in: [packages/core/src/model.ts:111](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L111)

Shape, opacity and draw order over parameter space.

##### masks

```ts
masks: string[];
```

Defined in: [packages/core/src/model.ts:105](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L105)

Meshes whose combined shape clips this one. Empty for no clipping.

##### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:89](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L89)

Human-readable name.

##### parentDeformer

```ts
parentDeformer: string | null;
```

Defined in: [packages/core/src/model.ts:95](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L95)

Deformer that moves this mesh, or `null` to sit directly in canvas space.

##### part

```ts
part: string | null;
```

Defined in: [packages/core/src/model.ts:91](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L91)

The part this mesh belongs to, or `null` when it is not in a part.

##### texture

```ts
texture: number;
```

Defined in: [packages/core/src/model.ts:97](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L97)

Index into [Model.textures](#textures).

##### uvs

```ts
uvs: Float32Array;
```

Defined in: [packages/core/src/model.ts:99](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L99)

Texture coordinates as u, v pairs, one per vertex.

##### visible?

```ts
visible?: boolean;
```

Defined in: [packages/core/src/model.ts:93](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L93)

False when the mesh is hidden in the source file. Omitted means visible.

***

### ArtMeshForm

Defined in: [packages/core/src/model.ts:69](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L69)

Shape and appearance of an art mesh at one keyform.

#### Properties

##### color?

```ts
color?: KeyformColor;
```

Defined in: [packages/core/src/model.ts:81](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L81)

Colour tint. Omitted means no tint.

##### drawOrder

```ts
drawOrder: number;
```

Defined in: [packages/core/src/model.ts:79](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L79)

Draw order; higher values are drawn later (on top).

##### opacity

```ts
opacity: number;
```

Defined in: [packages/core/src/model.ts:77](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L77)

Opacity from 0 to 1.

##### positions

```ts
positions: Float32Array;
```

Defined in: [packages/core/src/model.ts:75](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L75)

Vertex positions as x, y pairs, in the parent's space: canvas units when
there is no parent deformer, 0 to 1 across the lattice under a warp
deformer, and local units under a rotation deformer.

***

### CanvasInfo

Defined in: [packages/core/src/model.ts:235](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L235)

Size and coordinate system of the model's canvas.

#### Properties

##### height

```ts
height: number;
```

Defined in: [packages/core/src/model.ts:239](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L239)

Canvas height in pixels.

##### originX

```ts
originX: number;
```

Defined in: [packages/core/src/model.ts:241](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L241)

Origin x in pixels from the left edge.

##### originY

```ts
originY: number;
```

Defined in: [packages/core/src/model.ts:243](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L243)

Origin y in pixels from the top edge.

##### pixelsPerUnit

```ts
pixelsPerUnit: number;
```

Defined in: [packages/core/src/model.ts:245](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L245)

Pixels per model unit.

##### width

```ts
width: number;
```

Defined in: [packages/core/src/model.ts:237](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L237)

Canvas width in pixels.

***

### Glue

Defined in: [packages/core/src/model.ts:215](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L215)

Glue: holds vertices of two meshes together, so a seam between separately
drawn pieces (a neck under a head, an arm at a shoulder) does not open
when they move differently. After posing, each glued pair of vertices is
pulled toward a meeting point between them.

#### Properties

##### id

```ts
id: string;
```

Defined in: [packages/core/src/model.ts:217](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L217)

Unique identifier.

##### intensity

```ts
intensity: number;
```

Defined in: [packages/core/src/model.ts:231](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L231)

How firmly the pairs are pulled together: 0 not at all, 1 fully closed.

##### meshes

```ts
meshes: [string, string];
```

Defined in: [packages/core/src/model.ts:221](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L221)

The two meshes.

##### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:219](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L219)

Human-readable name.

##### pairs

```ts
pairs: Uint16Array;
```

Defined in: [packages/core/src/model.ts:223](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L223)

Glued vertex pairs, flat: a vertex of the first mesh, then one of the second, and so on.

##### weights

```ts
weights: Float32Array;
```

Defined in: [packages/core/src/model.ts:229](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L229)

Where each pair meets, one value per pair from 0 to 1: 0 at the first
mesh's vertex (the second mesh gives way entirely), 0.5 halfway, 1 at
the second mesh's vertex.

***

### KeyformColor

Defined in: [packages/core/src/model.ts:42](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L42)

Colour tint applied at one keyform.

#### Properties

##### multiply

```ts
multiply: Rgb;
```

Defined in: [packages/core/src/model.ts:44](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L44)

Multiplied with the texture colour. `[1, 1, 1]` leaves it unchanged.

##### screen

```ts
screen: Rgb;
```

Defined in: [packages/core/src/model.ts:46](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L46)

Screen-blended over the texture colour. `[0, 0, 0]` leaves it unchanged.

***

### KeyformGrid

Defined in: [packages/core/src/model.ts:59](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L59)

A grid of keyforms over one or more parameters.

Each bound parameter has a sorted list of key values. There is one form for
every combination of keys, stored with the first parameter varying fastest.
For example, two parameters with 3 and 2 keys give 6 forms:
`[p0k0/p1k0, p0k1/p1k0, p0k2/p1k0, p0k0/p1k1, p0k1/p1k1, p0k2/p1k1]`.

A grid bound to no parameters holds exactly one form.

#### Type Parameters

##### TForm

`TForm`

#### Properties

##### forms

```ts
forms: TForm[];
```

Defined in: [packages/core/src/model.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L65)

The forms, one per key combination, first parameter varying fastest.

##### keys

```ts
keys: number[][];
```

Defined in: [packages/core/src/model.ts:63](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L63)

Sorted key values, one list per entry in `parameters`.

##### parameters

```ts
parameters: string[];
```

Defined in: [packages/core/src/model.ts:61](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L61)

Parameters this grid is bound to, in order.

***

### Model

Defined in: [packages/core/src/model.ts:249](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L249)

A complete puppet.

#### Properties

##### canvas

```ts
canvas: CanvasInfo;
```

Defined in: [packages/core/src/model.ts:253](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L253)

Canvas size and coordinate system.

##### deformers

```ts
deformers: Deformer[];
```

Defined in: [packages/core/src/model.ts:261](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L261)

All deformers.

##### expressions?

```ts
expressions?: Expression[];
```

Defined in: [packages/core/src/model.ts:268](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L268)

Named facial expressions.

##### finished?

```ts
finished?: string[];
```

Defined in: [packages/core/src/model.ts:283](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L283)

Meshes the author has marked as finished in the editor. Progress only:
it changes nothing about how the model looks or moves.

##### formatVersion

```ts
formatVersion: number;
```

Defined in: [packages/core/src/model.ts:251](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L251)

Version of the Vis Anima data model this object follows.

##### glue?

```ts
glue?: Glue[];
```

Defined in: [packages/core/src/model.ts:278](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L278)

Seams held closed between meshes.

##### meshes

```ts
meshes: ArtMesh[];
```

Defined in: [packages/core/src/model.ts:266](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L266)

All art meshes, listed back to front. Meshes with equal draw order are
drawn in this order.

##### motions?

```ts
motions?: Motion[];
```

Defined in: [packages/core/src/model.ts:270](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L270)

Body motions.

##### parameters

```ts
parameters: ParameterDef[];
```

Defined in: [packages/core/src/model.ts:257](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L257)

All parameters.

##### parameterSets?

```ts
parameterSets?: ParameterSet[];
```

Defined in: [packages/core/src/model.ts:276](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L276)

Parameters with a role, such as eye blink or lip sync.

##### parts

```ts
parts: Part[];
```

Defined in: [packages/core/src/model.ts:259](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L259)

All parts.

##### partSwitching?

```ts
partSwitching?: PartSwitching;
```

Defined in: [packages/core/src/model.ts:274](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L274)

Mutually exclusive part options.

##### physics?

```ts
physics?: PhysicsRig;
```

Defined in: [packages/core/src/model.ts:272](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L272)

Pendulum physics.

##### textures

```ts
textures: string[];
```

Defined in: [packages/core/src/model.ts:255](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L255)

Texture image paths, relative to the model file.

***

### ParameterDef

Defined in: [packages/core/src/model.ts:19](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L19)

A value the rig can be driven by, such as head angle or mouth openness.

#### Properties

##### decimalPlaces?

```ts
decimalPlaces?: number;
```

Defined in: [packages/core/src/model.ts:35](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L35)

Number of decimal places the editor shows for this parameter.

##### default

```ts
default: number;
```

Defined in: [packages/core/src/model.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L29)

Value used when nothing is driving the parameter.

##### group?

```ts
group?: string;
```

Defined in: [packages/core/src/model.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L33)

Optional editor group this parameter is listed under.

##### id

```ts
id: string;
```

Defined in: [packages/core/src/model.ts:21](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L21)

Stable identifier used by motions, expressions and the LLM bridge.

##### max

```ts
max: number;
```

Defined in: [packages/core/src/model.ts:27](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L27)

Highest allowed value.

##### min

```ts
min: number;
```

Defined in: [packages/core/src/model.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L25)

Lowest allowed value.

##### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:23](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L23)

Human-readable name shown in the editor.

##### repeat?

```ts
repeat?: boolean;
```

Defined in: [packages/core/src/model.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L31)

When true, values wrap around instead of clamping (useful for full rotations).

***

### Part

Defined in: [packages/core/src/model.ts:198](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L198)

A named group of meshes and deformers, such as "Left eye" or "Hair back".

#### Properties

##### id

```ts
id: string;
```

Defined in: [packages/core/src/model.ts:200](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L200)

Unique identifier.

##### keyforms

```ts
keyforms: KeyformGrid<PartForm>;
```

Defined in: [packages/core/src/model.ts:206](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L206)

Opacity and order over parameter space.

##### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:202](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L202)

Human-readable name.

##### parent

```ts
parent: string | null;
```

Defined in: [packages/core/src/model.ts:204](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L204)

Enclosing part, or `null` for a top-level part.

***

### PartForm

Defined in: [packages/core/src/model.ts:190](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L190)

Visibility of a part at one keyform.

#### Properties

##### drawOrder

```ts
drawOrder: number;
```

Defined in: [packages/core/src/model.ts:194](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L194)

Draw order of the part relative to its siblings.

##### opacity

```ts
opacity: number;
```

Defined in: [packages/core/src/model.ts:192](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L192)

Opacity multiplier for everything in the part.

***

### RotationDeformer

Defined in: [packages/core/src/model.ts:177](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L177)

Rotates, scales and flips its children around a pivot.

#### Extends

- `DeformerBase`

#### Properties

##### baseAngle

```ts
baseAngle: number;
```

Defined in: [packages/core/src/model.ts:181](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L181)

Angle the children were authored at, in degrees.

##### id

```ts
id: string;
```

Defined in: [packages/core/src/model.ts:147](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L147)

Unique identifier.

###### Inherited from

`DeformerBase.id`

##### keyforms

```ts
keyforms: KeyformGrid<RotationDeformerForm>;
```

Defined in: [packages/core/src/model.ts:183](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L183)

Transform over parameter space.

##### kind

```ts
kind: "rotation";
```

Defined in: [packages/core/src/model.ts:179](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L179)

Discriminator.

##### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:149](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L149)

Human-readable name.

###### Inherited from

`DeformerBase.name`

##### parentDeformer

```ts
parentDeformer: string | null;
```

Defined in: [packages/core/src/model.ts:155](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L155)

Deformer this one is nested inside, or `null` for canvas space.

###### Inherited from

`DeformerBase.parentDeformer`

##### part

```ts
part: string | null;
```

Defined in: [packages/core/src/model.ts:151](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L151)

The part this deformer belongs to, or `null` when it is not in a part.

###### Inherited from

`DeformerBase.part`

##### visible?

```ts
visible?: boolean;
```

Defined in: [packages/core/src/model.ts:153](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L153)

False when the deformer is hidden in the source file. Omitted means visible.

###### Inherited from

`DeformerBase.visible`

***

### RotationDeformerForm

Defined in: [packages/core/src/model.ts:125](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L125)

Transform of a rotation deformer at one keyform.

#### Properties

##### angle

```ts
angle: number;
```

Defined in: [packages/core/src/model.ts:131](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L131)

Rotation in degrees.

##### color?

```ts
color?: KeyformColor;
```

Defined in: [packages/core/src/model.ts:141](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L141)

Colour tint for everything beneath this deformer. Omitted means no tint.

##### flipX

```ts
flipX: boolean;
```

Defined in: [packages/core/src/model.ts:137](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L137)

Mirror horizontally.

##### flipY

```ts
flipY: boolean;
```

Defined in: [packages/core/src/model.ts:139](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L139)

Mirror vertically.

##### opacity

```ts
opacity: number;
```

Defined in: [packages/core/src/model.ts:135](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L135)

Opacity multiplier for everything beneath this deformer.

##### originX

```ts
originX: number;
```

Defined in: [packages/core/src/model.ts:127](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L127)

Pivot x in the parent's space.

##### originY

```ts
originY: number;
```

Defined in: [packages/core/src/model.ts:129](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L129)

Pivot y in the parent's space.

##### scale

```ts
scale: number;
```

Defined in: [packages/core/src/model.ts:133](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L133)

Uniform scale.

***

### WarpDeformer

Defined in: [packages/core/src/model.ts:159](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L159)

Bends its children with a grid lattice.

#### Extends

- `DeformerBase`

#### Properties

##### columns

```ts
columns: number;
```

Defined in: [packages/core/src/model.ts:165](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L165)

Number of lattice columns.

##### id

```ts
id: string;
```

Defined in: [packages/core/src/model.ts:147](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L147)

Unique identifier.

###### Inherited from

`DeformerBase.id`

##### keyforms

```ts
keyforms: KeyformGrid<WarpDeformerForm>;
```

Defined in: [packages/core/src/model.ts:173](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L173)

Lattice over parameter space.

##### kind

```ts
kind: "warp";
```

Defined in: [packages/core/src/model.ts:161](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L161)

Discriminator.

##### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:149](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L149)

Human-readable name.

###### Inherited from

`DeformerBase.name`

##### parentDeformer

```ts
parentDeformer: string | null;
```

Defined in: [packages/core/src/model.ts:155](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L155)

Deformer this one is nested inside, or `null` for canvas space.

###### Inherited from

`DeformerBase.parentDeformer`

##### part

```ts
part: string | null;
```

Defined in: [packages/core/src/model.ts:151](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L151)

The part this deformer belongs to, or `null` when it is not in a part.

###### Inherited from

`DeformerBase.part`

##### quadTransform?

```ts
quadTransform?: boolean;
```

Defined in: [packages/core/src/model.ts:171](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L171)

Interpolation-mode flag carried over from imported files. Believed to
select whole-cell (quad) interpolation instead of splitting each lattice
cell into two triangles; to be confirmed when the warp deformer is built.

##### rows

```ts
rows: number;
```

Defined in: [packages/core/src/model.ts:163](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L163)

Number of lattice rows.

##### visible?

```ts
visible?: boolean;
```

Defined in: [packages/core/src/model.ts:153](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L153)

False when the deformer is hidden in the source file. Omitted means visible.

###### Inherited from

`DeformerBase.visible`

***

### WarpDeformerForm

Defined in: [packages/core/src/model.ts:115](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L115)

Control-point lattice of a warp deformer at one keyform.

#### Properties

##### color?

```ts
color?: KeyformColor;
```

Defined in: [packages/core/src/model.ts:121](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L121)

Colour tint for everything beneath this deformer. Omitted means no tint.

##### opacity

```ts
opacity: number;
```

Defined in: [packages/core/src/model.ts:119](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L119)

Opacity multiplier for everything beneath this deformer.

##### points

```ts
points: Float32Array;
```

Defined in: [packages/core/src/model.ts:117](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L117)

Lattice control points as x, y pairs, `(rows + 1) * (columns + 1)` of them.

## Type Aliases

### BlendMode

```ts
type BlendMode = "normal" | "additive" | "multiply";
```

Defined in: [packages/core/src/model.ts:16](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L16)

How a mesh is composited onto the layers below it.

***

### Deformer

```ts
type Deformer = WarpDeformer | RotationDeformer;
```

Defined in: [packages/core/src/model.ts:187](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L187)

Any deformer.

***

### Id

```ts
type Id = string;
```

Defined in: [packages/core/src/model.ts:13](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L13)

Identifier for any object in a model. Unique within its kind.

***

### Rgb

```ts
type Rgb = [r: number, g: number, b: number];
```

Defined in: [packages/core/src/model.ts:39](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L39)

A red, green, blue triple, each from 0 to 1.

## Variables

### MODEL\_FORMAT\_VERSION

```ts
const MODEL_FORMAT_VERSION: 1 = 1;
```

Defined in: [packages/core/src/model.ts:287](https://github.com/theyoshix/vis-anima/blob/main/packages/core/src/model.ts#L287)

Current version of the data model. Bumped on breaking changes.

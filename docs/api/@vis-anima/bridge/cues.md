[Vis Anima API](../../README.md) / [@vis-anima/bridge](README.md) / cues

# cues

Inline cues: short tags such as `[happy]`, `[smug:0.4]`, `[nod]` or
`[look:left]` that an LLM writes inside its reply to act while it talks.

Tool calls are good for deliberate actions, but they arrive before or after
the text. Cues sit at the exact point in the sentence where the face should
change, so they can fire as that part is spoken. [CueParser](#cueparser) strips
them from a streamed reply and says where each one was; unknown bracketed
text (such as `[sic]` or a markdown link) stays in the text.

## Classes

### CueParser

Defined in: [packages/bridge/src/cues.ts:132](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L132)

Takes cues out of a reply as it streams in.

Feed each chunk to [CueParser.push](#push) and show or speak the text it
returns; call [CueParser.end](#end) when the reply is complete. A cue split
across chunks is held back until its closing bracket arrives. Spacing is
tidied so `Hi [happy] there` becomes `Hi there` and `Oh [nod].` becomes `Oh.`.

#### Constructors

##### Constructor

```ts
new CueParser(abilities): CueParser;
```

Defined in: [packages/bridge/src/cues.ts:148](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L148)

Creates a parser for one reply.

###### Parameters

###### abilities

[`ModelAbilities`](tools.md#modelabilities)

The model's expression and motion names.

###### Returns

[`CueParser`](#cueparser)

#### Methods

##### end()

```ts
end(): CueChunk;
```

Defined in: [packages/bridge/src/cues.ts:194](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L194)

Finishes the reply, releasing anything held back.

###### Returns

[`CueChunk`](#cuechunk)

The remaining text; it never contains cues.

##### push()

```ts
push(chunk): CueChunk;
```

Defined in: [packages/bridge/src/cues.ts:158](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L158)

Adds the next piece of the reply.

###### Parameters

###### chunk

`string`

New text.

###### Returns

[`CueChunk`](#cuechunk)

The cleaned text that is ready, and the cues in it.

## Interfaces

### CueChunk

Defined in: [packages/bridge/src/cues.ts:40](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L40)

Cleaned text and the cues taken out of it.

#### Properties

##### cues

```ts
cues: PlacedCue[];
```

Defined in: [packages/bridge/src/cues.ts:44](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L44)

The cues, in order.

##### text

```ts
text: string;
```

Defined in: [packages/bridge/src/cues.ts:42](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L42)

Text with the cues removed.

***

### PlacedCue

Defined in: [packages/bridge/src/cues.ts:32](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L32)

A cue found in the text.

#### Properties

##### command

```ts
command: BridgeCommand;
```

Defined in: [packages/bridge/src/cues.ts:36](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L36)

What to do.

##### offset

```ts
offset: number;
```

Defined in: [packages/bridge/src/cues.ts:34](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L34)

Position in the cleaned text (UTF-16 units from the start of the whole reply) where it was.

## Variables

### LOOK\_DIRECTIONS

```ts
const LOOK_DIRECTIONS: Readonly<Record<string, readonly [number, number]>>;
```

Defined in: [packages/bridge/src/cues.ts:21](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L21)

Named directions for `[look:…]` cues, as `look_at` coordinates.

***

### MAX\_CUE\_LENGTH

```ts
const MAX_CUE_LENGTH: 40 = 40;
```

Defined in: [packages/bridge/src/cues.ts:18](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L18)

Longest cue body (the text between the brackets) the parser looks for.

## Functions

### cueCommand()

```ts
function cueCommand(body, abilities): BridgeCommand | null;
```

Defined in: [packages/bridge/src/cues.ts:67](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L67)

Turns the text between brackets into a command, if it is a cue.

Recognised, ignoring case:
- `neutral`, or an expression name, optionally with a strength: `happy:0.5`
  or `a bit happy`;
- a motion name or built-in gesture: `nod`, `wave`;
- `look:left` (also `right`, `up`, `down`, `ahead`, `you`, `away`) or `look:0.5,-0.2`,
  or written out: `looks away`, `glancing left`, `looks at you`.

Expressions win over motions of the same name. A name the model has no
expression or motion for falls back to a synonym expression (`worried` to
`concerned` or `sad`), see `EXPRESSION_SYNONYMS`. A leading word such as
`a bit` or `very` sets the strength (`[a bit sad]`), and words such as
`calm` mean `neutral` when the model has no expression so named.

#### Parameters

##### body

`string`

The text inside the brackets.

##### abilities

[`ModelAbilities`](tools.md#modelabilities)

The model's expression and motion names.

#### Returns

[`BridgeCommand`](commands.md#bridgecommand) \| `null`

The command, or null when this is ordinary text.

***

### cueInstructions()

```ts
function cueInstructions(abilities): string;
```

Defined in: [packages/bridge/src/cues.ts:247](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L247)

Writes the part of a system prompt that teaches an LLM the cues this model
understands. Add it to the character's instructions.

#### Parameters

##### abilities

[`ModelAbilities`](tools.md#modelabilities)

The model's expression and motion names.

#### Returns

`string`

Plain text instructions.

***

### extractCues()

```ts
function extractCues(text, abilities): CueChunk;
```

Defined in: [packages/bridge/src/cues.ts:233](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L233)

Takes the cues out of a complete reply.

#### Parameters

##### text

`string`

The reply.

##### abilities

[`ModelAbilities`](tools.md#modelabilities)

The model's expression and motion names.

#### Returns

[`CueChunk`](#cuechunk)

The cleaned text and its cues.

***

### lookCue()

```ts
function lookCue(arg): LookAtCommand | null;
```

Defined in: [packages/bridge/src/cues.ts:114](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/cues.ts#L114)

Reads the argument of a `[look:…]` cue.

#### Parameters

##### arg

`string`

A direction name or `x,y`.

#### Returns

[`LookAtCommand`](commands.md#lookatcommand) \| `null`

The command, or null when it is not understood.

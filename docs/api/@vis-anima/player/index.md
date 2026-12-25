[Vis Anima API](../../README.md) / [@vis-anima/player](README.md) / index

# index

`@vis-anima/player`: the package other apps embed to show an avatar.

```ts
import { defineVisAnimaElement } from '@vis-anima/player';
defineVisAnimaElement();
const avatar = document.querySelector('vis-anima')!;
await avatar.setModel(model, ['texture_00.png']);
avatar.send({ type: 'look_at', x: 0.5, y: 0 });
```

## Classes

### AnimaFormatError

Defined in: packages/core/dist/anima-file.d.ts:30

Thrown when a file is not a readable `.anima` file.

#### Extends

- `Error`

#### Constructors

##### Constructor

```ts
new AnimaFormatError(message): AnimaFormatError;
```

Defined in: packages/core/dist/anima-file.d.ts:36

Creates the error.

###### Parameters

###### message

`string`

What was wrong with the file.

###### Returns

[`AnimaFormatError`](#animaformaterror)

###### Overrides

`Error.constructor`

#### Properties

##### cause?

```ts
cause?: unknown;
```

Defined in: node\_modules/typescript/lib/lib.es2022.error.d.ts:24

###### Inherited from

`Error.cause`

##### message

```ts
message: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1075

###### Inherited from

`Error.message`

##### name

```ts
name: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1074

###### Inherited from

`Error.name`

##### stack?

```ts
stack?: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1076

###### Inherited from

`Error.stack`

***

### BridgeCommandError

Defined in: packages/bridge/dist/commands.d.ts:142

Thrown when input cannot be turned into a valid command.

#### Extends

- `Error`

#### Constructors

##### Constructor

```ts
new BridgeCommandError(message): BridgeCommandError;
```

Defined in: packages/bridge/dist/commands.d.ts:148

Creates the error.

###### Parameters

###### message

`string`

What was wrong with the input.

###### Returns

[`BridgeCommandError`](#bridgecommanderror)

###### Overrides

`Error.constructor`

#### Properties

##### cause?

```ts
cause?: unknown;
```

Defined in: node\_modules/typescript/lib/lib.es2022.error.d.ts:24

###### Inherited from

`Error.cause`

##### message

```ts
message: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1075

###### Inherited from

`Error.message`

##### name

```ts
name: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1074

###### Inherited from

`Error.name`

##### stack?

```ts
stack?: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1076

###### Inherited from

`Error.stack`

***

### CueParser

Defined in: packages/bridge/dist/cues.d.ts:69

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

Defined in: packages/bridge/dist/cues.d.ts:76

Creates a parser for one reply.

###### Parameters

###### abilities

[`ModelAbilities`](#modelabilities)

The model's expression and motion names.

###### Returns

[`CueParser`](#cueparser)

#### Methods

##### end()

```ts
end(): CueChunk;
```

Defined in: packages/bridge/dist/cues.d.ts:89

Finishes the reply, releasing anything held back.

###### Returns

[`CueChunk`](#cuechunk)

The remaining text; it never contains cues.

##### push()

```ts
push(chunk): CueChunk;
```

Defined in: packages/bridge/dist/cues.d.ts:83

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

Defined in: packages/bridge/dist/cues.d.ts:27

Cleaned text and the cues taken out of it.

#### Properties

##### cues

```ts
cues: PlacedCue[];
```

Defined in: packages/bridge/dist/cues.d.ts:31

The cues, in order.

##### text

```ts
text: string;
```

Defined in: packages/bridge/dist/cues.d.ts:29

Text with the cues removed.

***

### ModelAbilities

Defined in: packages/bridge/dist/tools.d.ts:26

What a particular model can do, for [toolsForModel](#toolsformodel).

#### Properties

##### expressions?

```ts
expressions?: readonly string[];
```

Defined in: packages/bridge/dist/tools.d.ts:28

Expression names the model has.

##### motions?

```ts
motions?: readonly string[];
```

Defined in: packages/bridge/dist/tools.d.ts:30

Motion names the model has.

##### parameters?

```ts
parameters?: readonly string[];
```

Defined in: packages/bridge/dist/tools.d.ts:35

Parameter ids the model has. When given, built-in gestures that need
parameters the model lacks (a tail wag without a tail) are not offered.

***

### PlacedCue

Defined in: packages/bridge/dist/cues.d.ts:20

A cue found in the text.

#### Properties

##### command

```ts
command: BridgeCommand;
```

Defined in: packages/bridge/dist/cues.d.ts:24

What to do.

##### offset

```ts
offset: number;
```

Defined in: packages/bridge/dist/cues.d.ts:22

Position in the cleaned text (UTF-16 units from the start of the whole reply) where it was.

***

### Region

Defined in: packages/core/dist/framing.d.ts:15

A rectangle in model units; y grows downwards, like posed positions.

#### Properties

##### height

```ts
height: number;
```

Defined in: packages/core/dist/framing.d.ts:23

Height.

##### width

```ts
width: number;
```

Defined in: packages/core/dist/framing.d.ts:21

Width.

##### x

```ts
x: number;
```

Defined in: packages/core/dist/framing.d.ts:17

Left edge.

##### y

```ts
y: number;
```

Defined in: packages/core/dist/framing.d.ts:19

Top edge.

***

### ToolDefinition

Defined in: packages/bridge/dist/tools.d.ts:12

A provider-neutral tool definition.

#### Properties

##### description

```ts
description: string;
```

Defined in: packages/bridge/dist/tools.d.ts:16

What the tool does, written for the model.

##### inputSchema

```ts
inputSchema: Record<string, unknown>;
```

Defined in: packages/bridge/dist/tools.d.ts:18

JSON Schema for the tool's arguments.

##### name

```ts
name: 
  | "set_parameters"
  | "set_expression"
  | "play_motion"
  | "look_at"
  | "set_mouth"
  | "set_state";
```

Defined in: packages/bridge/dist/tools.d.ts:14

Tool name; equal to the command type it produces.

## Type Aliases

### AvatarState

```ts
type AvatarState = "idle" | "listening" | "thinking" | "talking";
```

Defined in: packages/bridge/dist/commands.d.ts:63

What the avatar is doing in the conversation. Usually set by the app, not
the LLM: `thinking` while waiting for a reply, `talking` while speaking it,
`listening` while the user types or speaks, `idle` otherwise. Each state
has its own body language.

***

### BridgeCommand

```ts
type BridgeCommand = 
  | SetParametersCommand
  | SetExpressionCommand
  | PlayMotionCommand
  | LookAtCommand
  | SetMouthCommand
  | SetStateCommand;
```

Defined in: packages/bridge/dist/commands.d.ts:138

Any command the bridge understands.

***

### Framing

```ts
type Framing = "full" | "portrait" | "face";
```

Defined in: packages/core/dist/framing.d.ts:31

Named framings:
- `full`: the whole model;
- `portrait`: head and shoulders;
- `face`: the face, tightly.

***

### ListedAbilities

```ts
type ListedAbilities = ModelAbilities & Required<Pick<ModelAbilities, "expressions" | "motions">>;
```

Defined in: packages/bridge/dist/tools.d.ts:38

Abilities with the expression and motion lists always present.

## Variables

### AVATAR\_STATES

```ts
const AVATAR_STATES: readonly ["idle", "listening", "thinking", "talking"];
```

Defined in: packages/bridge/dist/commands.d.ts:65

Every avatar state.

***

### BRIDGE\_TOOLS

```ts
const BRIDGE_TOOLS: readonly ToolDefinition[];
```

Defined in: packages/bridge/dist/tools.d.ts:24

Definitions for the commands an LLM should call. `set_state` is left out:
the app sets it from what the conversation is doing.

***

### COMMAND\_TYPES

```ts
const COMMAND_TYPES: readonly ["set_parameters", "set_expression", "play_motion", "look_at", "set_mouth", "set_state"];
```

Defined in: packages/bridge/dist/commands.d.ts:140

Every command type, in a stable order.

***

### DEFAULT\_RELAY\_PORT

```ts
const DEFAULT_RELAY_PORT: 7357 = 7357;
```

Defined in: packages/bridge/dist/relay.d.ts:17

Port the MCP server listens on for avatar pages by default.

***

### GESTURES

```ts
const GESTURES: readonly [{
  description: "nod yes";
  name: "nod";
}, {
  description: "shake the head no";
  name: "shake";
}, {
  description: "tilt the head, curious or puzzled";
  name: "tilt";
}, {
  description: "a small excited hop";
  name: "bounce";
}, {
  description: "a tired or exasperated sigh";
  name: "sigh";
}, {
  description: "lean in, interested";
  name: "lean_in";
}, {
  description: "a startled double take";
  name: "double_take";
}, {
  description: "shrug the shoulders: who knows, or it's no big deal";
  name: "shrug";
}, {
  description: "a polite bow, for a greeting, thanks or an apology";
  name: "bow";
}, {
  description: "perk up, ears twitching: something caught your attention";
  name: "perk";
  needs: readonly ["ParamEarL", "ParamEarR"];
}, {
  description: "wag the tail, happy or playful";
  name: "wag";
  needs: readonly ["ParamTailWag"];
}, {
  description: "raise a hand and wave: hello, goodbye, or over here";
  name: "wave";
  needs: readonly ["ParamArmLA", "ParamArmRA"];
}, {
  description: "throw both arms up: celebrating, yay";
  name: "cheer";
  needs: readonly ["ParamArmLA", "ParamArmRA"];
}, {
  description: "open the arms wide: welcome, ta-da, or here I am";
  name: "open_arms";
  needs: readonly ["ParamArmLA", "ParamArmRA"];
}];
```

Defined in: packages/bridge/dist/commands.d.ts:87

Gestures built into the player. They move the standard head, body, eye
and arm parameters, so they work on any model that has those; `perk` and
`wag` need animal ears or a tail, and `wave`, `cheer` and `open_arms` arms.

## Functions

### cueInstructions()

```ts
function cueInstructions(abilities): string;
```

Defined in: packages/bridge/dist/cues.d.ts:106

Writes the part of a system prompt that teaches an LLM the cues this model
understands. Add it to the character's instructions.

#### Parameters

##### abilities

[`ModelAbilities`](#modelabilities)

The model's expression and motion names.

#### Returns

`string`

Plain text instructions.

***

### extractCues()

```ts
function extractCues(text, abilities): CueChunk;
```

Defined in: packages/bridge/dist/cues.d.ts:98

Takes the cues out of a complete reply.

#### Parameters

##### text

`string`

The reply.

##### abilities

[`ModelAbilities`](#modelabilities)

The model's expression and motion names.

#### Returns

[`CueChunk`](#cuechunk)

The cleaned text and its cues.

***

### gesturesFor()

```ts
function gesturesFor(abilities): string[];
```

Defined in: packages/bridge/dist/tools.d.ts:45

The built-in gestures a model can show.

#### Parameters

##### abilities

[`ModelAbilities`](#modelabilities)

The model's abilities; without `parameters`, every gesture.

#### Returns

`string`[]

Gesture names.

***

### parseCommand()

```ts
function parseCommand(type, input): BridgeCommand;
```

Defined in: packages/bridge/dist/commands.d.ts:161

Validates untrusted input (such as an LLM tool call) and returns a typed command.

Numbers are clamped to their documented ranges rather than rejected, since
language models often overshoot slightly.

#### Parameters

##### type

`string`

The command type, usually the tool name the LLM called.

##### input

`unknown`

The command's arguments.

#### Returns

[`BridgeCommand`](#bridgecommand)

The validated command.

#### Throws

BridgeCommandError when the type is unknown or a required field is missing or the wrong type.

***

### readAnima()

```ts
function readAnima(bytes): AnimaContents;
```

Defined in: packages/core/dist/anima-file.d.ts:66

Reads `.anima` bytes.

#### Parameters

##### bytes

`Uint8Array`

The archive.

#### Returns

[`AnimaContents`](../core/anima-file.md#animacontents)

The model, its encoded textures, and descriptive information.

#### Throws

AnimaFormatError when the archive is not a `.anima` file, is from a newer version, or is incomplete.

***

### toolsForModel()

```ts
function toolsForModel(abilities): ToolDefinition[];
```

Defined in: packages/bridge/dist/tools.d.ts:54

Tailors the tool definitions to one model: expression names, and motion
names together with the built-in gestures, are listed as the only allowed
values. `neutral` is always allowed.

#### Parameters

##### abilities

[`ModelAbilities`](#modelabilities)

The model's expression and motion names.

#### Returns

[`ToolDefinition`](#tooldefinition)[]

New definitions; [BRIDGE\_TOOLS](#bridge_tools) is not changed.

***

### writeAnima()

```ts
function writeAnima(
   model, 
   textures, 
   meta?
): Uint8Array;
```

Defined in: packages/core/dist/anima-file.d.ts:58

Writes a model and its textures to `.anima` bytes.

#### Parameters

##### model

[`Model`](../core/model.md#model)

The model.

##### textures

readonly `Uint8Array`\<`ArrayBufferLike`\>[]

Encoded image files (PNG, JPEG or WebP), indexed like `model.textures`.

##### meta?

[`AnimaMeta`](../core/anima-file.md#animameta)

Optional name, author and licence.

#### Returns

`Uint8Array`

The archive.

#### Throws

AnimaFormatError when the texture count doesn't match the model or an image format is unknown.

## References

### ActiveGesture

Re-exports [ActiveGesture](gestures.md#activegesture)

***

### Animator

Re-exports [Animator](animator.md#animator)

***

### AnimatorModel

Re-exports [AnimatorModel](animator.md#animatormodel)

***

### AnimatorOptions

Re-exports [AnimatorOptions](animator.md#animatoroptions)

***

### AudioLipSync

Re-exports [AudioLipSync](lip-sync.md#audiolipsync)

***

### AudioLipSyncOptions

Re-exports [AudioLipSyncOptions](lip-sync.md#audiolipsyncoptions)

***

### BLINK\_DURATION\_MS

Re-exports [BLINK_DURATION_MS](animator.md#blink_duration_ms)

***

### BOTH

Re-exports [BOTH](gestures.md#both)

***

### BOTH\_EARS\_CHANCE

Re-exports [BOTH_EARS_CHANCE](animator.md#both_ears_chance)

***

### BREATH\_PERIOD\_MS

Re-exports [BREATH_PERIOD_MS](animator.md#breath_period_ms)

***

### BROWS

Re-exports [BROWS](gestures.md#brows)

***

### centreOfBox

Re-exports [centreOfBox](gaze.md#centreofbox)

***

### ChannelSink

Re-exports [ChannelSink](gestures.md#channelsink)

***

### characterOpen

Re-exports [characterOpen](lip-sync.md#characteropen)

***

### Chatter

Re-exports [Chatter](chatter.md#chatter)

***

### CHATTER\_BREATH

Re-exports [CHATTER_BREATH](chatter.md#chatter_breath)

***

### CHATTER\_CONSONANT

Re-exports [CHATTER_CONSONANT](chatter.md#chatter_consonant)

***

### CHATTER\_OPEN

Re-exports [CHATTER_OPEN](chatter.md#chatter_open)

***

### CHATTER\_PHRASE\_END

Re-exports [CHATTER_PHRASE_END](chatter.md#chatter_phrase_end)

***

### CHATTER\_SYLLABLE

Re-exports [CHATTER_SYLLABLE](chatter.md#chatter_syllable)

***

### CHATTER\_WORD

Re-exports [CHATTER_WORD](chatter.md#chatter_word)

***

### CHATTER\_WORD\_GAP

Re-exports [CHATTER_WORD_GAP](chatter.md#chatter_word_gap)

***

### CLOSE\_RATE

Re-exports [CLOSE_RATE](lip-sync.md#close_rate)

***

### CommandEventDetail

Re-exports [CommandEventDetail](element.md#commandeventdetail)

***

### CommandInput

Re-exports [CommandInput](element.md#commandinput)

***

### connectRelay

Re-exports [connectRelay](relay-client.md#connectrelay)

***

### decodeImage

Re-exports [decodeImage](element.md#decodeimage)

***

### defineVisAnimaElement

Re-exports [defineVisAnimaElement](element.md#definevisanimaelement)

***

### DOUBLE\_BLINK\_CHANCE

Re-exports [DOUBLE_BLINK_CHANCE](animator.md#double_blink_chance)

***

### DRIFT\_SCALE

Re-exports [DRIFT_SCALE](liveliness.md#drift_scale)

***

### DriftChannel

Re-exports [DriftChannel](liveliness.md#driftchannel)

***

### EAR\_PARAMETERS

Re-exports [EAR_PARAMETERS](animator.md#ear_parameters)

***

### EAR\_TWITCH\_MS

Re-exports [EAR_TWITCH_MS](animator.md#ear_twitch_ms)

***

### EAR\_TWITCH\_PERIOD

Re-exports [EAR_TWITCH_PERIOD](animator.md#ear_twitch_period)

***

### easeInOut

Re-exports [easeInOut](animator.md#easeinout)

***

### EXPRESSION\_BLINK\_CHANCE

Re-exports [EXPRESSION_BLINK_CHANCE](animator.md#expression_blink_chance)

***

### EYE\_BLINK\_SET

Re-exports [EYE_BLINK_SET](animator.md#eye_blink_set)

***

### EYE\_HEIGHT

Re-exports [EYE_HEIGHT](gaze.md#eye_height)

***

### EYES

Re-exports [EYES](gestures.md#eyes)

***

### FULL\_OPEN\_RMS

Re-exports [FULL_OPEN_RMS](lip-sync.md#full_open_rms)

***

### Gaze

Re-exports [Gaze](gaze.md#gaze)

***

### GAZE\_BLINK\_CHANCE

Re-exports [GAZE_BLINK_CHANCE](liveliness.md#gaze_blink_chance)

***

### GAZE\_BLINK\_DISTANCE

Re-exports [GAZE_BLINK_DISTANCE](liveliness.md#gaze_blink_distance)

***

### GAZE\_BLINK\_GAP\_MS

Re-exports [GAZE_BLINK_GAP_MS](animator.md#gaze_blink_gap_ms)

***

### GazeOptions

Re-exports [GazeOptions](gaze.md#gazeoptions)

***

### gazeTowards

Re-exports [gazeTowards](gaze.md#gazetowards)

***

### GESTURE\_SHAPES

Re-exports [GESTURE_SHAPES](gestures.md#gesture_shapes)

***

### GestureKey

Re-exports [GestureKey](gestures.md#gesturekey)

***

### gestureOffset

Re-exports [gestureOffset](gestures.md#gestureoffset)

***

### GesturePlayer

Re-exports [GesturePlayer](gestures.md#gestureplayer)

***

### GestureShape

Re-exports [GestureShape](gestures.md#gestureshape)

***

### GLANCE\_CHANCE

Re-exports [GLANCE_CHANCE](liveliness.md#glance_chance)

***

### GLANCE\_DISTANCE

Re-exports [GLANCE_DISTANCE](liveliness.md#glance_distance)

***

### GLANCE\_SECONDS

Re-exports [GLANCE_SECONDS](liveliness.md#glance_seconds)

***

### handleDriverMessage

Re-exports [handleDriverMessage](relay-client.md#handledrivermessage)

***

### HEAD\_FOLLOW\_RATE

Re-exports [HEAD_FOLLOW_RATE](liveliness.md#head_follow_rate)

***

### HEAD\_FOLLOWS\_EYES

Re-exports [HEAD_FOLLOWS_EYES](liveliness.md#head_follows_eyes)

***

### helloMessage

Re-exports [helloMessage](relay-client.md#hellomessage)

***

### IDLE\_WAG

Re-exports [IDLE_WAG](animator.md#idle_wag)

***

### IDLE\_WAG\_HZ

Re-exports [IDLE_WAG_HZ](animator.md#idle_wag_hz)

***

### isParameterList

Re-exports [isParameterList](animator.md#isparameterlist)

***

### LIP\_SYNC\_SET

Re-exports [LIP_SYNC_SET](animator.md#lip_sync_set)

***

### LipSyncSource

Re-exports [LipSyncSource](lip-sync.md#lipsyncsource)

***

### Liveliness

Re-exports [Liveliness](liveliness.md#liveliness)

***

### loadTexture

Re-exports [loadTexture](element.md#loadtexture)

***

### LOOK\_DURATION\_MS

Re-exports [LOOK_DURATION_MS](animator.md#look_duration_ms)

***

### LookOptions

Re-exports [LookOptions](element.md#lookoptions)

***

### LookTarget

Re-exports [LookTarget](snapshot.md#looktarget)

***

### loudnessToOpen

Re-exports [loudnessToOpen](lip-sync.md#loudnesstoopen)

***

### MAX\_RETRY\_MS

Re-exports [MAX_RETRY_MS](relay-client.md#max_retry_ms)

***

### MotionChannel

Re-exports [MotionChannel](gestures.md#motionchannel)

***

### MouthKey

Re-exports [MouthKey](lip-sync.md#mouthkey)

***

### mouthOpenAt

Re-exports [mouthOpenAt](lip-sync.md#mouthopenat)

***

### MS\_PER\_CHARACTER

Re-exports [MS_PER_CHARACTER](lip-sync.md#ms_per_character)

***

### OPEN\_RATE

Re-exports [OPEN_RATE](lip-sync.md#open_rate)

***

### openAt

Re-exports [openAt](speech.md#openat)

***

### parseBackend

Re-exports [parseBackend](element.md#parsebackend)

***

### pick

Re-exports [pick](liveliness.md#pick)

***

### RelayAvatar

Re-exports [RelayAvatar](relay-client.md#relayavatar)

***

### RelayMessageEvent

Re-exports [RelayMessageEvent](relay-client.md#relaymessageevent)

***

### RelayOptions

Re-exports [RelayOptions](relay-client.md#relayoptions)

***

### RelaySocket

Re-exports [RelaySocket](relay-client.md#relaysocket)

***

### ReplyEnd

Re-exports [ReplyEnd](element.md#replyend)

***

### ReplyOptions

Re-exports [ReplyOptions](element.md#replyoptions)

***

### ReplyStream

Re-exports [ReplyStream](element.md#replystream)

***

### ReplyVoice

Re-exports [ReplyVoice](element.md#replyvoice)

***

### rms

Re-exports [rms](lip-sync.md#rms)

***

### SACCADE\_RATE

Re-exports [SACCADE_RATE](liveliness.md#saccade_rate)

***

### sameTextures

Re-exports [sameTextures](snapshot.md#sametextures)

***

### ScreenBox

Re-exports [ScreenBox](gaze.md#screenbox)

***

### ScreenPoint

Re-exports [ScreenPoint](gaze.md#screenpoint)

***

### sendAndCheck

Re-exports [sendAndCheck](relay-client.md#sendandcheck)

***

### SENTENCE\_PAUSE\_MS

Re-exports [SENTENCE_PAUSE_MS](speech.md#sentence_pause_ms)

***

### SETTLE\_MS

Re-exports [SETTLE_MS](snapshot.md#settle_ms)

***

### settlePose

Re-exports [settlePose](snapshot.md#settlepose)

***

### sided

Re-exports [sided](liveliness.md#sided)

***

### SILENCE\_RMS

Re-exports [SILENCE_RMS](lip-sync.md#silence_rms)

***

### smoothOpen

Re-exports [smoothOpen](lip-sync.md#smoothopen)

***

### snapshot

Re-exports [snapshot](snapshot.md#snapshot)

***

### SnapshotOptions

Re-exports [SnapshotOptions](snapshot.md#snapshotoptions)

***

### SnapshotPose

Re-exports [SnapshotPose](snapshot.md#snapshotpose)

***

### Snapshotter

Re-exports [Snapshotter](snapshot.md#snapshotter)

***

### SPEECH\_BOB

Re-exports [SPEECH_BOB](liveliness.md#speech_bob)

***

### SPEECH\_BROW

Re-exports [SPEECH_BROW](liveliness.md#speech_brow)

***

### SpeechFrame

Re-exports [SpeechFrame](speech.md#speechframe)

***

### SpeechKey

Re-exports [SpeechKey](speech.md#speechkey)

***

### SpeechQueue

Re-exports [SpeechQueue](speech.md#speechqueue)

***

### STANDARD\_PARAMETERS

Re-exports [STANDARD_PARAMETERS](animator.md#standard_parameters)

***

### STATE\_BLINK\_SCALE

Re-exports [STATE_BLINK_SCALE](animator.md#state_blink_scale)

***

### STATE\_BREATH\_MS

Re-exports [STATE_BREATH_MS](animator.md#state_breath_ms)

***

### STATE\_PROFILES

Re-exports [STATE_PROFILES](liveliness.md#state_profiles)

***

### STATE\_RATE

Re-exports [STATE_RATE](liveliness.md#state_rate)

***

### StateProfile

Re-exports [StateProfile](liveliness.md#stateprofile)

***

### textMouthTimeline

Re-exports [textMouthTimeline](lip-sync.md#textmouthtimeline)

***

### TextureSource

Re-exports [TextureSource](element.md#texturesource)

***

### TimedCue

Re-exports [TimedCue](speech.md#timedcue)

***

### VisAnimaElement

Re-exports [VisAnimaElement](element.md#visanimaelement)

***

### WAGGING\_EXPRESSIONS

Re-exports [WAGGING_EXPRESSIONS](animator.md#wagging_expressions)

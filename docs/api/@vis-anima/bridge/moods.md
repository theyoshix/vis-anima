[Vis Anima API](../../README.md) / [@vis-anima/bridge](README.md) / moods

# moods

Moods: one word an app already tracks for its companion (`thinking`,
`happy`, `concerned`…) turned into what the avatar should do. A
conversational state is used as one, with a resting face; anything else
becomes an expression (a similar one when the model lacks that name), from
the idle state, with a fitting gesture for emphasis when there is one.

## Interfaces

### MoodOptions

Defined in: [packages/bridge/src/moods.ts:68](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/moods.ts#L68)

Options for [moodPlan](#moodplan-1).

#### Properties

##### intensity?

```ts
intensity?: number;
```

Defined in: [packages/bridge/src/moods.ts:73](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/moods.ts#L73)

Expression strength from 0 to 1. Defaults to a strength written in the
mood (`happy:0.4`, `a bit happy`), else [MOOD\_INTENSITY](#mood_intensity).

***

### MoodPlan

Defined in: [packages/bridge/src/moods.ts:56](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/moods.ts#L56)

What the avatar does for a mood.

#### Properties

##### expression

```ts
expression: string;
```

Defined in: [packages/bridge/src/moods.ts:60](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/moods.ts#L60)

Expression name, or `neutral`.

##### gesture?

```ts
gesture?: 
  | "nod"
  | "shake"
  | "tilt"
  | "bounce"
  | "sigh"
  | "lean_in"
  | "double_take"
  | "shrug"
  | "bow"
  | "perk"
  | "wag"
  | "wave"
  | "cheer"
  | "open_arms";
```

Defined in: [packages/bridge/src/moods.ts:64](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/moods.ts#L64)

A gesture to play as the mood starts, if one fits.

##### intensity

```ts
intensity: number;
```

Defined in: [packages/bridge/src/moods.ts:62](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/moods.ts#L62)

Expression strength, from 0 to 1.

##### state

```ts
state: AvatarState;
```

Defined in: [packages/bridge/src/moods.ts:58](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/moods.ts#L58)

The conversational state.

## Variables

### MOOD\_GESTURES

```ts
const MOOD_GESTURES: Readonly<Record<string, GestureName>>;
```

Defined in: [packages/bridge/src/moods.ts:20](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/moods.ts#L20)

Gestures that go with a mood when it starts, by mood name (lower case).

***

### MOOD\_INTENSITY

```ts
const MOOD_INTENSITY: 0.7 = 0.7;
```

Defined in: [packages/bridge/src/moods.ts:53](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/moods.ts#L53)

Strength of a mood's expression unless asked otherwise: clear, not exaggerated.

## Functions

### moodCommands()

```ts
function moodCommands(mood, options?): BridgeCommand[];
```

Defined in: [packages/bridge/src/moods.ts:118](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/moods.ts#L118)

The commands that show a mood, for apps that send commands rather than
setting the player's `mood`.

#### Parameters

##### mood

`string`

See [moodPlan](#moodplan-1).

##### options?

[`MoodOptions`](#moodoptions) = `{}`

Strength.

#### Returns

[`BridgeCommand`](commands.md#bridgecommand)[]

`set_state`, `set_expression`, then `play_motion` when a gesture fits.

***

### moodPlan()

```ts
function moodPlan(mood, options?): MoodPlan;
```

Defined in: [packages/bridge/src/moods.ts:85](https://github.com/theyoshix/vis-anima/blob/main/packages/bridge/src/moods.ts#L85)

Works out what the avatar does for a mood.

#### Parameters

##### mood

`string`

A state (`idle`, `listening`, `thinking`, `talking`), an
  expression or mood name, or a gesture name; optionally with a strength,
  as in cues: `happy:0.4`, `a bit sad`, `very excited`.

##### options?

[`MoodOptions`](#moodoptions) = `{}`

Strength.

#### Returns

[`MoodPlan`](#moodplan)

The state, expression and gesture.

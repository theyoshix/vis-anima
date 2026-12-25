[Vis Anima API](../../README.md) / [@vis-anima/bridge](README.md) / index

# index

`@vis-anima/bridge`: the command protocol for driving an avatar from an LLM
or any other app. Transport-agnostic: send the commands over WebSocket,
`postMessage`, an MCP server, or call the player directly.

## References

### asRecord

Re-exports [asRecord](commands.md#asrecord)

***

### AVATAR\_STATES

Re-exports [AVATAR_STATES](commands.md#avatar_states)

***

### AvatarMessage

Re-exports [AvatarMessage](relay.md#avatarmessage)

***

### AvatarState

Re-exports [AvatarState](commands.md#avatarstate)

***

### BRIDGE\_TOOLS

Re-exports [BRIDGE_TOOLS](tools.md#bridge_tools)

***

### BridgeCommand

Re-exports [BridgeCommand](commands.md#bridgecommand)

***

### BridgeCommandError

Re-exports [BridgeCommandError](commands.md#bridgecommanderror)

***

### clamp

Re-exports [clamp](commands.md#clamp)

***

### COMMAND\_TYPES

Re-exports [COMMAND_TYPES](commands.md#command_types)

***

### CommandMessage

Re-exports [CommandMessage](relay.md#commandmessage)

***

### CueChunk

Re-exports [CueChunk](cues.md#cuechunk)

***

### cueCommand

Re-exports [cueCommand](cues.md#cuecommand)

***

### cueInstructions

Re-exports [cueInstructions](cues.md#cueinstructions)

***

### CueParser

Re-exports [CueParser](cues.md#cueparser)

***

### DEFAULT\_RELAY\_PORT

Re-exports [DEFAULT_RELAY_PORT](relay.md#default_relay_port)

***

### DriverMessage

Re-exports [DriverMessage](relay.md#drivermessage)

***

### EXPRESSION\_SYNONYMS

Re-exports [EXPRESSION_SYNONYMS](synonyms.md#expression_synonyms)

***

### extractCues

Re-exports [extractCues](cues.md#extractcues)

***

### findGesture

Re-exports [findGesture](commands.md#findgesture)

***

### GestureInfo

Re-exports [GestureInfo](commands.md#gestureinfo)

***

### GestureName

Re-exports [GestureName](commands.md#gesturename)

***

### GESTURES

Re-exports [GESTURES](commands.md#gestures)

***

### gesturesFor

Re-exports [gesturesFor](tools.md#gesturesfor)

***

### HelloMessage

Re-exports [HelloMessage](relay.md#hellomessage)

***

### INTENSITY\_WORDS

Re-exports [INTENSITY_WORDS](synonyms.md#intensity_words)

***

### isAvatarState

Re-exports [isAvatarState](commands.md#isavatarstate)

***

### isNeutralName

Re-exports [isNeutralName](synonyms.md#isneutralname)

***

### isRecord

Re-exports [isRecord](relay.md#isrecord)

***

### ListedAbilities

Re-exports [ListedAbilities](tools.md#listedabilities)

***

### LOOK\_DIRECTIONS

Re-exports [LOOK_DIRECTIONS](cues.md#look_directions)

***

### LookAtCommand

Re-exports [LookAtCommand](commands.md#lookatcommand)

***

### lookCue

Re-exports [lookCue](cues.md#lookcue)

***

### MAX\_CUE\_LENGTH

Re-exports [MAX_CUE_LENGTH](cues.md#max_cue_length)

***

### ModelAbilities

Re-exports [ModelAbilities](tools.md#modelabilities)

***

### MOOD\_GESTURES

Re-exports [MOOD_GESTURES](moods.md#mood_gestures)

***

### MOOD\_INTENSITY

Re-exports [MOOD_INTENSITY](moods.md#mood_intensity)

***

### moodCommands

Re-exports [moodCommands](moods.md#moodcommands)

***

### MoodOptions

Re-exports [MoodOptions](moods.md#moodoptions)

***

### moodPlan

Re-exports [moodPlan](moods.md#moodplan-1)

***

### MoodPlan

Re-exports [MoodPlan](moods.md#moodplan)

***

### NEUTRAL\_NAMES

Re-exports [NEUTRAL_NAMES](synonyms.md#neutral_names)

***

### optionalDuration

Re-exports [optionalDuration](commands.md#optionalduration)

***

### parseAvatarMessage

Re-exports [parseAvatarMessage](relay.md#parseavatarmessage)

***

### parseCommand

Re-exports [parseCommand](commands.md#parsecommand)

***

### parseDriverMessage

Re-exports [parseDriverMessage](relay.md#parsedrivermessage)

***

### parseJsonObject

Re-exports [parseJsonObject](relay.md#parsejsonobject)

***

### PlacedCue

Re-exports [PlacedCue](cues.md#placedcue)

***

### PlayMotionCommand

Re-exports [PlayMotionCommand](commands.md#playmotioncommand)

***

### RELAY\_VERSION

Re-exports [RELAY_VERSION](relay.md#relay_version)

***

### requireId

Re-exports [requireId](relay.md#requireid)

***

### requireNumber

Re-exports [requireNumber](commands.md#requirenumber)

***

### requireString

Re-exports [requireString](commands.md#requirestring)

***

### resolveExpressionName

Re-exports [resolveExpressionName](synonyms.md#resolveexpressionname)

***

### ResultMessage

Re-exports [ResultMessage](relay.md#resultmessage)

***

### SetExpressionCommand

Re-exports [SetExpressionCommand](commands.md#setexpressioncommand)

***

### SetMouthCommand

Re-exports [SetMouthCommand](commands.md#setmouthcommand)

***

### SetParametersCommand

Re-exports [SetParametersCommand](commands.md#setparameterscommand)

***

### SetStateCommand

Re-exports [SetStateCommand](commands.md#setstatecommand)

***

### SoftenedCue

Re-exports [SoftenedCue](synonyms.md#softenedcue)

***

### SpeakMessage

Re-exports [SpeakMessage](relay.md#speakmessage)

***

### splitIntensity

Re-exports [splitIntensity](synonyms.md#splitintensity)

***

### stringList

Re-exports [stringList](relay.md#stringlist)

***

### ToolDefinition

Re-exports [ToolDefinition](tools.md#tooldefinition)

***

### toolsForModel

Re-exports [toolsForModel](tools.md#toolsformodel)

***

### TRAILING\_PARTICLES

Re-exports [TRAILING_PARTICLES](commands.md#trailing_particles)

***

### withNameEnum

Re-exports [withNameEnum](tools.md#withnameenum)

***

### withOptional

Re-exports [withOptional](commands.md#withoptional)

***

### wordForms

Re-exports [wordForms](commands.md#wordforms)

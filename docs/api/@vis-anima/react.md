[Vis Anima API](../README.md) / @vis-anima/react

# @vis-anima/react

`@vis-anima/react`: the avatar player as a React component.

```tsx
import { VisAnima } from '@vis-anima/react';
import type { VisAnimaElement } from '@vis-anima/player';

const avatar = useRef<VisAnimaElement>(null);
<VisAnima src="/models/lunaris.anima" ref={avatar} style={{ height: 600 }} />;
avatar.current?.send({ type: 'set_expression', name: 'happy' });
```

## Interfaces

### VisAnimaCallbacks

Defined in: [vis-anima.ts:122](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L122)

The callback props that map to element events.

#### Properties

##### onCommand?

```ts
onCommand?: (detail) => void;
```

Defined in: [vis-anima.ts:124](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L124)

See [VisAnimaProps.onCommand](#oncommand-1).

###### Parameters

###### detail

[`CommandEventDetail`](player/element.md#commandeventdetail)

###### Returns

`void`

##### onError?

```ts
onError?: (error) => void;
```

Defined in: [vis-anima.ts:128](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L128)

See [VisAnimaProps.onError](#onerror-1).

###### Parameters

###### error

`unknown`

###### Returns

`void`

##### onLoad?

```ts
onLoad?: () => void;
```

Defined in: [vis-anima.ts:126](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L126)

See [VisAnimaProps.onLoad](#onload-1).

###### Returns

`void`

***

### VisAnimaProps

Defined in: [vis-anima.ts:25](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L25)

Props of [VisAnima](#visanima).

#### Properties

##### chatter?

```ts
chatter?: boolean;
```

Defined in: [vis-anima.ts:40](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L40)

Whether the mouth babbles while `talking` with no audio or text to follow. Defaults to true.

##### className?

```ts
className?: string;
```

Defined in: [vis-anima.ts:50](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L50)

CSS class for the element.

##### idle?

```ts
idle?: boolean;
```

Defined in: [vis-anima.ts:33](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L33)

Whether idle breathing and blinking run. Defaults to true.

##### model?

```ts
model?: Model;
```

Defined in: [vis-anima.ts:29](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L29)

A model to show, as an alternative to `src` (for example one imported in the page).

##### mood?

```ts
mood?: string;
```

Defined in: [vis-anima.ts:38](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L38)

A mood your app tracks, such as `thinking`, `happy` or `concerned`: a
state, or an expression with a fitting gesture. See the element's `mood`.

##### onCommand?

```ts
onCommand?: (detail) => void;
```

Defined in: [vis-anima.ts:44](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L44)

Called after each command, with whether the model could act on it.

###### Parameters

###### detail

[`CommandEventDetail`](player/element.md#commandeventdetail)

###### Returns

`void`

##### onError?

```ts
onError?: (error) => void;
```

Defined in: [vis-anima.ts:48](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L48)

Called when `src` could not be loaded.

###### Parameters

###### error

`unknown`

###### Returns

`void`

##### onLoad?

```ts
onLoad?: () => void;
```

Defined in: [vis-anima.ts:46](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L46)

Called when the model from `src` is on screen.

###### Returns

`void`

##### ref?

```ts
ref?: Ref<VisAnimaElement | null>;
```

Defined in: [vis-anima.ts:54](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L54)

Receives the underlying `<vis-anima>` element, for `send`, `attachAudio`, `reply`, `speak` and the rest.

##### src?

```ts
src?: string;
```

Defined in: [vis-anima.ts:27](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L27)

URL of a `.anima` file to show.

##### style?

```ts
style?: CSSProperties;
```

Defined in: [vis-anima.ts:52](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L52)

Inline style for the element. Give it a size; it fills whatever box it gets.

##### textures?

```ts
textures?: readonly TextureSource[];
```

Defined in: [vis-anima.ts:31](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L31)

Textures for `model`, indexed like `model.textures`.

##### view?

```ts
view?: ViewOptions;
```

Defined in: [vis-anima.ts:42](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L42)

Zoom and pan.

## Functions

### eventHandlers()

```ts
function eventHandlers(callbacks): [string, EventListener][];
```

Defined in: [vis-anima.ts:137](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L137)

Turns callback props into DOM event listeners.

#### Parameters

##### callbacks

[`VisAnimaCallbacks`](#visanimacallbacks)

The callbacks given.

#### Returns

\[`string`, `EventListener`\][]

Event name and listener pairs, for the callbacks that are set.

***

### VisAnima()

```ts
function VisAnima(props): ReactElement;
```

Defined in: [vis-anima.ts:63](https://github.com/theyoshix/vis-anima/blob/main/packages/react/src/vis-anima.ts#L63)

Shows an avatar. Use the `ref` to drive it.

#### Parameters

##### props

[`VisAnimaProps`](#visanimaprops)

See [VisAnimaProps](#visanimaprops).

#### Returns

`ReactElement`

The `<vis-anima>` element.

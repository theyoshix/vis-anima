[Vis Anima API](../../README.md) / [@vis-anima/player](README.md) / element

# element

The `<vis-anima>` custom element: drop it into any page to show an avatar.

## Classes

### VisAnimaElement

Defined in: [packages/player/src/element.ts:144](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L144)

Displays a Vis Anima model and accepts bridge commands.

Load a model with the `src` attribute (a `.anima` file URL),
[VisAnimaElement.loadAnima](#loadanima) or [VisAnimaElement.setModel](#setmodel). Idle
movement (breathing, blinking, drift, eye movement) runs by default; turn it
off with the `idle` property. Drive it with commands ([VisAnimaElement.send](#send)),
the conversational [VisAnimaElement.state](#state), and replies with inline
cues ([VisAnimaElement.reply](#reply)).

Events:
- `command`: fired with a [CommandEventDetail](#commandeventdetail) after a command is accepted.
- `load`: fired when a model from `src` is on screen.
- `modelchange`: fired whenever a new model is shown, however it was loaded.
- `rendererchange`: fired when the renderer has started; see [VisAnimaElement.backend](#backend).
- `error`: fired when `src` could not be loaded; `detail` is the error.

#### Extends

- `ElementBase`

#### Constructors

##### Constructor

```ts
new VisAnimaElement(): VisAnimaElement;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17894

###### Returns

[`VisAnimaElement`](#visanimaelement)

###### Inherited from

`ElementBase.constructor`

#### Properties

##### accessKey

```ts
accessKey: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17735

The **`HTMLElement.accessKey`** property sets the keystroke which a user can press to jump to a given element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/accessKey)

###### Inherited from

`ElementBase.accessKey`

##### accessKeyLabel

```ts
readonly accessKeyLabel: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17741

The **`HTMLElement.accessKeyLabel`** read-only property returns a string containing the element's browser-assigned access key (if any); otherwise it returns an empty string.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/accessKeyLabel)

###### Inherited from

`ElementBase.accessKeyLabel`

##### ariaActiveDescendantElement

```ts
ariaActiveDescendantElement: Element | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3242

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaActiveDescendantElement)

###### Inherited from

`ElementBase.ariaActiveDescendantElement`

##### ariaAtomic

```ts
ariaAtomic: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3244

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaAtomic)

###### Inherited from

`ElementBase.ariaAtomic`

##### ariaAutoComplete

```ts
ariaAutoComplete: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3246

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaAutoComplete)

###### Inherited from

`ElementBase.ariaAutoComplete`

##### ariaBrailleLabel

```ts
ariaBrailleLabel: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3248

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaBrailleLabel)

###### Inherited from

`ElementBase.ariaBrailleLabel`

##### ariaBrailleRoleDescription

```ts
ariaBrailleRoleDescription: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3250

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaBrailleRoleDescription)

###### Inherited from

`ElementBase.ariaBrailleRoleDescription`

##### ariaBusy

```ts
ariaBusy: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3252

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaBusy)

###### Inherited from

`ElementBase.ariaBusy`

##### ariaChecked

```ts
ariaChecked: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3254

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaChecked)

###### Inherited from

`ElementBase.ariaChecked`

##### ariaColCount

```ts
ariaColCount: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3256

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaColCount)

###### Inherited from

`ElementBase.ariaColCount`

##### ariaColIndex

```ts
ariaColIndex: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3258

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaColIndex)

###### Inherited from

`ElementBase.ariaColIndex`

##### ariaColIndexText

```ts
ariaColIndexText: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3260

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaColIndexText)

###### Inherited from

`ElementBase.ariaColIndexText`

##### ariaColSpan

```ts
ariaColSpan: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3262

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaColSpan)

###### Inherited from

`ElementBase.ariaColSpan`

##### ariaControlsElements

```ts
ariaControlsElements: readonly Element[] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3264

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaControlsElements)

###### Inherited from

`ElementBase.ariaControlsElements`

##### ariaCurrent

```ts
ariaCurrent: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3266

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaCurrent)

###### Inherited from

`ElementBase.ariaCurrent`

##### ariaDescribedByElements

```ts
ariaDescribedByElements: readonly Element[] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3268

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaDescribedByElements)

###### Inherited from

`ElementBase.ariaDescribedByElements`

##### ariaDescription

```ts
ariaDescription: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3270

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaDescription)

###### Inherited from

`ElementBase.ariaDescription`

##### ariaDetailsElements

```ts
ariaDetailsElements: readonly Element[] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3272

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaDetailsElements)

###### Inherited from

`ElementBase.ariaDetailsElements`

##### ariaDisabled

```ts
ariaDisabled: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3274

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaDisabled)

###### Inherited from

`ElementBase.ariaDisabled`

##### ariaErrorMessageElements

```ts
ariaErrorMessageElements: readonly Element[] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3276

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaErrorMessageElements)

###### Inherited from

`ElementBase.ariaErrorMessageElements`

##### ariaExpanded

```ts
ariaExpanded: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3278

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaExpanded)

###### Inherited from

`ElementBase.ariaExpanded`

##### ariaFlowToElements

```ts
ariaFlowToElements: readonly Element[] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3280

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaFlowToElements)

###### Inherited from

`ElementBase.ariaFlowToElements`

##### ariaHasPopup

```ts
ariaHasPopup: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3282

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaHasPopup)

###### Inherited from

`ElementBase.ariaHasPopup`

##### ariaHidden

```ts
ariaHidden: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3284

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaHidden)

###### Inherited from

`ElementBase.ariaHidden`

##### ariaInvalid

```ts
ariaInvalid: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3286

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaInvalid)

###### Inherited from

`ElementBase.ariaInvalid`

##### ariaKeyShortcuts

```ts
ariaKeyShortcuts: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3288

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaKeyShortcuts)

###### Inherited from

`ElementBase.ariaKeyShortcuts`

##### ariaLabel

```ts
ariaLabel: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3290

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaLabel)

###### Inherited from

`ElementBase.ariaLabel`

##### ariaLabelledByElements

```ts
ariaLabelledByElements: readonly Element[] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3292

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaLabelledByElements)

###### Inherited from

`ElementBase.ariaLabelledByElements`

##### ariaLevel

```ts
ariaLevel: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3294

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaLevel)

###### Inherited from

`ElementBase.ariaLevel`

##### ariaLive

```ts
ariaLive: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3296

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaLive)

###### Inherited from

`ElementBase.ariaLive`

##### ariaModal

```ts
ariaModal: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3298

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaModal)

###### Inherited from

`ElementBase.ariaModal`

##### ariaMultiLine

```ts
ariaMultiLine: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3300

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaMultiLine)

###### Inherited from

`ElementBase.ariaMultiLine`

##### ariaMultiSelectable

```ts
ariaMultiSelectable: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3302

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaMultiSelectable)

###### Inherited from

`ElementBase.ariaMultiSelectable`

##### ariaOrientation

```ts
ariaOrientation: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3304

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaOrientation)

###### Inherited from

`ElementBase.ariaOrientation`

##### ariaOwnsElements

```ts
ariaOwnsElements: readonly Element[] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3306

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaOwnsElements)

###### Inherited from

`ElementBase.ariaOwnsElements`

##### ariaPlaceholder

```ts
ariaPlaceholder: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3308

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaPlaceholder)

###### Inherited from

`ElementBase.ariaPlaceholder`

##### ariaPosInSet

```ts
ariaPosInSet: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3310

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaPosInSet)

###### Inherited from

`ElementBase.ariaPosInSet`

##### ariaPressed

```ts
ariaPressed: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3312

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaPressed)

###### Inherited from

`ElementBase.ariaPressed`

##### ariaReadOnly

```ts
ariaReadOnly: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3314

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaReadOnly)

###### Inherited from

`ElementBase.ariaReadOnly`

##### ariaRelevant

```ts
ariaRelevant: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3316

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaRelevant)

###### Inherited from

`ElementBase.ariaRelevant`

##### ariaRequired

```ts
ariaRequired: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3318

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaRequired)

###### Inherited from

`ElementBase.ariaRequired`

##### ariaRoleDescription

```ts
ariaRoleDescription: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3320

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaRoleDescription)

###### Inherited from

`ElementBase.ariaRoleDescription`

##### ariaRowCount

```ts
ariaRowCount: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3322

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaRowCount)

###### Inherited from

`ElementBase.ariaRowCount`

##### ariaRowIndex

```ts
ariaRowIndex: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3324

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaRowIndex)

###### Inherited from

`ElementBase.ariaRowIndex`

##### ariaRowIndexText

```ts
ariaRowIndexText: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3326

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaRowIndexText)

###### Inherited from

`ElementBase.ariaRowIndexText`

##### ariaRowSpan

```ts
ariaRowSpan: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3328

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaRowSpan)

###### Inherited from

`ElementBase.ariaRowSpan`

##### ariaSelected

```ts
ariaSelected: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3330

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaSelected)

###### Inherited from

`ElementBase.ariaSelected`

##### ariaSetSize

```ts
ariaSetSize: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3332

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaSetSize)

###### Inherited from

`ElementBase.ariaSetSize`

##### ariaSort

```ts
ariaSort: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3334

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaSort)

###### Inherited from

`ElementBase.ariaSort`

##### ariaValueMax

```ts
ariaValueMax: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3336

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaValueMax)

###### Inherited from

`ElementBase.ariaValueMax`

##### ariaValueMin

```ts
ariaValueMin: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3338

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaValueMin)

###### Inherited from

`ElementBase.ariaValueMin`

##### ariaValueNow

```ts
ariaValueNow: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3340

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaValueNow)

###### Inherited from

`ElementBase.ariaValueNow`

##### ariaValueText

```ts
ariaValueText: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3342

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/ariaValueText)

###### Inherited from

`ElementBase.ariaValueText`

##### assignedSlot

```ts
readonly assignedSlot: HTMLSlotElement | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:35365

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/assignedSlot)

###### Inherited from

`ElementBase.assignedSlot`

##### ATTRIBUTE\_NODE

```ts
readonly ATTRIBUTE_NODE: 2;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26212

###### Inherited from

`ElementBase.ATTRIBUTE_NODE`

##### attributes

```ts
readonly attributes: NamedNodeMap;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13514

The **`Element.attributes`** property returns a live collection of all attribute nodes registered to the specified node. It is a NamedNodeMap, not an Array, so it has no Array methods and the Attr nodes' indexes may differ among browsers. To be more specific, attributes is a key/value pair of strings that represents any information regarding that attribute.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/attributes)

###### Inherited from

`ElementBase.attributes`

##### attributeStyleMap

```ts
readonly attributeStyleMap: StylePropertyMap;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13928

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/attributeStyleMap)

###### Inherited from

`ElementBase.attributeStyleMap`

##### autocapitalize

```ts
autocapitalize: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17747

The **`autocapitalize`** property of the HTMLElement interface represents the element's capitalization behavior for user input. It is available on all HTML elements, though it doesn't affect all of them, including:

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/autocapitalize)

###### Inherited from

`ElementBase.autocapitalize`

##### autocorrect

```ts
autocorrect: boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17753

The **`autocorrect`** property of the HTMLElement interface controls whether or not autocorrection of editable text is enabled for spelling and/or punctuation errors.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/autocorrect)

###### Inherited from

`ElementBase.autocorrect`

##### autofocus

```ts
autofocus: boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:20122

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/autofocus)

###### Inherited from

`ElementBase.autofocus`

##### baseURI

```ts
readonly baseURI: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26041

The read-only **`baseURI`** property of the Node interface returns the absolute base URL of the document containing the node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/baseURI)

###### Inherited from

`ElementBase.baseURI`

##### CDATA\_SECTION\_NODE

```ts
readonly CDATA_SECTION_NODE: 4;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26216

node is a CDATASection node.

###### Inherited from

`ElementBase.CDATA_SECTION_NODE`

##### childElementCount

```ts
readonly childElementCount: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27044

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/childElementCount)

###### Inherited from

`ElementBase.childElementCount`

##### childNodes

```ts
readonly childNodes: NodeListOf<ChildNode>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26047

The read-only **`childNodes`** property of the Node interface returns a live NodeList of child nodes of the given element where the first child node is assigned index 0. Child nodes include elements, text and comments.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/childNodes)

###### Inherited from

`ElementBase.childNodes`

##### children

```ts
readonly children: HTMLCollection;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27050

Returns the child elements.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/children)

###### Inherited from

`ElementBase.children`

##### className

```ts
className: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13527

The **`className`** property of the Element interface gets and sets the value of the class attribute of the specified element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/className)

###### Inherited from

`ElementBase.className`

##### clientHeight

```ts
readonly clientHeight: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13533

The **`clientHeight`** read-only property of the Element interface is zero for elements with no CSS or inline layout boxes; otherwise, it's the inner height of an element in pixels. It includes padding but excludes borders, margins, and horizontal scrollbars (if present).

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/clientHeight)

###### Inherited from

`ElementBase.clientHeight`

##### clientLeft

```ts
readonly clientLeft: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13539

The **`clientLeft`** read-only property of the Element interface returns the width of the left border of an element in pixels. It includes the width of the vertical scrollbar if the text direction of the element is right-to-left and if there is an overflow causing a left vertical scrollbar to be rendered. clientLeft does not include the left margin or the left padding.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/clientLeft)

###### Inherited from

`ElementBase.clientLeft`

##### clientTop

```ts
readonly clientTop: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13545

The **`clientTop`** read-only property of the Element interface returns the width of the top border of an element in pixels.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/clientTop)

###### Inherited from

`ElementBase.clientTop`

##### clientWidth

```ts
readonly clientWidth: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13551

The **`clientWidth`** read-only property of the Element interface is zero for inline elements and elements with no CSS; otherwise, it's the inner width of an element in pixels. It includes padding but excludes borders, margins, and vertical scrollbars (if present).

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/clientWidth)

###### Inherited from

`ElementBase.clientWidth`

##### COMMENT\_NODE

```ts
readonly COMMENT_NODE: 8;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26222

node is a Comment node.

###### Inherited from

`ElementBase.COMMENT_NODE`

##### contentEditable

```ts
contentEditable: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13936

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/contentEditable)

###### Inherited from

`ElementBase.contentEditable`

##### currentCSSZoom

```ts
readonly currentCSSZoom: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13557

The **`currentCSSZoom`** read-only property of the Element interface provides the "effective" CSS zoom of an element, taking into account the zoom applied to the element and all its parent elements.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/currentCSSZoom)

###### Inherited from

`ElementBase.currentCSSZoom`

##### customElementRegistry

```ts
readonly customElementRegistry: CustomElementRegistry | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13558

###### Inherited from

`ElementBase.customElementRegistry`

##### dataset

```ts
readonly dataset: DOMStringMap;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:20124

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/dataset)

###### Inherited from

`ElementBase.dataset`

##### dir

```ts
dir: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17759

The **`HTMLElement.dir`** property indicates the text writing directionality of the content of the current element. It reflects the element's dir attribute.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/dir)

###### Inherited from

`ElementBase.dir`

##### DOCUMENT\_FRAGMENT\_NODE

```ts
readonly DOCUMENT_FRAGMENT_NODE: 11;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26228

node is a DocumentFragment node.

###### Inherited from

`ElementBase.DOCUMENT_FRAGMENT_NODE`

##### DOCUMENT\_NODE

```ts
readonly DOCUMENT_NODE: 9;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26224

node is a document.

###### Inherited from

`ElementBase.DOCUMENT_NODE`

##### DOCUMENT\_POSITION\_CONTAINED\_BY

```ts
readonly DOCUMENT_POSITION_CONTAINED_BY: 16;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26239

Set when other is a descendant of node.

###### Inherited from

`ElementBase.DOCUMENT_POSITION_CONTAINED_BY`

##### DOCUMENT\_POSITION\_CONTAINS

```ts
readonly DOCUMENT_POSITION_CONTAINS: 8;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26237

Set when other is an ancestor of node.

###### Inherited from

`ElementBase.DOCUMENT_POSITION_CONTAINS`

##### DOCUMENT\_POSITION\_DISCONNECTED

```ts
readonly DOCUMENT_POSITION_DISCONNECTED: 1;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26231

Set when node and other are not in the same tree.

###### Inherited from

`ElementBase.DOCUMENT_POSITION_DISCONNECTED`

##### DOCUMENT\_POSITION\_FOLLOWING

```ts
readonly DOCUMENT_POSITION_FOLLOWING: 4;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26235

Set when other is following node.

###### Inherited from

`ElementBase.DOCUMENT_POSITION_FOLLOWING`

##### DOCUMENT\_POSITION\_IMPLEMENTATION\_SPECIFIC

```ts
readonly DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC: 32;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26240

###### Inherited from

`ElementBase.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC`

##### DOCUMENT\_POSITION\_PRECEDING

```ts
readonly DOCUMENT_POSITION_PRECEDING: 2;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26233

Set when other is preceding node.

###### Inherited from

`ElementBase.DOCUMENT_POSITION_PRECEDING`

##### DOCUMENT\_TYPE\_NODE

```ts
readonly DOCUMENT_TYPE_NODE: 10;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26226

node is a doctype.

###### Inherited from

`ElementBase.DOCUMENT_TYPE_NODE`

##### draggable

```ts
draggable: boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17765

The **`draggable`** property of the HTMLElement interface gets and sets a Boolean primitive indicating if the element is draggable.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/draggable)

###### Inherited from

`ElementBase.draggable`

##### ELEMENT\_NODE

```ts
readonly ELEMENT_NODE: 1;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26211

node is an element.

###### Inherited from

`ElementBase.ELEMENT_NODE`

##### enterKeyHint

```ts
enterKeyHint: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13938

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/enterKeyHint)

###### Inherited from

`ElementBase.enterKeyHint`

##### ENTITY\_NODE

```ts
readonly ENTITY_NODE: 6;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26218

###### Inherited from

`ElementBase.ENTITY_NODE`

##### ENTITY\_REFERENCE\_NODE

```ts
readonly ENTITY_REFERENCE_NODE: 5;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26217

###### Inherited from

`ElementBase.ENTITY_REFERENCE_NODE`

##### firstChild

```ts
readonly firstChild: ChildNode | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26053

The read-only **`firstChild`** property of the Node interface returns the node's first child in the tree, or null if the node has no children.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/firstChild)

###### Inherited from

`ElementBase.firstChild`

##### firstElementChild

```ts
readonly firstElementChild: Element | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27056

Returns the first child that is an element, and null otherwise.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/firstElementChild)

###### Inherited from

`ElementBase.firstElementChild`

##### hidden

```ts
hidden: boolean | "until-found";
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17771

The HTMLElement property **`hidden`** reflects the value of the element's hidden attribute.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/hidden)

###### Inherited from

`ElementBase.hidden`

##### id

```ts
id: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13564

The **`id`** property of the Element interface represents the element's identifier, reflecting the id global attribute.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/id)

###### Inherited from

`ElementBase.id`

##### inert

```ts
inert: boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17777

The HTMLElement property **`inert`** reflects the value of the element's inert attribute. It is a boolean value that, when present, makes the browser "ignore" user input events for the element, including focus events and events from assistive technologies. The browser may also ignore page search and text selection in the element. This can be useful when building UIs such as modals where you would want to "trap" the focus inside the modal when it's visible.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/inert)

###### Inherited from

`ElementBase.inert`

##### innerHTML

```ts
innerHTML: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13570

The **`innerHTML`** property of the Element interface gets or sets the HTML or XML markup contained within the element, omitting any shadow roots in both cases.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/innerHTML)

###### Inherited from

`ElementBase.innerHTML`

##### innerText

```ts
innerText: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17783

The **`innerText`** property of the HTMLElement interface represents the rendered text content of a node and its descendants.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/innerText)

###### Inherited from

`ElementBase.innerText`

##### inputMode

```ts
inputMode: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13940

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/inputMode)

###### Inherited from

`ElementBase.inputMode`

##### isConnected

```ts
readonly isConnected: boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26059

The read-only **`isConnected`** property of the Node interface returns a boolean indicating whether the node is connected (directly or indirectly) to a Document object.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/isConnected)

###### Inherited from

`ElementBase.isConnected`

##### isContentEditable

```ts
readonly isContentEditable: boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13942

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/isContentEditable)

###### Inherited from

`ElementBase.isContentEditable`

##### lang

```ts
lang: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17789

The **`lang`** property of the HTMLElement interface indicates the base language of an element's attribute values and text content, in the form of a BCP 47 language tag. It reflects the element's lang attribute; the xml:lang attribute does not affect this property.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/lang)

###### Inherited from

`ElementBase.lang`

##### lastChild

```ts
readonly lastChild: ChildNode | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26065

The read-only **`lastChild`** property of the Node interface returns the last child of the node, or null if there are no child nodes.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/lastChild)

###### Inherited from

`ElementBase.lastChild`

##### lastElementChild

```ts
readonly lastElementChild: Element | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27062

Returns the last child that is an element, and null otherwise.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/lastElementChild)

###### Inherited from

`ElementBase.lastElementChild`

##### localName

```ts
readonly localName: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13576

The **`Element.localName`** read-only property returns the local part of the qualified name of an element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/localName)

###### Inherited from

`ElementBase.localName`

##### meta

```ts
meta: AnimaMeta = {};
```

Defined in: [packages/player/src/element.ts:151](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L151)

Descriptive information from the last `.anima` file loaded.

##### namespaceURI

```ts
readonly namespaceURI: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13582

The **`Element.namespaceURI`** read-only property returns the namespace URI of the element, or null if the element is not in a namespace.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/namespaceURI)

###### Inherited from

`ElementBase.namespaceURI`

##### nextElementSibling

```ts
readonly nextElementSibling: Element | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26380

Returns the first following sibling that is an element, and null otherwise.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/CharacterData/nextElementSibling)

###### Inherited from

`ElementBase.nextElementSibling`

##### nextSibling

```ts
readonly nextSibling: ChildNode | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26071

The read-only **`nextSibling`** property of the Node interface returns the node immediately following the specified one in their parent's childNodes, or returns null if the specified node is the last child in the parent element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/nextSibling)

###### Inherited from

`ElementBase.nextSibling`

##### nodeName

```ts
readonly nodeName: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26077

The read-only **`nodeName`** property of Node returns the name of the current node as a string.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/nodeName)

###### Inherited from

`ElementBase.nodeName`

##### nodeType

```ts
readonly nodeType: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26083

The read-only **`nodeType`** property of a Node interface is an integer that identifies what the node is. It distinguishes different kinds of nodes from each other, such as elements, text, and comments.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/nodeType)

###### Inherited from

`ElementBase.nodeType`

##### nodeValue

```ts
nodeValue: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26089

The **`nodeValue`** property of the Node interface returns or sets the value of the current node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/nodeValue)

###### Inherited from

`ElementBase.nodeValue`

##### nonce

```ts
nonce: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:20126

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/nonce)

###### Inherited from

`ElementBase.nonce`

##### NOTATION\_NODE

```ts
readonly NOTATION_NODE: 12;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26229

###### Inherited from

`ElementBase.NOTATION_NODE`

##### offsetHeight

```ts
readonly offsetHeight: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17795

The **`offsetHeight`** read-only property of the HTMLElement interface returns the height of an element, including vertical padding and borders, as an integer.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/offsetHeight)

###### Inherited from

`ElementBase.offsetHeight`

##### offsetLeft

```ts
readonly offsetLeft: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17801

The **`offsetLeft`** read-only property of the HTMLElement interface returns the number of pixels that the upper left corner of the current element is offset to the left within the HTMLElement.offsetParent node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/offsetLeft)

###### Inherited from

`ElementBase.offsetLeft`

##### offsetParent

```ts
readonly offsetParent: Element | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17807

The **`HTMLElement.offsetParent`** read-only property returns a reference to the element which is the closest (nearest in the containment hierarchy) positioned ancestor element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/offsetParent)

###### Inherited from

`ElementBase.offsetParent`

##### offsetTop

```ts
readonly offsetTop: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17813

The **`offsetTop`** read-only property of the HTMLElement interface returns the distance from the outer border of the current element (including its margin) to the top padding edge of the offsetParent, the closest positioned ancestor element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/offsetTop)

###### Inherited from

`ElementBase.offsetTop`

##### offsetWidth

```ts
readonly offsetWidth: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17819

The **`offsetWidth`** read-only property of the HTMLElement interface returns the layout width of an element as an integer.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/offsetWidth)

###### Inherited from

`ElementBase.offsetWidth`

##### onabort

```ts
onabort: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16764

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/abort_event)

###### Inherited from

`ElementBase.onabort`

##### onanimationcancel

```ts
onanimationcancel: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16766

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/animationcancel_event)

###### Inherited from

`ElementBase.onanimationcancel`

##### onanimationend

```ts
onanimationend: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16768

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/animationend_event)

###### Inherited from

`ElementBase.onanimationend`

##### onanimationiteration

```ts
onanimationiteration: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16770

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/animationiteration_event)

###### Inherited from

`ElementBase.onanimationiteration`

##### onanimationstart

```ts
onanimationstart: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16772

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/animationstart_event)

###### Inherited from

`ElementBase.onanimationstart`

##### onauxclick

```ts
onauxclick: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16774

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/auxclick_event)

###### Inherited from

`ElementBase.onauxclick`

##### onbeforeinput

```ts
onbeforeinput: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16776

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/beforeinput_event)

###### Inherited from

`ElementBase.onbeforeinput`

##### onbeforematch

```ts
onbeforematch: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16778

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/beforematch_event)

###### Inherited from

`ElementBase.onbeforematch`

##### onbeforetoggle

```ts
onbeforetoggle: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16780

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/beforetoggle_event)

###### Inherited from

`ElementBase.onbeforetoggle`

##### onblur

```ts
onblur: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16782

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/blur_event)

###### Inherited from

`ElementBase.onblur`

##### oncancel

```ts
oncancel: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16784

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLDialogElement/cancel_event)

###### Inherited from

`ElementBase.oncancel`

##### oncanplay

```ts
oncanplay: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16786

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/canplay_event)

###### Inherited from

`ElementBase.oncanplay`

##### oncanplaythrough

```ts
oncanplaythrough: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16788

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/canplaythrough_event)

###### Inherited from

`ElementBase.oncanplaythrough`

##### onchange

```ts
onchange: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16790

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/change_event)

###### Inherited from

`ElementBase.onchange`

##### onclick

```ts
onclick: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16792

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/click_event)

###### Inherited from

`ElementBase.onclick`

##### onclose

```ts
onclose: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16794

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLDialogElement/close_event)

###### Inherited from

`ElementBase.onclose`

##### oncommand

```ts
oncommand: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16796

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/command_event)

###### Inherited from

`ElementBase.oncommand`

##### oncontextlost

```ts
oncontextlost: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16798

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLCanvasElement/contextlost_event)

###### Inherited from

`ElementBase.oncontextlost`

##### oncontextmenu

```ts
oncontextmenu: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16800

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/contextmenu_event)

###### Inherited from

`ElementBase.oncontextmenu`

##### oncontextrestored

```ts
oncontextrestored: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16802

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLCanvasElement/contextrestored_event)

###### Inherited from

`ElementBase.oncontextrestored`

##### oncopy

```ts
oncopy: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16804

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/copy_event)

###### Inherited from

`ElementBase.oncopy`

##### oncuechange

```ts
oncuechange: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16806

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLTrackElement/cuechange_event)

###### Inherited from

`ElementBase.oncuechange`

##### oncut

```ts
oncut: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16808

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/cut_event)

###### Inherited from

`ElementBase.oncut`

##### ondblclick

```ts
ondblclick: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16810

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/dblclick_event)

###### Inherited from

`ElementBase.ondblclick`

##### ondrag

```ts
ondrag: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16812

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/drag_event)

###### Inherited from

`ElementBase.ondrag`

##### ondragend

```ts
ondragend: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16814

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/dragend_event)

###### Inherited from

`ElementBase.ondragend`

##### ondragenter

```ts
ondragenter: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16816

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/dragenter_event)

###### Inherited from

`ElementBase.ondragenter`

##### ondragleave

```ts
ondragleave: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16818

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/dragleave_event)

###### Inherited from

`ElementBase.ondragleave`

##### ondragover

```ts
ondragover: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16820

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/dragover_event)

###### Inherited from

`ElementBase.ondragover`

##### ondragstart

```ts
ondragstart: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16822

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/dragstart_event)

###### Inherited from

`ElementBase.ondragstart`

##### ondrop

```ts
ondrop: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16824

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/drop_event)

###### Inherited from

`ElementBase.ondrop`

##### ondurationchange

```ts
ondurationchange: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16826

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/durationchange_event)

###### Inherited from

`ElementBase.ondurationchange`

##### onemptied

```ts
onemptied: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16828

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/emptied_event)

###### Inherited from

`ElementBase.onemptied`

##### onended

```ts
onended: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16830

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/ended_event)

###### Inherited from

`ElementBase.onended`

##### onerror

```ts
onerror: OnErrorEventHandler;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16832

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/error_event)

###### Inherited from

`ElementBase.onerror`

##### onfocus

```ts
onfocus: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16834

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/focus_event)

###### Inherited from

`ElementBase.onfocus`

##### onformdata

```ts
onformdata: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16836

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/formdata_event)

###### Inherited from

`ElementBase.onformdata`

##### onfullscreenchange

```ts
onfullscreenchange: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13584

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/fullscreenchange_event)

###### Inherited from

`ElementBase.onfullscreenchange`

##### onfullscreenerror

```ts
onfullscreenerror: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13586

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/fullscreenerror_event)

###### Inherited from

`ElementBase.onfullscreenerror`

##### ongotpointercapture

```ts
ongotpointercapture: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16838

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/gotpointercapture_event)

###### Inherited from

`ElementBase.ongotpointercapture`

##### oninput

```ts
oninput: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16840

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/input_event)

###### Inherited from

`ElementBase.oninput`

##### oninvalid

```ts
oninvalid: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16842

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLInputElement/invalid_event)

###### Inherited from

`ElementBase.oninvalid`

##### onkeydown

```ts
onkeydown: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16844

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/keydown_event)

###### Inherited from

`ElementBase.onkeydown`

##### ~~onkeypress~~

```ts
onkeypress: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16850

###### Deprecated

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/keypress_event)

###### Inherited from

`ElementBase.onkeypress`

##### onkeyup

```ts
onkeyup: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16852

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/keyup_event)

###### Inherited from

`ElementBase.onkeyup`

##### onload

```ts
onload: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16854

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/load_event)

###### Inherited from

`ElementBase.onload`

##### onloadeddata

```ts
onloadeddata: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16856

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/loadeddata_event)

###### Inherited from

`ElementBase.onloadeddata`

##### onloadedmetadata

```ts
onloadedmetadata: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16858

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/loadedmetadata_event)

###### Inherited from

`ElementBase.onloadedmetadata`

##### onloadstart

```ts
onloadstart: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16860

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/loadstart_event)

###### Inherited from

`ElementBase.onloadstart`

##### onlostpointercapture

```ts
onlostpointercapture: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16862

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/lostpointercapture_event)

###### Inherited from

`ElementBase.onlostpointercapture`

##### onmousedown

```ts
onmousedown: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16864

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/mousedown_event)

###### Inherited from

`ElementBase.onmousedown`

##### onmouseenter

```ts
onmouseenter: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16866

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/mouseenter_event)

###### Inherited from

`ElementBase.onmouseenter`

##### onmouseleave

```ts
onmouseleave: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16868

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/mouseleave_event)

###### Inherited from

`ElementBase.onmouseleave`

##### onmousemove

```ts
onmousemove: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16870

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/mousemove_event)

###### Inherited from

`ElementBase.onmousemove`

##### onmouseout

```ts
onmouseout: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16872

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/mouseout_event)

###### Inherited from

`ElementBase.onmouseout`

##### onmouseover

```ts
onmouseover: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16874

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/mouseover_event)

###### Inherited from

`ElementBase.onmouseover`

##### onmouseup

```ts
onmouseup: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16876

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/mouseup_event)

###### Inherited from

`ElementBase.onmouseup`

##### onpaste

```ts
onpaste: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16878

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/paste_event)

###### Inherited from

`ElementBase.onpaste`

##### onpause

```ts
onpause: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16880

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/pause_event)

###### Inherited from

`ElementBase.onpause`

##### onplay

```ts
onplay: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16882

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/play_event)

###### Inherited from

`ElementBase.onplay`

##### onplaying

```ts
onplaying: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16884

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/playing_event)

###### Inherited from

`ElementBase.onplaying`

##### onpointercancel

```ts
onpointercancel: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16886

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/pointercancel_event)

###### Inherited from

`ElementBase.onpointercancel`

##### onpointerdown

```ts
onpointerdown: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16888

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/pointerdown_event)

###### Inherited from

`ElementBase.onpointerdown`

##### onpointerenter

```ts
onpointerenter: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16890

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/pointerenter_event)

###### Inherited from

`ElementBase.onpointerenter`

##### onpointerleave

```ts
onpointerleave: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16892

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/pointerleave_event)

###### Inherited from

`ElementBase.onpointerleave`

##### onpointermove

```ts
onpointermove: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16894

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/pointermove_event)

###### Inherited from

`ElementBase.onpointermove`

##### onpointerout

```ts
onpointerout: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16896

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/pointerout_event)

###### Inherited from

`ElementBase.onpointerout`

##### onpointerover

```ts
onpointerover: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16898

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/pointerover_event)

###### Inherited from

`ElementBase.onpointerover`

##### onpointerrawupdate

```ts
onpointerrawupdate: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16904

Available only in secure contexts.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/pointerrawupdate_event)

###### Inherited from

`ElementBase.onpointerrawupdate`

##### onpointerup

```ts
onpointerup: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16906

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/pointerup_event)

###### Inherited from

`ElementBase.onpointerup`

##### onprogress

```ts
onprogress: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16908

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/progress_event)

###### Inherited from

`ElementBase.onprogress`

##### onratechange

```ts
onratechange: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16910

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/ratechange_event)

###### Inherited from

`ElementBase.onratechange`

##### onreset

```ts
onreset: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16912

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/reset_event)

###### Inherited from

`ElementBase.onreset`

##### onresize

```ts
onresize: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16914

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLVideoElement/resize_event)

###### Inherited from

`ElementBase.onresize`

##### onscroll

```ts
onscroll: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16916

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/scroll_event)

###### Inherited from

`ElementBase.onscroll`

##### onscrollend

```ts
onscrollend: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16918

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/scrollend_event)

###### Inherited from

`ElementBase.onscrollend`

##### onsecuritypolicyviolation

```ts
onsecuritypolicyviolation: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16920

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/securitypolicyviolation_event)

###### Inherited from

`ElementBase.onsecuritypolicyviolation`

##### onseeked

```ts
onseeked: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16922

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/seeked_event)

###### Inherited from

`ElementBase.onseeked`

##### onseeking

```ts
onseeking: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16924

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/seeking_event)

###### Inherited from

`ElementBase.onseeking`

##### onselect

```ts
onselect: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16926

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLInputElement/select_event)

###### Inherited from

`ElementBase.onselect`

##### onselectionchange

```ts
onselectionchange: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16928

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/selectionchange_event)

###### Inherited from

`ElementBase.onselectionchange`

##### onselectstart

```ts
onselectstart: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16930

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/selectstart_event)

###### Inherited from

`ElementBase.onselectstart`

##### onslotchange

```ts
onslotchange: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16932

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLSlotElement/slotchange_event)

###### Inherited from

`ElementBase.onslotchange`

##### onstalled

```ts
onstalled: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16934

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/stalled_event)

###### Inherited from

`ElementBase.onstalled`

##### onsubmit

```ts
onsubmit: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16936

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/submit_event)

###### Inherited from

`ElementBase.onsubmit`

##### onsuspend

```ts
onsuspend: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16938

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/suspend_event)

###### Inherited from

`ElementBase.onsuspend`

##### ontimeupdate

```ts
ontimeupdate: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16940

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/timeupdate_event)

###### Inherited from

`ElementBase.ontimeupdate`

##### ontoggle

```ts
ontoggle: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16942

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/toggle_event)

###### Inherited from

`ElementBase.ontoggle`

##### ontouchcancel?

```ts
ontouchcancel?: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16944

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/touchcancel_event)

###### Inherited from

`ElementBase.ontouchcancel`

##### ontouchend?

```ts
ontouchend?: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16946

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/touchend_event)

###### Inherited from

`ElementBase.ontouchend`

##### ontouchmove?

```ts
ontouchmove?: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16948

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/touchmove_event)

###### Inherited from

`ElementBase.ontouchmove`

##### ontouchstart?

```ts
ontouchstart?: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16950

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/touchstart_event)

###### Inherited from

`ElementBase.ontouchstart`

##### ontransitioncancel

```ts
ontransitioncancel: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16952

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/transitioncancel_event)

###### Inherited from

`ElementBase.ontransitioncancel`

##### ontransitionend

```ts
ontransitionend: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16954

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/transitionend_event)

###### Inherited from

`ElementBase.ontransitionend`

##### ontransitionrun

```ts
ontransitionrun: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16956

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/transitionrun_event)

###### Inherited from

`ElementBase.ontransitionrun`

##### ontransitionstart

```ts
ontransitionstart: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16958

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/transitionstart_event)

###### Inherited from

`ElementBase.ontransitionstart`

##### onvolumechange

```ts
onvolumechange: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16960

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/volumechange_event)

###### Inherited from

`ElementBase.onvolumechange`

##### onwaiting

```ts
onwaiting: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16962

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/waiting_event)

###### Inherited from

`ElementBase.onwaiting`

##### ~~onwebkitanimationend~~

```ts
onwebkitanimationend: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16968

###### Deprecated

This is a legacy alias of `onanimationend`.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/animationend_event)

###### Inherited from

`ElementBase.onwebkitanimationend`

##### ~~onwebkitanimationiteration~~

```ts
onwebkitanimationiteration: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16974

###### Deprecated

This is a legacy alias of `onanimationiteration`.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/animationiteration_event)

###### Inherited from

`ElementBase.onwebkitanimationiteration`

##### ~~onwebkitanimationstart~~

```ts
onwebkitanimationstart: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16980

###### Deprecated

This is a legacy alias of `onanimationstart`.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/animationstart_event)

###### Inherited from

`ElementBase.onwebkitanimationstart`

##### ~~onwebkittransitionend~~

```ts
onwebkittransitionend: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16986

###### Deprecated

This is a legacy alias of `ontransitionend`.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/transitionend_event)

###### Inherited from

`ElementBase.onwebkittransitionend`

##### onwheel

```ts
onwheel: ((this, ev) => any) | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:16988

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/wheel_event)

###### Inherited from

`ElementBase.onwheel`

##### outerHTML

```ts
outerHTML: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13592

The **`outerHTML`** attribute of the Element interface gets or sets the HTML or XML markup of the element and its descendants, omitting any shadow roots in both cases.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/outerHTML)

###### Inherited from

`ElementBase.outerHTML`

##### outerText

```ts
outerText: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17825

The **`outerText`** property of the HTMLElement interface returns the same value as HTMLElement.innerText. When used as a setter it replaces the whole current node with the given text (this differs from innerText, which replaces the content inside the current node).

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/outerText)

###### Inherited from

`ElementBase.outerText`

##### ownerDocument

```ts
readonly ownerDocument: Document;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13593

The read-only **`ownerDocument`** property of the Node interface returns the top-level document object of the node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/ownerDocument)

###### Inherited from

`ElementBase.ownerDocument`

##### parentElement

```ts
readonly parentElement: HTMLElement | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26101

The read-only **`parentElement`** property of Node interface returns the DOM node's parent Element, or null if the node either has no parent, or its parent isn't a DOM Element. Node.parentNode on the other hand returns any kind of parent, regardless of its type.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/parentElement)

###### Inherited from

`ElementBase.parentElement`

##### parentNode

```ts
readonly parentNode: ParentNode | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26107

The read-only **`parentNode`** property of the Node interface returns the parent of the specified node in the DOM tree.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/parentNode)

###### Inherited from

`ElementBase.parentNode`

##### popover

```ts
popover: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17831

The **`popover`** property of the HTMLElement interface gets and sets an element's popover state via JavaScript ("auto", "hint", or "manual"), and can be used for feature detection.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/popover)

###### Inherited from

`ElementBase.popover`

##### prefix

```ts
readonly prefix: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13606

The **`Element.prefix`** read-only property returns the namespace prefix of the specified element, or null if no prefix is specified.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/prefix)

###### Inherited from

`ElementBase.prefix`

##### previousElementSibling

```ts
readonly previousElementSibling: Element | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26386

Returns the first preceding sibling that is an element, and null otherwise.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/CharacterData/previousElementSibling)

###### Inherited from

`ElementBase.previousElementSibling`

##### previousSibling

```ts
readonly previousSibling: ChildNode | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26113

The read-only **`previousSibling`** property of the Node interface returns the node immediately preceding the specified one in its parent's childNodes list, or null if the specified node is the first in that list.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/previousSibling)

###### Inherited from

`ElementBase.previousSibling`

##### PROCESSING\_INSTRUCTION\_NODE

```ts
readonly PROCESSING_INSTRUCTION_NODE: 7;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26220

node is a ProcessingInstruction node.

###### Inherited from

`ElementBase.PROCESSING_INSTRUCTION_NODE`

##### role

```ts
role: string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3344

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/role)

###### Inherited from

`ElementBase.role`

##### scrollHeight

```ts
readonly scrollHeight: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13612

The **`scrollHeight`** read-only property of the Element interface is a measurement of the height of an element's content, including content not visible on the screen due to overflow.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/scrollHeight)

###### Inherited from

`ElementBase.scrollHeight`

##### scrollLeft

```ts
scrollLeft: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13618

The **`scrollLeft`** property of the Element interface gets or sets the number of pixels by which an element's content is scrolled from its left edge. This value is subpixel precise in modern browsers, meaning that it isn't necessarily a whole number.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/scrollLeft)

###### Inherited from

`ElementBase.scrollLeft`

##### scrollTop

```ts
scrollTop: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13624

The **`scrollTop`** property of the Element interface gets or sets the number of pixels by which an element's content is scrolled from its top edge. This value is subpixel precise in modern browsers, meaning that it isn't necessarily a whole number.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/scrollTop)

###### Inherited from

`ElementBase.scrollTop`

##### scrollWidth

```ts
readonly scrollWidth: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13630

The **`scrollWidth`** read-only property of the Element interface is a measurement of the width of an element's content, including content not visible on the screen due to overflow.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/scrollWidth)

###### Inherited from

`ElementBase.scrollWidth`

##### shadowRoot

```ts
readonly shadowRoot: ShadowRoot | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13636

The **`Element.shadowRoot`** read-only property represents the shadow root hosted by the element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/shadowRoot)

###### Inherited from

`ElementBase.shadowRoot`

##### slot

```ts
slot: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13642

The **`slot`** property of the Element interface returns the name of the shadow DOM slot the element is inserted in.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/slot)

###### Inherited from

`ElementBase.slot`

##### spellcheck

```ts
spellcheck: boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17837

The **`spellcheck`** property of the HTMLElement interface represents a boolean value that controls the spell-checking hint. It is available on all HTML elements, though it doesn't affect all of them.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/spellcheck)

###### Inherited from

`ElementBase.spellcheck`

##### tabIndex

```ts
tabIndex: number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:20128

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/tabIndex)

###### Inherited from

`ElementBase.tabIndex`

##### tagName

```ts
readonly tagName: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13648

The **`tagName`** read-only property of the Element interface returns the tag name of the element on which it's called.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/tagName)

###### Inherited from

`ElementBase.tagName`

##### TEXT\_NODE

```ts
readonly TEXT_NODE: 3;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26214

node is a Text node.

###### Inherited from

`ElementBase.TEXT_NODE`

##### title

```ts
title: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17843

The **`HTMLElement.title`** property represents the title of the element: the text usually displayed in a 'tooltip' popup when the mouse is over the node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/title)

###### Inherited from

`ElementBase.title`

##### translate

```ts
translate: boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17849

The **`translate`** property of the HTMLElement interface indicates whether an element's attribute values and the values of its Text node children are to be translated when the page is localized, or whether to leave them unchanged.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/translate)

###### Inherited from

`ElementBase.translate`

##### view

```ts
view: ViewOptions = {};
```

Defined in: [packages/player/src/element.ts:149](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L149)

Zoom, pan and axis direction used when drawing.

##### writingSuggestions

```ts
writingSuggestions: string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17855

The **`writingSuggestions`** property of the HTMLElement interface is a string indicating if browser-provided writing suggestions should be enabled under the scope of the element or not.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/writingSuggestions)

###### Inherited from

`ElementBase.writingSuggestions`

##### observedAttributes

```ts
readonly static observedAttributes: string[];
```

Defined in: [packages/player/src/element.ts:146](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L146)

Attributes the element reacts to.

#### Accessors

##### backend

###### Get Signature

```ts
get backend(): RendererBackend | null;
```

Defined in: [packages/player/src/element.ts:264](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L264)

The graphics API drawing the avatar, set with the `renderer` attribute:
`webgl2` (the default), `webgpu`, or `auto` (WebGPU when available).

###### Returns

[`RendererBackend`](../renderer/renderer.md#rendererbackend-1) \| `null`

The API in use, or null before the renderer has started.

##### chatter

###### Get Signature

```ts
get chatter(): boolean;
```

Defined in: [packages/player/src/element.ts:402](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L402)

Whether the mouth babbles while the state is `talking` and nothing else
drives it: no audio attached and no text being spoken. Apps that show a
reply as text and just set `state` (or `mood`) to `talking` get a moving
mouth this way. Set the `chatter="off"` attribute or this to false when
the mouth should stay still instead.

###### Returns

`boolean`

True by default.

###### Set Signature

```ts
set chatter(value): void;
```

Defined in: [packages/player/src/element.ts:407](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L407)

Turns chatter on or off.

###### Parameters

###### value

`boolean`

###### Returns

`void`

##### classList

###### Get Signature

```ts
get classList(): DOMTokenList;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13520

The read-only **`classList`** property of the Element interface contains a live DOMTokenList collection representing the class attribute of the element. This can then be used to manipulate the class list.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/classList)

###### Returns

`DOMTokenList`

###### Set Signature

```ts
set classList(value): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13521

###### Parameters

###### value

`string`

###### Returns

`void`

###### Inherited from

`ElementBase.classList`

##### idle

###### Get Signature

```ts
get idle(): boolean;
```

Defined in: [packages/player/src/element.ts:192](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L192)

Whether idle movement (breathing, blinking, drift, eye movement) is running.

###### Returns

`boolean`

The current setting.

###### Set Signature

```ts
set idle(value): void;
```

Defined in: [packages/player/src/element.ts:197](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L197)

Turns idle movement on or off. Gestures and cues work either way.

###### Parameters

###### value

`boolean`

###### Returns

`void`

##### model

###### Get Signature

```ts
get model(): Model | null;
```

Defined in: [packages/player/src/element.ts:183](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L183)

The current model.

###### Returns

[`Model`](../core/model.md#model) \| `null`

The model, or null before one is loaded.

##### mood

###### Get Signature

```ts
get mood(): string;
```

Defined in: [packages/player/src/element.ts:417](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L417)

The mood last shown with the `mood` attribute or property, or an empty
string.

###### Returns

`string`

The mood.

###### Set Signature

```ts
set mood(value): void;
```

Defined in: [packages/player/src/element.ts:427](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L427)

Shows a mood an app tracks: a state (`thinking`) with a resting face, or
an expression such as `happy` or `concerned` (a similar one when the
model lacks it) with a gesture that fits, such as a tilt for `curious`.
See `moodPlan` in `@vis-anima/bridge`. An empty string clears it.

###### Parameters

###### value

`string`

###### Returns

`void`

##### part

###### Get Signature

```ts
get part(): DOMTokenList;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13599

The read-only **`part`** property of the Element interface contains a DOMTokenList object representing the part identifier(s) of the element. It reflects the element's part content attribute. These can be used to style parts of a shadow DOM, via the ::part pseudo-element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/part)

###### Returns

`DOMTokenList`

###### Set Signature

```ts
set part(value): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13600

###### Parameters

###### value

`string`

###### Returns

`void`

###### Inherited from

`ElementBase.part`

##### state

###### Get Signature

```ts
get state(): AvatarState;
```

Defined in: [packages/player/src/element.ts:383](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L383)

The conversational state: `idle`, `listening`, `thinking` or `talking`.
Each has its own posture, gaze and liveliness. Set it from what your app
is doing, e.g. `thinking` while waiting for the LLM.

###### Returns

[`AvatarState`](index.md#avatarstate)

The current state.

###### Set Signature

```ts
set state(value): void;
```

Defined in: [packages/player/src/element.ts:388](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L388)

Changes the conversational state; the change cross-fades.

###### Parameters

###### value

[`AvatarState`](index.md#avatarstate)

###### Returns

`void`

##### style

###### Get Signature

```ts
get style(): CSSStyleDeclaration;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13930

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/style)

###### Returns

`CSSStyleDeclaration`

###### Set Signature

```ts
set style(cssText): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13931

###### Parameters

###### cssText

`string`

###### Returns

`void`

###### Inherited from

`ElementBase.style`

##### textContent

###### Get Signature

```ts
get textContent(): string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13913

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/textContent)

###### Returns

`string`

###### Set Signature

```ts
set textContent(value): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13914

The **`textContent`** property of the Node interface represents the text content of the node and its descendants.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/textContent)

###### Parameters

###### value

`string` \| `null`

###### Returns

`void`

###### Inherited from

`ElementBase.textContent`

#### Methods

##### abilities()

```ts
abilities(): ListedAbilities;
```

Defined in: [packages/player/src/element.ts:438](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L438)

The current model's expression and motion names.

###### Returns

[`ListedAbilities`](index.md#listedabilities)

The names; empty lists when no model is loaded.

##### addEventListener()

###### Call Signature

```ts
addEventListener<K>(
   type, 
   listener, 
   options?
): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17886

###### Type Parameters

###### K

`K` *extends* keyof `HTMLElementEventMap`

###### Parameters

###### type

`K`

###### listener

(`this`, `ev`) => `any`

###### options?

`boolean` \| `AddEventListenerOptions`

###### Returns

`void`

###### Inherited from

`ElementBase.addEventListener`

###### Call Signature

```ts
addEventListener(
   type, 
   listener, 
   options?
): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17887

###### Parameters

###### type

`string`

###### listener

`EventListenerOrEventListenerObject`

###### options?

`boolean` \| `AddEventListenerOptions`

###### Returns

`void`

###### Inherited from

`ElementBase.addEventListener`

##### after()

```ts
after(...nodes): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:10657

Inserts nodes just after node, while replacing strings in nodes with equivalent Text nodes.

Throws a "HierarchyRequestError" DOMException if the constraints of the node tree are violated.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/CharacterData/after)

###### Parameters

###### nodes

...(`string` \| `Node`)[]

###### Returns

`void`

###### Inherited from

`ElementBase.after`

##### animate()

```ts
animate(keyframes, options?): Animation;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3556

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/animate)

###### Parameters

###### keyframes

`Keyframe`[] \| `PropertyIndexedKeyframes` \| `null`

###### options?

`number` \| `KeyframeAnimationOptions`

###### Returns

`Animation`

###### Inherited from

`ElementBase.animate`

##### append()

```ts
append(...nodes): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27070

Inserts nodes after the last child of node, while replacing strings in nodes with equivalent Text nodes.

Throws a "HierarchyRequestError" DOMException if the constraints of the node tree are violated.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/append)

###### Parameters

###### nodes

...(`string` \| `Node`)[]

###### Returns

`void`

###### Inherited from

`ElementBase.append`

##### appendChild()

```ts
appendChild<T>(node): T;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26125

The **`appendChild()`** method of the Node interface adds a node to the end of the list of children of a specified parent node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/appendChild)

###### Type Parameters

###### T

`T` *extends* `Node`

###### Parameters

###### node

`T`

###### Returns

`T`

###### Inherited from

`ElementBase.appendChild`

##### attachAudio()

```ts
attachAudio(source, options?): () => void;
```

Defined in: [packages/player/src/element.ts:487](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L487)

Moves the mouth with an audio source, such as the `<audio>` element playing
text-to-speech output. Replaces any audio attached before.

###### Parameters

###### source

[`LipSyncSource`](lip-sync.md#lipsyncsource)

An `<audio>`/`<video>` element (still heard), a media stream, or an audio node.

###### options?

[`AudioLipSyncOptions`](lip-sync.md#audiolipsyncoptions) = `{}`

Audio context and sensitivity.

###### Returns

A function that detaches the audio again.

() => `void`

##### attachInternals()

```ts
attachInternals(): ElementInternals;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17861

The **`HTMLElement.attachInternals()`** method returns an ElementInternals object. This method allows a custom element to participate in HTML forms. The ElementInternals interface provides utilities for working with these elements in the same way you would work with any standard HTML form element, and also exposes the Accessibility Object Model to the element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/attachInternals)

###### Returns

`ElementInternals`

###### Inherited from

`ElementBase.attachInternals`

##### attachShadow()

```ts
attachShadow(init): ShadowRoot;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13654

The **`Element.attachShadow()`** method attaches a shadow DOM tree to the specified element and returns a reference to its ShadowRoot.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/attachShadow)

###### Parameters

###### init

`ShadowRootInit`

###### Returns

`ShadowRoot`

###### Inherited from

`ElementBase.attachShadow`

##### attributeChangedCallback()

```ts
attributeChangedCallback(
   name, 
   old, 
   value
): void;
```

Defined in: [packages/player/src/element.ts:222](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L222)

Called by the browser when an observed attribute changes.

###### Parameters

###### name

`string`

Attribute name.

###### old

`string` \| `null`

Previous value.

###### value

`string` \| `null`

New value.

###### Returns

`void`

##### before()

```ts
before(...nodes): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:10665

Inserts nodes just before node, while replacing strings in nodes with equivalent Text nodes.

Throws a "HierarchyRequestError" DOMException if the constraints of the node tree are violated.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/CharacterData/before)

###### Parameters

###### nodes

...(`string` \| `Node`)[]

###### Returns

`void`

###### Inherited from

`ElementBase.before`

##### blur()

```ts
blur(): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:20130

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/blur)

###### Returns

`void`

###### Inherited from

`ElementBase.blur`

##### checkVisibility()

```ts
checkVisibility(options?): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13660

The **`checkVisibility()`** method of the Element interface checks whether the element is visible.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/checkVisibility)

###### Parameters

###### options?

`CheckVisibilityOptions`

###### Returns

`boolean`

###### Inherited from

`ElementBase.checkVisibility`

##### click()

```ts
click(): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17867

The **`HTMLElement.click()`** method simulates a mouse click on an element. When called on an element, the element's click event is fired (unless its disabled attribute is set).

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/click)

###### Returns

`void`

###### Inherited from

`ElementBase.click`

##### cloneNode()

```ts
cloneNode(subtree?): Node;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26131

The **`cloneNode()`** method of the Node interface returns a duplicate of the node on which this method was called. Its parameter controls if the subtree contained in the node is also cloned or not.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/cloneNode)

###### Parameters

###### subtree?

`boolean`

###### Returns

`Node`

###### Inherited from

`ElementBase.cloneNode`

##### closest()

###### Call Signature

```ts
closest<K>(selector): HTMLElementTagNameMap[K] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13666

The **`closest()`** method of the Element interface traverses the element and its parents (heading toward the document root) until it finds a node that matches the specified CSS selector.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/closest)

###### Type Parameters

###### K

`K` *extends* keyof `HTMLElementTagNameMap`

###### Parameters

###### selector

`K`

###### Returns

`HTMLElementTagNameMap`\[`K`\] \| `null`

###### Inherited from

`ElementBase.closest`

###### Call Signature

```ts
closest<K>(selector): SVGElementTagNameMap[K] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13667

###### Type Parameters

###### K

`K` *extends* keyof `SVGElementTagNameMap`

###### Parameters

###### selector

`K`

###### Returns

`SVGElementTagNameMap`\[`K`\] \| `null`

###### Inherited from

`ElementBase.closest`

###### Call Signature

```ts
closest<K>(selector): MathMLElementTagNameMap[K] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13668

###### Type Parameters

###### K

`K` *extends* keyof `MathMLElementTagNameMap`

###### Parameters

###### selector

`K`

###### Returns

`MathMLElementTagNameMap`\[`K`\] \| `null`

###### Inherited from

`ElementBase.closest`

###### Call Signature

```ts
closest<E>(selectors): E | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13669

###### Type Parameters

###### E

`E` *extends* `Element` = `Element`

###### Parameters

###### selectors

`string`

###### Returns

`E` \| `null`

###### Inherited from

`ElementBase.closest`

##### compareDocumentPosition()

```ts
compareDocumentPosition(other): number;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26137

The **`compareDocumentPosition()`** method of the Node interface reports the position of its argument node relative to the node on which it is called.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/compareDocumentPosition)

###### Parameters

###### other

`Node`

###### Returns

`number`

###### Inherited from

`ElementBase.compareDocumentPosition`

##### computedStyleMap()

```ts
computedStyleMap(): StylePropertyMapReadOnly;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13675

The **`computedStyleMap()`** method of the Element interface returns a StylePropertyMapReadOnly interface which provides a read-only representation of a CSS declaration block that is an alternative to CSSStyleDeclaration.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/computedStyleMap)

###### Returns

`StylePropertyMapReadOnly`

###### Inherited from

`ElementBase.computedStyleMap`

##### connectedCallback()

```ts
connectedCallback(): void;
```

Defined in: [packages/player/src/element.ts:203](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L203)

Called by the browser when the element is added to a page.

###### Returns

`void`

##### contains()

```ts
contains(other): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26143

The **`contains()`** method of the Node interface returns a boolean value indicating whether a node is a descendant of a given node, that is the node itself, one of its direct children (childNodes), one of the children's direct children, and so on.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/contains)

###### Parameters

###### other

`Node` \| `null`

###### Returns

`boolean`

###### Inherited from

`ElementBase.contains`

##### cueInstructions()

```ts
cueInstructions(): string;
```

Defined in: [packages/player/src/element.ts:465](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L465)

System-prompt text that teaches the LLM the inline cues this model
understands, such as `[happy]` or `[nod]`. Use with [VisAnimaElement.reply](#reply).

###### Returns

`string`

Instructions to add to the character's system prompt.

##### detachAudio()

```ts
detachAudio(): void;
```

Defined in: [packages/player/src/element.ts:497](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L497)

Stops following audio and hands the mouth back.

###### Returns

`void`

##### disconnectedCallback()

```ts
disconnectedCallback(): void;
```

Defined in: [packages/player/src/element.ts:243](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L243)

Called by the browser when the element is removed; frees GPU resources.

###### Returns

`void`

##### dispatchEvent()

```ts
dispatchEvent(event): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:14386

The **`dispatchEvent()`** method of the EventTarget sends an Event to the object, (synchronously) invoking the affected event listeners in the appropriate order. The normal event processing rules (including the capturing and optional bubbling phase) also apply to events dispatched manually with dispatchEvent().

[MDN Reference](https://developer.mozilla.org/docs/Web/API/EventTarget/dispatchEvent)

###### Parameters

###### event

`Event`

###### Returns

`boolean`

###### Inherited from

`ElementBase.dispatchEvent`

##### focus()

```ts
focus(options?): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:20132

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/focus)

###### Parameters

###### options?

`FocusOptions`

###### Returns

`void`

###### Inherited from

`ElementBase.focus`

##### getAnimations()

```ts
getAnimations(options?): Animation[];
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:3558

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getAnimations)

###### Parameters

###### options?

`GetAnimationsOptions`

###### Returns

`Animation`[]

###### Inherited from

`ElementBase.getAnimations`

##### getAttribute()

```ts
getAttribute(qualifiedName): string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13681

The **`getAttribute()`** method of the Element interface returns the value of a specified attribute on the element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getAttribute)

###### Parameters

###### qualifiedName

`string`

###### Returns

`string` \| `null`

###### Inherited from

`ElementBase.getAttribute`

##### getAttributeNames()

```ts
getAttributeNames(): string[];
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13693

The **`getAttributeNames()`** method of the Element interface returns the attribute names of the element as an Array of strings. If the element has no attributes it returns an empty array.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getAttributeNames)

###### Returns

`string`[]

###### Inherited from

`ElementBase.getAttributeNames`

##### getAttributeNode()

```ts
getAttributeNode(qualifiedName): Attr | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13699

Returns the specified attribute of the specified element, as an Attr node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getAttributeNode)

###### Parameters

###### qualifiedName

`string`

###### Returns

`Attr` \| `null`

###### Inherited from

`ElementBase.getAttributeNode`

##### getAttributeNodeNS()

```ts
getAttributeNodeNS(namespace, localName): Attr | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13705

The **`getAttributeNodeNS()`** method of the Element interface returns the namespaced Attr node of an element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getAttributeNodeNS)

###### Parameters

###### namespace

`string` \| `null`

###### localName

`string`

###### Returns

`Attr` \| `null`

###### Inherited from

`ElementBase.getAttributeNodeNS`

##### getAttributeNS()

```ts
getAttributeNS(namespace, localName): string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13687

The **`getAttributeNS()`** method of the Element interface returns the string value of the attribute with the specified namespace and name. If the named attribute does not exist, the value returned will either be null or "" (the empty string); see Notes for details.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getAttributeNS)

###### Parameters

###### namespace

`string` \| `null`

###### localName

`string`

###### Returns

`string` \| `null`

###### Inherited from

`ElementBase.getAttributeNS`

##### getBoundingClientRect()

```ts
getBoundingClientRect(): DOMRect;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13711

The **`Element.getBoundingClientRect()`** method returns a DOMRect object providing information about the size of an element and its position relative to the viewport.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getBoundingClientRect)

###### Returns

`DOMRect`

###### Inherited from

`ElementBase.getBoundingClientRect`

##### getClientRects()

```ts
getClientRects(): DOMRectList;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13717

The **`getClientRects()`** method of the Element interface returns a collection of DOMRect objects that indicate the bounding rectangles for each CSS border box in a client.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getClientRects)

###### Returns

`DOMRectList`

###### Inherited from

`ElementBase.getClientRects`

##### getElementsByClassName()

```ts
getElementsByClassName(classNames): HTMLCollectionOf<Element>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13723

The Element method **`getElementsByClassName()`** returns a live HTMLCollection which contains every descendant element which has the specified class name or names.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getElementsByClassName)

###### Parameters

###### classNames

`string`

###### Returns

`HTMLCollectionOf`\<`Element`\>

###### Inherited from

`ElementBase.getElementsByClassName`

##### getElementsByTagName()

###### Call Signature

```ts
getElementsByTagName<K>(qualifiedName): HTMLCollectionOf<HTMLElementTagNameMap[K]>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13729

The **`Element.getElementsByTagName()`** method returns a live HTMLCollection of elements with the given tag name.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getElementsByTagName)

###### Type Parameters

###### K

`K` *extends* keyof `HTMLElementTagNameMap`

###### Parameters

###### qualifiedName

`K`

###### Returns

`HTMLCollectionOf`\<`HTMLElementTagNameMap`\[`K`\]\>

###### Inherited from

`ElementBase.getElementsByTagName`

###### Call Signature

```ts
getElementsByTagName<K>(qualifiedName): HTMLCollectionOf<SVGElementTagNameMap[K]>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13730

###### Type Parameters

###### K

`K` *extends* keyof `SVGElementTagNameMap`

###### Parameters

###### qualifiedName

`K`

###### Returns

`HTMLCollectionOf`\<`SVGElementTagNameMap`\[`K`\]\>

###### Inherited from

`ElementBase.getElementsByTagName`

###### Call Signature

```ts
getElementsByTagName<K>(qualifiedName): HTMLCollectionOf<MathMLElementTagNameMap[K]>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13731

###### Type Parameters

###### K

`K` *extends* keyof `MathMLElementTagNameMap`

###### Parameters

###### qualifiedName

`K`

###### Returns

`HTMLCollectionOf`\<`MathMLElementTagNameMap`\[`K`\]\>

###### Inherited from

`ElementBase.getElementsByTagName`

###### Call Signature

```ts
getElementsByTagName<K>(qualifiedName): HTMLCollectionOf<HTMLElementDeprecatedTagNameMap[K]>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13733

###### Type Parameters

###### K

`K` *extends* keyof `HTMLElementDeprecatedTagNameMap`

###### Parameters

###### qualifiedName

`K`

###### Returns

`HTMLCollectionOf`\<`HTMLElementDeprecatedTagNameMap`\[`K`\]\>

###### Deprecated

###### Inherited from

`ElementBase.getElementsByTagName`

###### Call Signature

```ts
getElementsByTagName(qualifiedName): HTMLCollectionOf<Element>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13734

###### Parameters

###### qualifiedName

`string`

###### Returns

`HTMLCollectionOf`\<`Element`\>

###### Inherited from

`ElementBase.getElementsByTagName`

##### getElementsByTagNameNS()

###### Call Signature

```ts
getElementsByTagNameNS(namespaceURI, localName): HTMLCollectionOf<HTMLElement>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13740

The **`Element.getElementsByTagNameNS()`** method returns a live HTMLCollection of elements with the given tag name belonging to the given namespace. It is similar to Document.getElementsByTagNameNS, except that its search is restricted to descendants of the specified element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getElementsByTagNameNS)

###### Parameters

###### namespaceURI

`"http://www.w3.org/1999/xhtml"`

###### localName

`string`

###### Returns

`HTMLCollectionOf`\<`HTMLElement`\>

###### Inherited from

`ElementBase.getElementsByTagNameNS`

###### Call Signature

```ts
getElementsByTagNameNS(namespaceURI, localName): HTMLCollectionOf<SVGElement>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13741

###### Parameters

###### namespaceURI

`"http://www.w3.org/2000/svg"`

###### localName

`string`

###### Returns

`HTMLCollectionOf`\<`SVGElement`\>

###### Inherited from

`ElementBase.getElementsByTagNameNS`

###### Call Signature

```ts
getElementsByTagNameNS(namespaceURI, localName): HTMLCollectionOf<MathMLElement>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13742

###### Parameters

###### namespaceURI

`"http://www.w3.org/1998/Math/MathML"`

###### localName

`string`

###### Returns

`HTMLCollectionOf`\<`MathMLElement`\>

###### Inherited from

`ElementBase.getElementsByTagNameNS`

###### Call Signature

```ts
getElementsByTagNameNS(namespace, localName): HTMLCollectionOf<Element>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13743

###### Parameters

###### namespace

`string` \| `null`

###### localName

`string`

###### Returns

`HTMLCollectionOf`\<`Element`\>

###### Inherited from

`ElementBase.getElementsByTagNameNS`

##### getHTML()

```ts
getHTML(options?): string;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13749

The **`getHTML()`** method of the Element interface is used to serialize an element's DOM to an HTML string.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/getHTML)

###### Parameters

###### options?

`GetHTMLOptions`

###### Returns

`string`

###### Inherited from

`ElementBase.getHTML`

##### getParameter()

```ts
getParameter(id): number;
```

Defined in: [packages/player/src/element.ts:691](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L691)

Reads a parameter's current value, including idle animation.

###### Parameters

###### id

`string`

Parameter id.

###### Returns

`number`

The value, or 0 when there is no model or no such parameter.

##### getRootNode()

```ts
getRootNode(options?): Node;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26149

The **`getRootNode()`** method of the Node interface returns the context object's root, which optionally includes the shadow root if it is available.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/getRootNode)

###### Parameters

###### options?

`GetRootNodeOptions`

###### Returns

`Node`

###### Inherited from

`ElementBase.getRootNode`

##### hasAttribute()

```ts
hasAttribute(qualifiedName): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13755

The **`Element.hasAttribute()`** method returns a Boolean value indicating whether the specified element has the specified attribute or not.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/hasAttribute)

###### Parameters

###### qualifiedName

`string`

###### Returns

`boolean`

###### Inherited from

`ElementBase.hasAttribute`

##### hasAttributeNS()

```ts
hasAttributeNS(namespace, localName): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13761

The **`hasAttributeNS()`** method of the Element interface returns a boolean value indicating whether the current element has the specified attribute with the specified namespace.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/hasAttributeNS)

###### Parameters

###### namespace

`string` \| `null`

###### localName

`string`

###### Returns

`boolean`

###### Inherited from

`ElementBase.hasAttributeNS`

##### hasAttributes()

```ts
hasAttributes(): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13767

The **`hasAttributes()`** method of the Element interface returns a boolean value indicating whether the current element has any attributes or not.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/hasAttributes)

###### Returns

`boolean`

###### Inherited from

`ElementBase.hasAttributes`

##### hasChildNodes()

```ts
hasChildNodes(): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26155

The **`hasChildNodes()`** method of the Node interface returns a boolean value indicating whether the given Node has child nodes or not.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/hasChildNodes)

###### Returns

`boolean`

###### Inherited from

`ElementBase.hasChildNodes`

##### hasPointerCapture()

```ts
hasPointerCapture(pointerId): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13773

The **`hasPointerCapture()`** method of the Element interface checks whether the element on which it is invoked has pointer capture for the pointer identified by the given pointer ID.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/hasPointerCapture)

###### Parameters

###### pointerId

`number`

###### Returns

`boolean`

###### Inherited from

`ElementBase.hasPointerCapture`

##### hidePopover()

```ts
hidePopover(): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17873

The **`hidePopover()`** method of the HTMLElement interface hides a popover element (i.e., one that has a valid popover attribute) by removing it from the top layer and styling it with display: none.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/hidePopover)

###### Returns

`void`

###### Inherited from

`ElementBase.hidePopover`

##### insertAdjacentElement()

```ts
insertAdjacentElement(where, element): Element | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13779

The **`insertAdjacentElement()`** method of the Element interface inserts a given element node at a given position relative to the element it is invoked upon.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/insertAdjacentElement)

###### Parameters

###### where

`InsertPosition`

###### element

`Element`

###### Returns

`Element` \| `null`

###### Inherited from

`ElementBase.insertAdjacentElement`

##### insertAdjacentHTML()

```ts
insertAdjacentHTML(position, string): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13785

The **`insertAdjacentHTML()`** method of the Element interface parses the specified input as HTML or XML and inserts the resulting nodes into the DOM tree at a specified position.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/insertAdjacentHTML)

###### Parameters

###### position

`InsertPosition`

###### string

`string`

###### Returns

`void`

###### Inherited from

`ElementBase.insertAdjacentHTML`

##### insertAdjacentText()

```ts
insertAdjacentText(where, data): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13791

The **`insertAdjacentText()`** method of the Element interface, given a relative position and a string, inserts a new text node at the given position relative to the element it is called from.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/insertAdjacentText)

###### Parameters

###### where

`InsertPosition`

###### data

`string`

###### Returns

`void`

###### Inherited from

`ElementBase.insertAdjacentText`

##### insertBefore()

```ts
insertBefore<T>(node, child): T;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26161

The **`insertBefore()`** method of the Node interface inserts a node before a reference node as a child of a specified parent node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/insertBefore)

###### Type Parameters

###### T

`T` *extends* `Node`

###### Parameters

###### node

`T`

###### child

`Node` \| `null`

###### Returns

`T`

###### Inherited from

`ElementBase.insertBefore`

##### isDefaultNamespace()

```ts
isDefaultNamespace(namespace): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26167

The **`isDefaultNamespace()`** method of the Node interface accepts a namespace URI as an argument. It returns a boolean value that is true if the namespace is the default namespace on the given node and false if not. The default namespace can be retrieved with Node.lookupNamespaceURI() by passing null as the argument.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/isDefaultNamespace)

###### Parameters

###### namespace

`string` \| `null`

###### Returns

`boolean`

###### Inherited from

`ElementBase.isDefaultNamespace`

##### isEqualNode()

```ts
isEqualNode(otherNode): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26173

The **`isEqualNode()`** method of the Node interface tests whether two nodes are equal. Two nodes are equal when they have the same type, defining characteristics (for elements, this would be their ID, number of children, and so forth), its attributes match, and so on. The specific set of data points that must match varies depending on the types of the nodes.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/isEqualNode)

###### Parameters

###### otherNode

`Node` \| `null`

###### Returns

`boolean`

###### Inherited from

`ElementBase.isEqualNode`

##### isSameNode()

```ts
isSameNode(otherNode): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26179

The **`isSameNode()`** method of the Node interface is a legacy alias the for the === strict equality operator. That is, it tests whether two nodes are the same (in other words, whether they reference the same object).

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/isSameNode)

###### Parameters

###### otherNode

`Node` \| `null`

###### Returns

`boolean`

###### Inherited from

`ElementBase.isSameNode`

##### load()

```ts
load(url): Promise<void>;
```

Defined in: [packages/player/src/element.ts:352](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L352)

Loads a `.anima` file from a URL. Setting the `src` attribute does the same.

###### Parameters

###### url

`string`

The file's URL.

###### Returns

`Promise`\<`void`\>

Resolves once the model is on screen.

###### Throws

AnimaFormatError when the file is not a readable `.anima` file.

##### loadAnima()

```ts
loadAnima(bytes): Promise<void>;
```

Defined in: [packages/player/src/element.ts:369](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L369)

Shows a model from the contents of a `.anima` file.

###### Parameters

###### bytes

`Uint8Array`

The file's bytes.

###### Returns

`Promise`\<`void`\>

Resolves once the model is on screen.

###### Throws

AnimaFormatError when the bytes are not a readable `.anima` file.

##### lookAt()

```ts
lookAt(target, options?): void;
```

Defined in: [packages/player/src/element.ts:660](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L660)

Looks towards something on the page: an element (such as the text box
the user is typing in, or a message that just arrived), a point on
screen in client pixels, or `null` to look ahead again. Uses where the
avatar is on screen, so it looks the right way wherever it sits.

```ts
input.addEventListener('focus', () => avatar.lookAt(input));
avatar.lookAt(newMessage, { holdMs: 1500 }); // a glance, then back
```

###### Parameters

###### target

`Element` \| [`ScreenPoint`](gaze.md#screenpoint) \| `null`

What to look at.

###### options?

[`LookOptions`](#lookoptions) = `{}`

Where the eyes are in the box (see `gazeTowards`), and
  `holdMs` to look back ahead after that long.

###### Returns

`void`

##### lookupNamespaceURI()

```ts
lookupNamespaceURI(prefix): string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26185

The **`lookupNamespaceURI()`** method of the Node interface takes a prefix as parameter and returns the namespace URI associated with it on the given node if found (and null if not). This method's existence allows Node objects to be passed as a namespace resolver to XPathEvaluator.createExpression() and XPathEvaluator.evaluate().

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/lookupNamespaceURI)

###### Parameters

###### prefix

`string` \| `null`

###### Returns

`string` \| `null`

###### Inherited from

`ElementBase.lookupNamespaceURI`

##### lookupPrefix()

```ts
lookupPrefix(namespace): string | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26191

The **`lookupPrefix()`** method of the Node interface returns a string containing the prefix for a given namespace URI, if present, and null if not. When multiple prefixes are possible, the first prefix is returned.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/lookupPrefix)

###### Parameters

###### namespace

`string` \| `null`

###### Returns

`string` \| `null`

###### Inherited from

`ElementBase.lookupPrefix`

##### matches()

###### Call Signature

```ts
matches<K>(selectors): this is HTMLElementTagNameMap[K];
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13797

The **`matches()`** method of the Element interface tests whether the element would be selected by the specified CSS selector.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/matches)

###### Type Parameters

###### K

`K` *extends* keyof `HTMLElementTagNameMap`

###### Parameters

###### selectors

`K`

###### Returns

`this is HTMLElementTagNameMap[K]`

###### Inherited from

`ElementBase.matches`

###### Call Signature

```ts
matches<K>(selectors): this is SVGElementTagNameMap[K];
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13798

###### Type Parameters

###### K

`K` *extends* keyof `SVGElementTagNameMap`

###### Parameters

###### selectors

`K`

###### Returns

`this is SVGElementTagNameMap[K]`

###### Inherited from

`ElementBase.matches`

###### Call Signature

```ts
matches<K>(selectors): this is MathMLElementTagNameMap[K];
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13799

###### Type Parameters

###### K

`K` *extends* keyof `MathMLElementTagNameMap`

###### Parameters

###### selectors

`K`

###### Returns

`this is MathMLElementTagNameMap[K]`

###### Inherited from

`ElementBase.matches`

###### Call Signature

```ts
matches(selectors): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13800

###### Parameters

###### selectors

`string`

###### Returns

`boolean`

###### Inherited from

`ElementBase.matches`

##### moveBefore()

```ts
moveBefore(node, child): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27072

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/moveBefore)

###### Parameters

###### node

`Node`

###### child

`Node` \| `null`

###### Returns

`void`

###### Inherited from

`ElementBase.moveBefore`

##### normalize()

```ts
normalize(): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26197

The **`normalize()`** method of the Node interface puts the specified node and all of its sub-tree into a normalized form. In a normalized sub-tree, no text nodes in the sub-tree are empty and there are no adjacent text nodes.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/normalize)

###### Returns

`void`

###### Inherited from

`ElementBase.normalize`

##### portrait()

```ts
portrait(mood, options?): Promise<string>;
```

Defined in: [packages/player/src/element.ts:622](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L622)

A still picture of the current model showing a mood, as an object URL
for an `<img>`. Pictures are made once and kept, so the same few moods
can stamp every message in a long chat cheaply.

```ts
img.src = await avatar.portrait(message.mood, { width: 48, framing: 'face' });
```

The URLs stay valid until another model is shown (listen for
`modelchange` to ask again).

###### Parameters

###### mood

`string`

A mood, as for [VisAnimaElement.mood](#mood).

###### options?

[`SnapshotOptions`](snapshot.md#snapshotoptions) = `{}`

Size, framing, format and any other pose settings.

###### Returns

`Promise`\<`string`\>

The picture's URL.

###### Throws

Error when no model is loaded.

##### prepend()

```ts
prepend(...nodes): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27080

Inserts nodes before the first child of node, while replacing strings in nodes with equivalent Text nodes.

Throws a "HierarchyRequestError" DOMException if the constraints of the node tree are violated.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/prepend)

###### Parameters

###### nodes

...(`string` \| `Node`)[]

###### Returns

`void`

###### Inherited from

`ElementBase.prepend`

##### querySelector()

###### Call Signature

```ts
querySelector<K>(selectors): HTMLElementTagNameMap[K] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27086

Returns the first element that is a descendant of node that matches selectors.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/querySelector)

###### Type Parameters

###### K

`K` *extends* keyof `HTMLElementTagNameMap`

###### Parameters

###### selectors

`K`

###### Returns

`HTMLElementTagNameMap`\[`K`\] \| `null`

###### Inherited from

`ElementBase.querySelector`

###### Call Signature

```ts
querySelector<K>(selectors): SVGElementTagNameMap[K] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27087

###### Type Parameters

###### K

`K` *extends* keyof `SVGElementTagNameMap`

###### Parameters

###### selectors

`K`

###### Returns

`SVGElementTagNameMap`\[`K`\] \| `null`

###### Inherited from

`ElementBase.querySelector`

###### Call Signature

```ts
querySelector<K>(selectors): MathMLElementTagNameMap[K] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27088

###### Type Parameters

###### K

`K` *extends* keyof `MathMLElementTagNameMap`

###### Parameters

###### selectors

`K`

###### Returns

`MathMLElementTagNameMap`\[`K`\] \| `null`

###### Inherited from

`ElementBase.querySelector`

###### Call Signature

```ts
querySelector<K>(selectors): HTMLElementDeprecatedTagNameMap[K] | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27090

###### Type Parameters

###### K

`K` *extends* keyof `HTMLElementDeprecatedTagNameMap`

###### Parameters

###### selectors

`K`

###### Returns

`HTMLElementDeprecatedTagNameMap`\[`K`\] \| `null`

###### Deprecated

###### Inherited from

`ElementBase.querySelector`

###### Call Signature

```ts
querySelector<E>(selectors): E | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27091

###### Type Parameters

###### E

`E` *extends* `Element` = `Element`

###### Parameters

###### selectors

`string`

###### Returns

`E` \| `null`

###### Inherited from

`ElementBase.querySelector`

##### querySelectorAll()

###### Call Signature

```ts
querySelectorAll<K>(selectors): NodeListOf<HTMLElementTagNameMap[K]>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27097

Returns all element descendants of node that match selectors.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/querySelectorAll)

###### Type Parameters

###### K

`K` *extends* keyof `HTMLElementTagNameMap`

###### Parameters

###### selectors

`K`

###### Returns

`NodeListOf`\<`HTMLElementTagNameMap`\[`K`\]\>

###### Inherited from

`ElementBase.querySelectorAll`

###### Call Signature

```ts
querySelectorAll<K>(selectors): NodeListOf<SVGElementTagNameMap[K]>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27098

###### Type Parameters

###### K

`K` *extends* keyof `SVGElementTagNameMap`

###### Parameters

###### selectors

`K`

###### Returns

`NodeListOf`\<`SVGElementTagNameMap`\[`K`\]\>

###### Inherited from

`ElementBase.querySelectorAll`

###### Call Signature

```ts
querySelectorAll<K>(selectors): NodeListOf<MathMLElementTagNameMap[K]>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27099

###### Type Parameters

###### K

`K` *extends* keyof `MathMLElementTagNameMap`

###### Parameters

###### selectors

`K`

###### Returns

`NodeListOf`\<`MathMLElementTagNameMap`\[`K`\]\>

###### Inherited from

`ElementBase.querySelectorAll`

###### Call Signature

```ts
querySelectorAll<K>(selectors): NodeListOf<HTMLElementDeprecatedTagNameMap[K]>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27101

###### Type Parameters

###### K

`K` *extends* keyof `HTMLElementDeprecatedTagNameMap`

###### Parameters

###### selectors

`K`

###### Returns

`NodeListOf`\<`HTMLElementDeprecatedTagNameMap`\[`K`\]\>

###### Deprecated

###### Inherited from

`ElementBase.querySelectorAll`

###### Call Signature

```ts
querySelectorAll<E>(selectors): NodeListOf<E>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27102

###### Type Parameters

###### E

`E` *extends* `Element` = `Element`

###### Parameters

###### selectors

`string`

###### Returns

`NodeListOf`\<`E`\>

###### Inherited from

`ElementBase.querySelectorAll`

##### releasePointerCapture()

```ts
releasePointerCapture(pointerId): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13806

The **`releasePointerCapture()`** method of the Element interface releases (stops) pointer capture that was previously set for a specific (PointerEvent) pointer.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/releasePointerCapture)

###### Parameters

###### pointerId

`number`

###### Returns

`void`

###### Inherited from

`ElementBase.releasePointerCapture`

##### remove()

```ts
remove(): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:10671

Removes node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/CharacterData/remove)

###### Returns

`void`

###### Inherited from

`ElementBase.remove`

##### removeAttribute()

```ts
removeAttribute(qualifiedName): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13812

The Element method **`removeAttribute()`** removes the attribute with the specified name from the element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/removeAttribute)

###### Parameters

###### qualifiedName

`string`

###### Returns

`void`

###### Inherited from

`ElementBase.removeAttribute`

##### removeAttributeNode()

```ts
removeAttributeNode(attr): Attr;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13824

The **`removeAttributeNode()`** method of the Element interface removes the specified Attr node from the element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/removeAttributeNode)

###### Parameters

###### attr

`Attr`

###### Returns

`Attr`

###### Inherited from

`ElementBase.removeAttributeNode`

##### removeAttributeNS()

```ts
removeAttributeNS(namespace, localName): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13818

The **`removeAttributeNS()`** method of the Element interface removes the specified attribute with the specified namespace from an element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/removeAttributeNS)

###### Parameters

###### namespace

`string` \| `null`

###### localName

`string`

###### Returns

`void`

###### Inherited from

`ElementBase.removeAttributeNS`

##### removeChild()

```ts
removeChild<T>(child): T;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26203

The **`removeChild()`** method of the Node interface removes a child node from the DOM and returns the removed node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/removeChild)

###### Type Parameters

###### T

`T` *extends* `Node`

###### Parameters

###### child

`T`

###### Returns

`T`

###### Inherited from

`ElementBase.removeChild`

##### removeEventListener()

###### Call Signature

```ts
removeEventListener<K>(
   type, 
   listener, 
   options?
): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17888

###### Type Parameters

###### K

`K` *extends* keyof `HTMLElementEventMap`

###### Parameters

###### type

`K`

###### listener

(`this`, `ev`) => `any`

###### options?

`boolean` \| `EventListenerOptions`

###### Returns

`void`

###### Inherited from

`ElementBase.removeEventListener`

###### Call Signature

```ts
removeEventListener(
   type, 
   listener, 
   options?
): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17889

###### Parameters

###### type

`string`

###### listener

`EventListenerOrEventListenerObject`

###### options?

`boolean` \| `EventListenerOptions`

###### Returns

`void`

###### Inherited from

`ElementBase.removeEventListener`

##### replaceChild()

```ts
replaceChild<T>(node, child): T;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:26209

The **`replaceChild()`** method of the Node interface replaces a child node within the given (parent) node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/replaceChild)

###### Type Parameters

###### T

`T` *extends* `Node`

###### Parameters

###### node

`Node`

###### child

`T`

###### Returns

`T`

###### Inherited from

`ElementBase.replaceChild`

##### replaceChildren()

```ts
replaceChildren(...nodes): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:27110

Replace all children of node with nodes, while replacing strings in nodes with equivalent Text nodes.

Throws a "HierarchyRequestError" DOMException if the constraints of the node tree are violated.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Document/replaceChildren)

###### Parameters

###### nodes

...(`string` \| `Node`)[]

###### Returns

`void`

###### Inherited from

`ElementBase.replaceChildren`

##### replaceWith()

```ts
replaceWith(...nodes): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:10679

Replaces node with nodes, while replacing strings in nodes with equivalent Text nodes.

Throws a "HierarchyRequestError" DOMException if the constraints of the node tree are violated.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/CharacterData/replaceWith)

###### Parameters

###### nodes

...(`string` \| `Node`)[]

###### Returns

`void`

###### Inherited from

`ElementBase.replaceWith`

##### reply()

```ts
reply(options?): ReplyStream;
```

Defined in: [packages/player/src/element.ts:519](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L519)

Streams an LLM reply into the avatar as it arrives. Inline cues (such as
`[happy]`, `[smug:0.4]`, `[nod]`, `[look:away]`) are taken out of the
text and acted on; see [VisAnimaElement.cueInstructions](#cueinstructions) for the
prompt that teaches them. A new reply cuts off one still being spoken.

```ts
const reply = avatar.reply();
for await (const chunk of llmStream) chatBubble.append(reply.push(chunk));
const { text, done } = reply.end();
chatBubble.append(text);
```

###### Parameters

###### options?

[`ReplyOptions`](#replyoptions) = `{}`

Timing and state options.

###### Returns

[`ReplyStream`](#replystream)

The stream to push chunks into.

##### requestFullscreen()

```ts
requestFullscreen(options?): Promise<void>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13830

The **`Element.requestFullscreen()`** method issues an asynchronous request to make the element be displayed in fullscreen mode.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/requestFullscreen)

###### Parameters

###### options?

`FullscreenOptions`

###### Returns

`Promise`\<`void`\>

###### Inherited from

`ElementBase.requestFullscreen`

##### requestPointerLock()

```ts
requestPointerLock(options?): Promise<void>;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13836

The **`requestPointerLock()`** method of the Element interface lets you asynchronously ask for the pointer to be locked on the given element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/requestPointerLock)

###### Parameters

###### options?

`PointerLockOptions`

###### Returns

`Promise`\<`void`\>

###### Inherited from

`ElementBase.requestPointerLock`

##### scroll()

###### Call Signature

```ts
scroll(options?): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13842

The **`scroll()`** method of the Element interface scrolls the element to a particular set of coordinates inside a given element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/scroll)

###### Parameters

###### options?

`ScrollToOptions`

###### Returns

`void`

###### Inherited from

`ElementBase.scroll`

###### Call Signature

```ts
scroll(x, y): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13843

###### Parameters

###### x

`number`

###### y

`number`

###### Returns

`void`

###### Inherited from

`ElementBase.scroll`

##### scrollBy()

###### Call Signature

```ts
scrollBy(options?): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13849

The **`scrollBy()`** method of the Element interface scrolls an element by the given amount.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/scrollBy)

###### Parameters

###### options?

`ScrollToOptions`

###### Returns

`void`

###### Inherited from

`ElementBase.scrollBy`

###### Call Signature

```ts
scrollBy(x, y): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13850

###### Parameters

###### x

`number`

###### y

`number`

###### Returns

`void`

###### Inherited from

`ElementBase.scrollBy`

##### scrollIntoView()

```ts
scrollIntoView(arg?): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13856

The Element interface's **`scrollIntoView()`** method scrolls the element's ancestor containers such that the element on which scrollIntoView() is called is visible to the user.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/scrollIntoView)

###### Parameters

###### arg?

`boolean` \| `ScrollIntoViewOptions`

###### Returns

`void`

###### Inherited from

`ElementBase.scrollIntoView`

##### scrollTo()

###### Call Signature

```ts
scrollTo(options?): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13862

The **`scrollTo()`** method of the Element interface scrolls to a particular set of coordinates inside a given element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/scrollTo)

###### Parameters

###### options?

`ScrollToOptions`

###### Returns

`void`

###### Inherited from

`ElementBase.scrollTo`

###### Call Signature

```ts
scrollTo(x, y): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13863

###### Parameters

###### x

`number`

###### y

`number`

###### Returns

`void`

###### Inherited from

`ElementBase.scrollTo`

##### send()

```ts
send(command): BridgeCommand;
```

Defined in: [packages/player/src/element.ts:702](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L702)

Applies a command, such as one produced by an LLM tool call.

###### Parameters

###### command

  \| [`BridgeCommand`](index.md#bridgecommand)
  \| [`CommandInput`](#commandinput)

A typed command, or a `{ type, ...args }` object to validate.

###### Returns

[`BridgeCommand`](index.md#bridgecommand)

The validated command.

###### Throws

BridgeCommandError when the command is invalid.

##### setAttribute()

```ts
setAttribute(qualifiedName, value): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13869

The **`setAttribute()`** method of the Element interface sets the value of an attribute on the specified element. If the attribute already exists, the value is updated; otherwise a new attribute is added with the specified name and value.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/setAttribute)

###### Parameters

###### qualifiedName

`string`

###### value

`string`

###### Returns

`void`

###### Inherited from

`ElementBase.setAttribute`

##### setAttributeNode()

```ts
setAttributeNode(attr): Attr | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13881

The **`setAttributeNode()`** method of the Element interface adds a new Attr node to the specified element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/setAttributeNode)

###### Parameters

###### attr

`Attr`

###### Returns

`Attr` \| `null`

###### Inherited from

`ElementBase.setAttributeNode`

##### setAttributeNodeNS()

```ts
setAttributeNodeNS(attr): Attr | null;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13887

The **`setAttributeNodeNS()`** method of the Element interface adds a new namespaced Attr node to an element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/setAttributeNodeNS)

###### Parameters

###### attr

`Attr`

###### Returns

`Attr` \| `null`

###### Inherited from

`ElementBase.setAttributeNodeNS`

##### setAttributeNS()

```ts
setAttributeNS(
   namespace, 
   qualifiedName, 
   value
): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13875

The **`setAttributeNS()`** method of the Element interface adds a new attribute or changes the value of an attribute with the given namespace and name.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/setAttributeNS)

###### Parameters

###### namespace

`string` \| `null`

###### qualifiedName

`string`

###### value

`string`

###### Returns

`void`

###### Inherited from

`ElementBase.setAttributeNS`

##### setHTMLUnsafe()

```ts
setHTMLUnsafe(html): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13893

The **`setHTMLUnsafe()`** method of the Element interface is used to parse HTML input into a DocumentFragment, optionally filtering out unwanted elements and attributes, and those that don't belong in the context, and then using it to replace the element's subtree in the DOM.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/setHTMLUnsafe)

###### Parameters

###### html

`string`

###### Returns

`void`

###### Inherited from

`ElementBase.setHTMLUnsafe`

##### setModel()

```ts
setModel(model, textures): Promise<void>;
```

Defined in: [packages/player/src/element.ts:330](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L330)

Shows a model, replacing the current one.

###### Parameters

###### model

[`Model`](../core/model.md#model)

The model, for example from a `.anima` file.

###### textures

readonly [`TextureSource`](#texturesource)[]

Images or image URLs, indexed like `model.textures`.

###### Returns

`Promise`\<`void`\>

Resolves once the textures are loaded and the model is on screen.

##### setParameter()

```ts
setParameter(
   id, 
   value, 
   durationMs?
): void;
```

Defined in: [packages/player/src/element.ts:681](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L681)

Sets a parameter directly.

###### Parameters

###### id

`string`

Parameter id.

###### value

`number`

Value; constrained to the parameter's range.

###### durationMs?

`number` = `0`

Ease time; 0 for instant.

###### Returns

`void`

##### setPointerCapture()

```ts
setPointerCapture(pointerId): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13899

The **`setPointerCapture()`** method of the Element interface is used to designate a specific element as the capture target of future pointer events. Subsequent events for the pointer will be targeted at the capture element until capture is released (via Element.releasePointerCapture() or the pointerup event is fired).

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/setPointerCapture)

###### Parameters

###### pointerId

`number`

###### Returns

`void`

###### Inherited from

`ElementBase.setPointerCapture`

##### showPart()

```ts
showPart(part): boolean;
```

Defined in: [packages/player/src/element.ts:475](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L475)

Shows a part from a part switching group (such as an outfit), hiding the others in its group.

###### Parameters

###### part

`string`

Part id.

###### Returns

`boolean`

False when there is no model or the part is in no group.

##### showPopover()

```ts
showPopover(options?): void;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17879

The **`showPopover()`** method of the HTMLElement interface shows a popover element (i.e., one that has a valid popover attribute) by adding it to the top layer.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/showPopover)

###### Parameters

###### options?

`ShowPopoverOptions`

###### Returns

`void`

###### Inherited from

`ElementBase.showPopover`

##### snapshot()

```ts
snapshot(options?): Promise<Blob>;
```

Defined in: [packages/player/src/element.ts:600](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L600)

Takes a still picture of the current model in a chosen pose, such as a
chat portrait. It doesn't disturb the live avatar, works while the
element is off the page, and gives the same picture for the same options.

```ts
const blob = await avatar.snapshot({ expression: 'happy', intensity: 0.6, framing: 'face' });
```

###### Parameters

###### options?

[`SnapshotOptions`](snapshot.md#snapshotoptions) = `{}`

Pose, size, framing and format.

###### Returns

`Promise`\<`Blob`\>

The encoded image.

###### Throws

Error when no model is loaded.

##### speak()

```ts
speak(text, options?): Promise<void>;
```

Defined in: [packages/player/src/element.ts:581](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L581)

Says a complete piece of text: shorthand for [VisAnimaElement.reply](#reply)
with a single chunk. Cues in the text are acted on.

###### Parameters

###### text

`string`

What to say, possibly with cues.

###### options?

[`ReplyOptions`](#replyoptions) = `{}`

Timing and state options.

###### Returns

`Promise`\<`void`\>

Resolves when it has been said (at once in `audio` mode).

##### toggleAttribute()

```ts
toggleAttribute(qualifiedName, force?): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13905

The **`toggleAttribute()`** method of the Element interface toggles a Boolean attribute (removing it if it is present and adding it if it is not present) on the given element.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/toggleAttribute)

###### Parameters

###### qualifiedName

`string`

###### force?

`boolean`

###### Returns

`boolean`

###### Inherited from

`ElementBase.toggleAttribute`

##### togglePopover()

```ts
togglePopover(options?): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:17885

The **`togglePopover()`** method of the HTMLElement interface toggles a popover element (i.e., one that has a valid popover attribute) between the hidden and showing states.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/HTMLElement/togglePopover)

###### Parameters

###### options?

`boolean` \| `TogglePopoverOptions`

###### Returns

`boolean`

###### Inherited from

`ElementBase.togglePopover`

##### tools()

```ts
tools(): ToolDefinition[];
```

Defined in: [packages/player/src/element.ts:455](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L455)

Tool definitions for the LLM, tailored to the current model: its
expression names, and its motion names plus the built-in gestures, are
listed as the allowed values.

###### Returns

[`ToolDefinition`](index.md#tooldefinition)[]

The definitions; the generic set when no model is loaded.

##### ~~webkitMatchesSelector()~~

```ts
webkitMatchesSelector(selectors): boolean;
```

Defined in: node\_modules/typescript/lib/lib.dom.d.ts:13911

###### Parameters

###### selectors

`string`

###### Returns

`boolean`

###### Deprecated

This is a legacy alias of `matches`.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Element/matches)

###### Inherited from

`ElementBase.webkitMatchesSelector`

## Interfaces

### CommandEventDetail

Defined in: [packages/player/src/element.ts:57](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L57)

Detail of the `command` event fired for every command the element accepts.

#### Properties

##### command

```ts
command: BridgeCommand;
```

Defined in: [packages/player/src/element.ts:59](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L59)

The command that was applied.

##### handled

```ts
handled: boolean;
```

Defined in: [packages/player/src/element.ts:61](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L61)

False when the current model has nothing to act on (for example, no expressions yet).

***

### CommandInput

Defined in: [packages/player/src/element.ts:65](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L65)

An unvalidated command, such as `{ type: call.name, ...call.input }` from an LLM tool call.

#### Extends

- `Record`\<`string`, `unknown`\>

#### Indexable

```ts
[key: string]: unknown
```

#### Properties

##### type

```ts
type: string;
```

Defined in: [packages/player/src/element.ts:67](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L67)

Command type.

***

### LookOptions

Defined in: [packages/player/src/element.ts:42](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L42)

Options for [VisAnimaElement.lookAt](#lookat).

#### Extends

- [`GazeOptions`](gaze.md#gazeoptions)

#### Properties

##### eyeHeight?

```ts
eyeHeight?: number;
```

Defined in: [packages/player/src/gaze.ts:37](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L37)

Where the eyes are in the avatar's box, as a fraction of its height from
the top. Defaults to [EYE\_HEIGHT](gaze.md#eye_height); use less for a full figure.

###### Inherited from

[`GazeOptions`](gaze.md#gazeoptions).[`eyeHeight`](gaze.md#eyeheight)

##### holdMs?

```ts
holdMs?: number;
```

Defined in: [packages/player/src/element.ts:44](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L44)

Look back ahead after this many milliseconds; by default the gaze stays.

##### reach?

```ts
reach?: number;
```

Defined in: [packages/player/src/gaze.ts:42](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/gaze.ts#L42)

Distance at which the avatar looks as far as it can, in pixels. Defaults
to the larger side of the box.

###### Inherited from

[`GazeOptions`](gaze.md#gazeoptions).[`reach`](gaze.md#reach)

***

### ReplyEnd

Defined in: [packages/player/src/element.ts:108](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L108)

The end of a reply, from [ReplyStream.end](#end).

#### Properties

##### done

```ts
done: Promise<void>;
```

Defined in: [packages/player/src/element.ts:112](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L112)

Resolves once everything has been spoken.

##### text

```ts
text: string;
```

Defined in: [packages/player/src/element.ts:110](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L110)

The last of the cleaned text.

***

### ReplyOptions

Defined in: [packages/player/src/element.ts:83](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L83)

Options for [VisAnimaElement.reply](#reply) and [VisAnimaElement.speak](#speak).

#### Properties

##### autoState?

```ts
autoState?: boolean;
```

Defined in: [packages/player/src/element.ts:87](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L87)

Set the state to `talking` while speaking, and back to `idle` after. Defaults to true.

##### voice?

```ts
voice?: ReplyVoice;
```

Defined in: [packages/player/src/element.ts:85](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L85)

Defaults to `audio` while audio is attached, otherwise `text`.

***

### ReplyStream

Defined in: [packages/player/src/element.ts:91](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L91)

A reply being streamed into the avatar, from [VisAnimaElement.reply](#reply).

#### Methods

##### end()

```ts
end(): ReplyEnd;
```

Defined in: [packages/player/src/element.ts:104](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L104)

Marks the reply complete.

###### Returns

[`ReplyEnd`](#replyend)

The last of the cleaned text, and a promise that resolves once it has all been spoken.

##### push()

```ts
push(chunk): string;
```

Defined in: [packages/player/src/element.ts:98](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L98)

Adds the next chunk of the LLM's reply.

###### Parameters

###### chunk

`string`

Raw text, possibly containing cues such as `[happy]`.

###### Returns

`string`

The text with cues removed, ready to show or send to text-to-speech.

## Type Aliases

### ReplyVoice

```ts
type ReplyVoice = "text" | "audio";
```

Defined in: [packages/player/src/element.ts:80](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L80)

How a reply's mouth movement and cues are timed:
- `text`: the mouth moves to the text at a speaking pace, and each cue
  fires when its place in the text is reached. For apps without voice.
- `audio`: the mouth follows the attached audio, and cues fire as soon as
  they arrive. For apps that speak the cleaned text with text-to-speech.

***

### TextureSource

```ts
type TextureSource = TexImageSource | string;
```

Defined in: [packages/player/src/element.ts:71](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L71)

A texture given as an image or a URL to load.

## Functions

### decodeImage()

```ts
function decodeImage(bytes): Promise<ImageBitmap>;
```

Defined in: [packages/player/src/element.ts:805](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L805)

Decodes an encoded image (PNG, JPEG or WebP).

#### Parameters

##### bytes

`Uint8Array`

The encoded image.

#### Returns

`Promise`\<`ImageBitmap`\>

The decoded image.

***

### defineVisAnimaElement()

```ts
function defineVisAnimaElement(tagName?): void;
```

Defined in: [packages/player/src/element.ts:831](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L831)

Registers the element so `<vis-anima>` (or a custom tag) works in HTML.
Safe to call more than once.

#### Parameters

##### tagName?

`string` = `'vis-anima'`

Tag to register under. Must contain a hyphen.

#### Returns

`void`

***

### loadTexture()

```ts
function loadTexture(source): Promise<TexImageSource>;
```

Defined in: [packages/player/src/element.ts:816](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L816)

Loads a texture from a URL, or passes an image through.

#### Parameters

##### source

[`TextureSource`](#texturesource)

An image or a URL.

#### Returns

`Promise`\<`TexImageSource`\>

The decoded image.

***

### parseBackend()

```ts
function parseBackend(value): BackendChoice;
```

Defined in: [packages/player/src/element.ts:795](https://github.com/theyoshix/vis-anima/blob/main/packages/player/src/element.ts#L795)

Reads the `renderer` attribute.

#### Parameters

##### value

`string` \| `null`

The attribute value.

#### Returns

[`BackendChoice`](../renderer/backend.md#backendchoice)

The graphics API choice; `webgl2` for anything unrecognised.

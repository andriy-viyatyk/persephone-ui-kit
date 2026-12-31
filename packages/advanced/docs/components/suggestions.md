---
title: "Suggestions"
summary: "A list below an input of the page, with what the user may mean, while anything else can be typed too: earlier searches, addresses, names."
---

# Suggestions

`import { Suggestions } from "@persephone-ui/advanced";`

## Rules

- First look whether a component has it already: a select, when only an item of the list can be chosen; a path input; a tags input.
- It isn't the field, only what is below it. The page says when it opens, and what Enter does with the text.
- Call open() when the user clicks into the input, after every change of the text, and with the first arrow down. It opens only when it finds something, and closes when it doesn't.
- It closes by itself when the input loses the focus, with Escape and with a click somewhere else. The page closes it when it takes what is typed or picked.
- Enter is for the page until the user goes to an item with the arrow keys: ask isAtItem. Listen for keys before the first open(), and call preventDefault() for a key that you have used.
- Make it once for an input, and give new items with update({ items }).

## Options and members

- `input`: The `<input>` in which the user types. It keeps the focus; arrow keys, Page up and down, and Enter work in the list. It can't be changed later.
- `field`: The element around the input, when that is only a part of the field: the list stands below it and is as wide.
- `items`: As for a list: value, label, name, icon, trailing, tooltip, disabled, section. undefined: the input has no suggestions at all, and a screen reader doesn't announce any.
- `words()`: What to look for in the items, an array. Without it the words in the input. Return [] to show all, for example while the input has the present address and the user hasn't typed yet.
- `value`: The value of the item that is in the field already. It is marked and in view, but Enter is still for the page.
- `onPick(item)`: The user has chosen an item, with a click or Enter. The list stays open, so that one can go on to the next items; otherwise call close().
- `takesFirst`: true: Enter takes the first item that is found, and when there is none, “Nothing found” stands there. For a field in which only items can be entered.
- `header`: An element above the items, for example a pk-panel-header with a title and a button. A click there leaves the focus in the input.
- `onClose(reason)`: Called after it closed, with the reason, as for a popover.
- `label`: The element with the label of the field, or its name.
- `size: "small"`: Smaller rows, for a small input.
- `maxRows`: Height at most. 10 without it.
- `open(), close(), isOpen`: open() while it is open looks again for what stands in the input now.
- `isAtItem`: Whether the user has gone to an item. Arrow up on the first one goes back to the text.
- `goToValue()`: Goes to the item with value, as the first arrow key would. Returns whether it did.
- `pickActive()`: Takes the item that the user has gone to, for another key than Enter, such as Tab.
- `update({ … }), dispose()`: Changes the options that are given; ends it. It has no mount().

## Types

```ts
class Suggestions<Item extends ListItem = ListItem> {
    constructor(props: SuggestionsProps<Item>);
    readonly isOpen: boolean;
    readonly isAtItem: boolean;
    open(): void;
    close(): void;
    goToValue(): boolean;
    pickActive(): void;
}

interface SuggestionsProps<Item extends ListItem = ListItem> {
    input: HTMLInputElement;
    field?: HTMLElement;
    items?: Item[];
    value?: Item["value"] | null;
    words?: () => string[];
    takesFirst?: boolean;
    onPick?: (item: Item) => void;
    header?: Element;
    onClose?: (reason: CloseReason) => void;
    label?: HTMLElement | string;
    size?: "small";
    maxRows?: number;
}
```

Elsewhere: `ListItem` in [List](../../../core/docs/components/list.md), `CloseReason` in [Popover](../../../core/docs/components/popover.md).

## Examples

### A search with the earlier ones

Click into it, type, or press arrow down

```html
<label class="pk-input" style="width: 340px"><svg data-icon="search"></svg><input type="text" placeholder="Search the measurements" aria-label="Search"></label>
<header class="pk-panel-header" hidden><h3 class="pk-panel-title">Earlier searches</h3><button class="pk-button pk-push" data-size="small" data-variant="quiet">Clear</button></header>
<span class="result"></span>
```

```js
const [field, header, result] = root.children;
const input = field.querySelector("input");
let searches = ["wind harbour", "storm 2025", "wave height", "wind castle", "tides north", "fog airport"];
const toItems = () => searches.map((text) => ({ value: text, label: text, icon: "history" }));

header.remove();
header.hidden = false;
const suggestions = new Suggestions({ input, field, header, label: "Earlier searches", items: toItems(), onPick: (item) => search(item.label) });

function search(text) {
    suggestions.close();
    input.value = text;
    if (!text) return;
    result.textContent = "Searched for: " + text;
    searches = [text, ...searches.filter((other) => other !== text)];
    suggestions.update({ items: toItems() });
}
input.addEventListener("mousedown", () => suggestions.open());
input.addEventListener("input", () => suggestions.open());
input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !suggestions.isAtItem) search(input.value.trim());
    else if (event.key === "ArrowDown" && !suggestions.isOpen) suggestions.open();
    else return;
    event.preventDefault();
});
header.querySelector("button").onclick = () => {
    searches = [];
    suggestions.update({ items: [] });
};
```

### A name that has to exist

Enter takes the first one that is found

```html
<div class="pk-field" style="width: 260px"><span class="pk-field-label">Go to station</span><input class="pk-input" type="text"></div>
<span class="result"></span>
```

```js
const [field, result] = root.children;
const [label, input] = field.children;
const names = ["Harbour", "Lighthouse", "Castle", "Airport", "Old harbour", "University"];
const suggestions = new Suggestions({
    input,
    label,
    takesFirst: true,
    items: names.map((name) => ({ value: name, label: name, icon: "globe" })),
    onPick: (item) => {
        suggestions.close();
        input.value = "";
        result.textContent = "Station: " + item.label;
    },
});
for (const type of ["mousedown", "input"]) input.addEventListener(type, () => suggestions.open());
```

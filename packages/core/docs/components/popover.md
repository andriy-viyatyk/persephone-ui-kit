---
title: "Popover"
summary: "A small panel beside a button, with anything in it: settings, a filter, details. It closes with a click somewhere else."
---

# Popover

`import { Popover } from "@persephone-ui/core";`

## Rules

- For a list of actions take a menu, for a hint a tooltip.
- What is changed in it works at once. When there is something to confirm or to lose, take a dialog, because a click outside closes the popover.
- The content is a pk-panel-body, with a pk-panel-header before it when it needs a title.
- Write the content into a `<template>` beside the button, and give its content to the popover.
- Give the content a width when it has inputs or long texts; without one it is as wide as the longest line.
- autofocus on an input gives it the focus when the popover opens.
- Use resizable for a long list or text, where some people want to see more.
- For content that costs something, or that should begin anew each time, give a function that makes it. It is gone when the popover closes.
- For a list whose items have to be loaded, open the popover at once with a List that has loading: true and maxRows, and call list.update({ items, loading: false }) later: the popover gets as high as its items and stays at its place.
- When the page remembers in its own state whether it is open, change that in onClose for the reasons user and anchor. For page and dispose the page has closed it itself.

## Options and members

- `button`: A click on it opens and closes the popover. It stays pressed while the popover is open.
- `content`: An element, or the content of a `<template>`. Or a function that makes it each time the popover opens, and that may return a component too, for example a List: it is disposed when the popover closes. Another function in update is for the next time.
- `placement`: The side of the button, and the edge they have in common: “bottom-start” is the default; “top-end”, “right” and so on. With too little room it is the opposite side.
- `label`: Its name, when the text of the button doesn't say it.
- `maxHeight`: Height at most, in pixels; more scrolls. It never gets out of the window.
- `matchWidth`: At least as wide as the button.
- `resizable`: Has a handle in a corner. The next time it has its own size again. “limit”: with less content it is lower than the user has dragged it, and it remembers the size.
- `onResize`: The user begins to drag the handle.
- `takesFocus: false`: The focus stays where it is, for example in an input with suggestions below it.
- `onOpen`: Called after it opened, for example to load something.
- `onClose(reason)`: Called after it closed. “user”: with Escape, its button, Tab or a click somewhere else. “page”: with close() or toggle(). “dispose”: it has ended. “anchor”: what it stood at is removed or hidden, or what it was opened from has closed.
- `within`: The part of the page it belongs to: it closes when this is removed or hidden. Its button or another element does the same without it, but a point or a function can’t tell.
- `onCancel`: The user wants to close it with Escape, its button or a click somewhere else. It stays open when this returns false, for example because something in it isn’t saved.
- `open(), close(), toggle(), isOpen`: open(element) and open(event) open it beside an element or at the mouse, without a button.
- `update({ … })`: Changes the options that are given.
- `dispose()`: When it is no longer needed. Not necessary when its button is removed too.

## Types

```ts
class Popover {
    constructor(props: PopoverProps);
    cancel(): void; // What Escape and a click on its button do.
    readonly isOpen: boolean;
    open(at?: Anchor): void;
    close(): void;
    toggle(at?: Anchor): void;
}

interface PopoverProps {
    content: Node | (() => Node | PopoverContent);
    label?: string;
    matchWidth?: boolean;
    maxHeight?: number;
    resizable?: boolean | "limit";
    onResize?: () => void;
    onCancel?: () => unknown;
    takesFocus?: boolean;
    button?: HTMLElement;
    placement?: Placement;
    onOpen?: () => void;
    onClose?: (reason: CloseReason) => void;
    within?: Element;
}

interface PopoverContent {
    readonly root: Node; // What is put into the popover.
    mount(): unknown; // When `root` is in the page, so that it can be measured and get the focus.
    dispose(): void;
}

type CloseReason = "user" | "page" | "dispose" | "anchor";

type Placement = Side | `${Side}-start` | `${Side}-end`;

type Side = "top" | "bottom" | "left" | "right";

type Anchor = Element | Point | (() => Element | undefined);

interface Point {
    x: number;
    y: number;
}
```

## Examples

### Settings behind a button

```html
<button class="pk-button"><svg data-icon="settings"></svg>View</button>
<template>
    <div class="pk-panel-body pk-choices" style="width: 220px">
        <label class="pk-choice"><input type="checkbox" class="pk-switch" checked>Wrap lines</label>
        <label class="pk-choice"><input type="checkbox" class="pk-switch">Line numbers</label>
        <label class="pk-choice"><input type="checkbox" class="pk-switch" checked>Minimap</label>
    </div>
</template>
```

```js
new Popover({
    button: root.querySelector("button"),
    content: root.querySelector("template").content,
});
```

### With a title and a button that closes it

```html
<button class="pk-button">Filter</button>
<template>
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Filter</h3>
        <button class="pk-icon-button pk-push" aria-label="Close" title="Close"><svg data-icon="close"></svg></button>
    </header>
    <div class="pk-panel-body" style="display: grid; gap: 12px; width: 260px">
        <label class="pk-field">
            <span class="pk-field-label">City</span>
            <input class="pk-input" placeholder="All" autofocus>
        </label>
        <fieldset class="pk-choices" data-layout="row">
            <legend class="pk-field-label">Station</legend>
            <label class="pk-choice"><input type="checkbox" class="pk-checkbox" checked>Works</label>
            <label class="pk-choice"><input type="checkbox" class="pk-checkbox">Is offline</label>
        </fieldset>
    </div>
</template>
```

```js
const content = root.querySelector("template").content;
const close = content.querySelector("button");
const filter = new Popover({ button: root.querySelector("button"), content });
close.onclick = () => filter.close();
```

### Long text that can be made larger

Drag the corner

```html
<button class="pk-button"><svg data-icon="history"></svg>History</button>
<template>
    <div class="pk-panel-body" style="width: 280px"></div>
</template>
```

```js
const content = root.querySelector("template").content;
content.firstElementChild.append(
    ...Array.from({ length: 30 }, (_, i) => {
        const line = document.createElement("div");
        line.textContent = 30 - i + ". Station " + (((i * 7) % 12) + 1) + " has sent its data";
        return line;
    }),
);
new Popover({ button: root.querySelector("button"), content, maxHeight: 200, resizable: true });
```

### A list that is made when it opens

```html
<button class="pk-button"><svg data-icon="columns"></svg>Station</button>
```

```js
const button = root.querySelector("button");
let station = 3;
let list;
const popover = new Popover({
    button,
    label: "Station",
    content: () => {
        list = new List({
            label: "Station",
            items: Array.from({ length: 40 }, (_, i) => ({ value: i + 1, label: "Station " + (i + 1) })),
            value: station,
            maxRows: 8,
            selectable: false, // one click takes it
            onOpenItem: (item) => {
                station = item.value;
                popover.close();
                button.lastChild.textContent = item.label;
            },
        });
        list.root.style.width = "160px"; // a list has no width of its own
        return list;
    },
    onOpen: () => list.focus(),
});
```

### Sides

```html
<button class="pk-button">top</button>
<button class="pk-button">right</button>
<button class="pk-button">bottom-start</button>
<button class="pk-button">bottom-end</button>
<button class="pk-button">left</button>
```

```js
for (const button of root.querySelectorAll("button")) {
    const content = document.createElement("div");
    content.className = "pk-panel-body";
    content.textContent = "This one stands at " + button.textContent;
    new Popover({ button, content, placement: button.textContent });
}
```

---
title: "Split button"
summary: "An action that most people want, and an arrow with its variations: Pull, and behind the arrow Pull with rebase."
---

# Split button

No script: classes on native elements.

## Rules

- The action on the left works with one click, and it is in the menu too, so that the menu is complete.
- The menu has variations of that action. For different actions take a button that only opens a menu.
- Both buttons have the same variant and size.
- The arrow has an aria-label and a title that say what is in the menu, and aria-haspopup="menu".
- Give the arrow to a Menu as its button. The menu stands below both buttons, and sets aria-expanded.

## Classes and attributes

- `pk-split-button`: On the element around exactly two buttons: the action, then the arrow.
- `pk-button, pk-icon-button`: On the two buttons, with their usual variants and sizes. The arrow becomes narrow by itself.
- `aria-expanded="true"`: On the arrow while the menu is open: it stays pressed.
- `disabled`: On either of the two. The arrow can stay usable when the action isn't.

## Examples

### Variants

```html
<div class="pk-split-button">
    <button class="pk-button" data-variant="primary"><svg data-icon="run"></svg>Run</button>
    <button class="pk-button" data-variant="primary" aria-label="More ways to run" title="More ways to run" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>
<div class="pk-split-button">
    <button class="pk-button"><svg data-icon="download"></svg>Pull</button>
    <button class="pk-button" aria-label="More ways to pull" title="More ways to pull" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>
<div class="pk-split-button">
    <button class="pk-button" data-variant="quiet">Export</button>
    <button class="pk-button" data-variant="quiet" aria-label="Other formats" title="Other formats" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>
```

```js
const [run, pull, exportAs] = root.querySelectorAll("[aria-haspopup]");

new Menu({
    button: run,
    items: [
        { label: "Run", icon: "run", hotKey: "F5" },
        { label: "Run selection", hotKey: "Ctrl+Enter" },
        { label: "Run all", icon: "run-all" },
    ],
});
new Menu({
    button: pull,
    items: [{ label: "Pull", icon: "download" }, { label: "Pull with rebase" }, { label: "Fetch only" }],
});
new Menu({
    button: exportAs,
    items: [{ label: "CSV" }, { label: "JSON" }, { label: "Excel" }],
});
```

### Icon only

```html
<div class="pk-split-button">
    <button class="pk-icon-button" aria-label="New page" title="New page"><svg data-icon="plus"></svg></button>
    <button class="pk-icon-button" aria-label="Other kinds of page" title="Other kinds of page" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>
```

```js
new Menu({
    button: root.querySelector("[aria-haspopup]"),
    items: [{ label: "Text page", icon: "plus" }, { label: "Grid", icon: "columns" }, { label: "Drawing", icon: "edit" }],
});
```

### Small, open and disabled

```html
<div class="pk-split-button">
    <button class="pk-button" data-size="small"><svg data-icon="download"></svg>Small</button>
    <button class="pk-button" data-size="small" aria-label="More" title="More" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>
<div class="pk-split-button">
    <button class="pk-button">Open</button>
    <button class="pk-button" aria-label="More" title="More" aria-haspopup="menu" aria-expanded="true"><svg data-icon="chevron-down"></svg></button>
</div>
<div class="pk-split-button">
    <button class="pk-button" disabled>Disabled</button>
    <button class="pk-button" aria-label="More" title="More" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>
```

```js
for (const arrow of root.querySelectorAll("[aria-haspopup]:not([aria-expanded])")) {
    new Menu({ button: arrow, items: [{ label: "First way" }, { label: "Second way" }] });
}
```

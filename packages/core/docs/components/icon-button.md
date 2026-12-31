---
title: "Icon button"
summary: "An action with an icon only, for toolbars, panel headers and rows, where people know the icon after a day."
---

# Icon button

No script: classes on native elements.

## Rules

- Always with aria-label and title: nobody can guess every icon.
- Only for icons that are widely known, such as close, refresh, copy. Otherwise take a button with a text.
- It has no ground of its own, so several of them stay quiet beside each other.
- aria-pressed for what the button switches on and off. A tone when it only shows that something is there, such as a bookmark or a sound.

## Classes and attributes

- `pk-icon-button`: The button, square, with one icon in it.
- `data-size="small"`: 24 px instead of 26.
- `data-variant="danger"`: Turns red under the mouse.
- `aria-pressed="true"`: Switched on.
- `data-tone`: accent, success, warning, danger or info: a state that the icon shows, such as a bookmark that is set.
- `disabled`: As in HTML.

## Examples

### In a row

```html
<button class="pk-icon-button" aria-label="Copy" title="Copy"><svg data-icon="copy"></svg></button>
<button class="pk-icon-button" aria-label="Edit" title="Edit"><svg data-icon="edit"></svg></button>
<button class="pk-icon-button" aria-label="Paste" title="Paste" disabled><svg data-icon="paste"></svg></button>
<button class="pk-icon-button" data-variant="danger" aria-label="Delete" title="Delete"><svg data-icon="delete"></svg></button>
```

### Small

```html
<button class="pk-icon-button" data-size="small" aria-label="Expand all" title="Expand all"><svg data-icon="tree-expanded"></svg></button>
<button class="pk-icon-button" data-size="small" aria-label="Collapse all" title="Collapse all"><svg data-icon="tree-collapsed"></svg></button>
<button class="pk-icon-button" data-size="small" aria-label="More" title="More"><svg data-icon="more-horiz"></svg></button>
```

### On and off

```html
<button class="pk-icon-button" aria-pressed="true" aria-label="Match case" title="Match case"><svg data-icon="case-sensitive"></svg></button>
<button class="pk-icon-button" aria-pressed="false" aria-label="Filter" title="Filter"><svg data-icon="filter-table"></svg></button>
<button class="pk-icon-button" aria-pressed="false" aria-label="Pin" title="Pin"><svg data-icon="pin"></svg></button>
```

### With a state

```html
<button class="pk-icon-button" data-tone="accent" aria-label="Edit bookmark" title="Edit bookmark"><svg data-icon="star-filled"></svg></button>
<button class="pk-icon-button" data-tone="accent" aria-label="Mute" title="Mute"><svg data-icon="volume"></svg></button>
<button class="pk-icon-button" data-tone="warning" aria-label="Show problems" title="Show problems"><svg data-icon="warning"></svg></button>
```

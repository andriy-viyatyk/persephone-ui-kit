---
title: "Segmented control"
summary: "One of two to five short choices, all of them in view: a view, a mode, the tabs of a small panel. Radio buttons in the look of one control."
---

# Segmented control

`import { SegmentedControl } from "@persephone-ui/core";`

## Rules

- Something changes at once: another view, another filter. In a form that is saved later take radio buttons.
- Two to five choices of one or two words. For more, or for longer ones, take a select.
- One is always chosen. For a single thing that is on or off take a button with aria-pressed.
- All inputs of one control have the same name, and no other control on the page has it: the browser needs it for the arrow keys.
- An icon alone needs a title on the `<label>` and an aria-label on the `<input>`.
- When a script makes it anyway, take the class SegmentedControl: it draws the same HTML and takes care of the name.

## Classes, options and members

- `pk-segments`: On the element around the choices, with role="radiogroup" and an aria-label. In it one `<label>` with a radio `<input>` for each choice.
- `data-size="small"`: 24 px high instead of 26.
- `checked, disabled`: On the `<input>`, as in HTML. The event change says that another one was chosen.
- `items`: Of the class: the choices, each with value, label, icon, tooltip and disabled. Without a label the tooltip is what a screen reader says, so it is a text then; else it may be a function too. name is written as data-name on the `<label>`, for tests and agents.
- `value`: Of the class: the chosen one, or null. control.value is always the current one.
- `focus()`: Of the class: goes to the chosen one, or to the first.
- `onChange(value, item)`: Of the class: the user has chosen another one. Not called after update.

## Types

```ts
class SegmentedControl<Value extends string = string> {
    constructor(props?: SegmentedControlProps<Value>);
    readonly value: Value | null;
    focus(): void;
}

interface SegmentedControlProps<Value extends string = string> {
    items?: Segment<Value>[];
    value?: Value | null;
    onChange?: (value: Value, item: Segment<Value>) => void;
    label?: HTMLElement | string;
    size?: "small";
    disabled?: boolean;
}

interface Segment<Value extends string = string> {
    value: Value;
    label?: string;
    name?: string;
    icon?: IconName | Element;
    tooltip?: ItemTooltip;
    disabled?: boolean;
}
```

Elsewhere: `ItemTooltip` in [Tooltip](tooltip.md).

## Examples

### Text

```html
<div class="pk-segments" role="radiogroup" aria-label="Show">
    <label><input type="radio" name="show" value="changes" checked>Changes</label>
    <label><input type="radio" name="show" value="branches">Branches</label>
    <label><input type="radio" name="show" value="tags">Tags</label>
</div>
```

### With icons

```html
<div class="pk-segments" role="radiogroup" aria-label="Theme">
    <label><input type="radio" name="theme" checked><svg data-icon="moon"></svg>Dark</label>
    <label><input type="radio" name="theme"><svg data-icon="sun"></svg>Light</label>
</div>
<div class="pk-segments" role="radiogroup" aria-label="View">
    <label title="List"><input type="radio" name="view" aria-label="List" checked><svg data-icon="view-list"></svg></label>
    <label title="Small pictures"><input type="radio" name="view" aria-label="Small pictures"><svg data-icon="view-landscape"></svg></label>
    <label title="Large pictures"><input type="radio" name="view" aria-label="Large pictures"><svg data-icon="view-landscape-big"></svg></label>
</div>
```

### It changes something at once

```html
<div class="pk-segments" role="radiogroup" aria-label="Unit">
    <label><input type="radio" name="unit" value="-2 °C" checked>Celsius</label>
    <label><input type="radio" name="unit" value="28.4 °F">Fahrenheit</label>
    <label><input type="radio" name="unit" value="271.2 K">Kelvin</label>
</div>
<output>-2 °C</output>
```

```js
root.querySelector(".pk-segments").addEventListener("change", (event) => {
    root.querySelector("output").textContent = event.target.value;
});
```

### Made by a script

```html
<output>Preview</output>
```

```js
const view = new SegmentedControl({
    label: "View",
    value: "preview",
    items: [
        { value: "text", label: "Text" },
        { value: "preview", label: "Preview" },
        { value: "tree", icon: "tree-expanded", tooltip: "Tree" },
    ],
    onChange: (value) => (root.querySelector("output").textContent = value),
});
root.prepend(view.mount());
```

### Small and disabled

```html
<div class="pk-segments" data-size="small" role="radiogroup" aria-label="Small">
    <label><input type="radio" name="small" checked>Local</label>
    <label><input type="radio" name="small">Remote</label>
</div>
<div class="pk-segments" role="radiogroup" aria-label="One disabled">
    <label><input type="radio" name="one" checked>Text</label>
    <label><input type="radio" name="one" disabled>Grid</label>
    <label><input type="radio" name="one">Tree</label>
</div>
<div class="pk-segments" role="radiogroup" aria-label="All disabled">
    <label><input type="radio" name="all" checked disabled>Text</label>
    <label><input type="radio" name="all" disabled>Grid</label>
</div>
```

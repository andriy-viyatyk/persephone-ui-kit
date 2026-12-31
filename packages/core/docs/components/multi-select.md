---
title: "Multi-select"
summary: "A field with a list below it, in which every item has a checkbox. For filters and forms."
---

# Multi-select

`import { MultiSelect } from "@persephone-ui/core";`

## Rules

- Where there is room, take a list with checkboxes: one sees everything without a click.
- Every change works at once, while the list is open.
- Say with the placeholder what it means when nothing is selected, for example “All cities” in a filter.
- With a label above it, put both into a `<div class="pk-field">`, not into a `<label>`, and give the label element to it.
- Set selectAll when selecting everything makes sense.

## Options and members, besides those of a select

- `value`: The values of the selected items, an array. select.value is always the current one.
- `onChange(value, items)`: The user has changed something. Both are in the order of the items.
- `clearable: false`: Without it there is an x while the mouse is on the field, which takes all away. The Delete key does the same.
- `selectAll`: Has a checkbox for all items above the list.
- `format(items)`: Makes the text in the field. Without it there are the labels and, from two on, their number.
- `readOnly`: The list opens, but can't be changed.
- `Search`: The list has one by itself, when it has more items than maxRows.
- `Keys`: Enter, Space or an arrow key open the list. There, as in a list with checkboxes; Escape closes.

## Types

```ts
class MultiSelect<Item extends ListItem = ListItem> {
    constructor(props?: MultiSelectProps<Item>);
    readonly value: Item["value"][];
    focus(): void;
    readonly isOpen: boolean;
    open(): void;
    close(): void;
}

interface MultiSelectProps<Item extends ListItem> {
    value?: Item["value"][];
    onChange?: (value: Item["value"][], items: Item[]) => void;
    selectAll?: boolean;
    format?: (items: Item[]) => string;
    items?: Item[] | (() => Item[] | Promise<Item[]>);
    label?: HTMLElement | string; // The element with the label, or the name, when none is shown.
    placeholder?: string; // Stands in the field while nothing is selected.
    maxRows?: number;
    size?: "small";
    disabled?: boolean;
    readOnly?: boolean;
    invalid?: boolean;
    clearable?: boolean;
    empty?: string | Element; // What stands in the list when there are no items.
}

interface ListItem {
    value: string | number;
    label: string;
    icon?: IconName | Element; // The name of an icon, or an element.
    trailing?: string | Element | (() => string | Element); // Stands at the right end: a text, an element, or, in a long list, a function that makes it when the row is drawn.
    trailingVisibility?: "always" | "hover"; // "hover": only while the mouse is on the row. For buttons.
    tooltip?: string | (() => TooltipContent | Promise<TooltipContent>); // More than the label says, or, as for `setTooltip`, a function that makes it when it is shown. A label that is cut off is shown as a tooltip anyway.
    disabled?: boolean;
    section?: boolean; // A heading above the items that follow. It can't be chosen.
}
```

Elsewhere: `setTooltip` in [Tooltip](tooltip.md), `TooltipContent` in [Tooltip](tooltip.md).

## Examples

### In a form

```html
<div style="display: grid; gap: 12px; width: 280px">
    <div class="pk-field"><span class="pk-field-label">Cities</span></div>
    <div class="pk-field"><span class="pk-field-label">Days</span></div>
    <span class="result"></span>
</div>
```

```js
const [cities, days] = root.querySelectorAll(".pk-field");
const names = "Lviv|Odesa|Kharkiv|Poltava|Uzhhorod|Chernivtsi|Dnipro|Rivne|Lutsk|Ternopil|Sumy|Kherson|Zhytomyr|Cherkasy".split("|");

cities.append(
    new MultiSelect({
        label: cities.firstElementChild,
        placeholder: "All cities",
        selectAll: true,
        items: names.map((name, index) => ({ value: index, label: name })),
        value: [0, 1, 4, 5],
        onChange: (value, items) => (root.querySelector(".result").textContent = "Selected: " + (items.map((item) => item.label).join(", ") || "nothing")),
    }).mount(),
);
days.append(
    new MultiSelect({
        label: days.firstElementChild,
        placeholder: "Every day",
        items: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((name) => ({ value: name, label: name })),
    }).mount(),
);
```

### With a text of its own

```html
<section class="pk-panel" style="width: 560px">
    <div class="pk-toolbar"></div>
</section>
```

```js
const kinds = new MultiSelect({
    label: "Kinds of messages",
    items: ["Errors", "Warnings", "Information"].map((name) => ({ value: name, label: name })),
    value: ["Errors", "Warnings"],
    format: (items) => (items.length === 3 ? "All messages" : items.length + " of 3 kinds"),
    placeholder: "No messages",
});
root.querySelector(".pk-toolbar").append(kinds.mount());
```

### States

```js
const items = ["Lviv", "Odesa", "Kharkiv"].map((name) => ({ value: name, label: name }));
for (const options of [{ size: "small" }, { disabled: true }, { readOnly: true }, { invalid: true, value: [] }]) {
    const cities = new MultiSelect({ label: "Cities", placeholder: "Select cities", value: ["Lviv", "Odesa"], items, ...options });
    cities.root.style.width = "160px";
    root.append(cities.mount());
}
```

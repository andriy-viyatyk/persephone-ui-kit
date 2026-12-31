---
title: "Select"
summary: "A field with a list below it, of which one item is selected. Typing in the field searches in the list."
---

# Select

`import { Select } from "@persephone-ui/core";`

## Rules

- Take it instead of a native `<select>`, whose list can't have the look of the kit.
- For 2 to 4 short choices a segmented control or radio buttons are better: one sees all of them.
- When it may be empty, set clearable, and say with the placeholder what that means, for example “All cities” in a filter.
- With a label above it, put both into a `<div class="pk-field">`, not into a `<label>`, and give the label element to the select.
- It is as wide as its container, in a toolbar 220px. Another width is a style on select.root. The list gets wider when its labels need it.
- Items that take time to load: give a function, not an array.
- For actions take a menu or a split button, for several values a MultiSelect.

## Options and members

- `items`: As for a list: value, label, icon, trailing, tooltip, disabled, section. Or a function that returns them, or a promise of them. It is called once: when the list opens, or at once, when there is a value whose label isn't known. Another function in update loads anew, so give the same one, not one that is written there.
- `value`: The value of the selected item, or null. select.value is always the current one.
- `onChange(value, item)`: The user has selected another item, or emptied the field: null and undefined. Not called after update.
- `clearable`: The user can empty the field: with an x while the mouse is on it, or with the Delete key.
- `label`: The element with the label, or a text when none is shown.
- `placeholder`: Stands in the field while nothing is selected.
- `maxRows`: Height of the list at most, in rows; 10 without it. With more items the list has a handle, with which the user makes it larger; it remembers the size.
- `empty`: A text or an element for a list without items.
- `size`: “small” for a dense toolbar.
- `disabled, readOnly, invalid`: As for an input. With readOnly the text can be copied, and nothing opens.
- `open(), close(), isOpen, focus()`: For the rare case that the page does it.
- `update({ … }), dispose()`: Changes the options that are given; ends it.
- `Keys`: Arrow keys, Space or typing open the list. Arrows and Page up and down go to an item, Enter selects it, Escape closes.

## Types

```ts
class Select<Item extends ListItem = ListItem> {
    constructor(props?: SelectProps<Item>);
    readonly value: Item["value"] | null;
    focus(): void;
    open(): void;
    readonly isOpen: boolean;
    close(): void;
}

interface SelectProps<Item extends ListItem> {
    value?: Item["value"] | null;
    onChange?: (value: Item["value"] | null, item: Item | undefined) => void;
    items?: Item[] | (() => Item[] | Promise<Item[]>);
    label?: HTMLElement | string;
    placeholder?: string;
    maxRows?: number;
    size?: "small";
    disabled?: boolean;
    readOnly?: boolean;
    invalid?: boolean;
    clearable?: boolean;
    empty?: string | Element;
}

interface ListItem {
    value: string | number;
    label: string;
    icon?: IconName | Element;
    trailing?: string | Element | (() => string | Element);
    trailingVisibility?: "always" | "hover"; // "hover": only while the mouse is on the row. For buttons.
    tooltip?: string | (() => TooltipContent | Promise<TooltipContent>);
    disabled?: boolean;
    section?: boolean;
}
```

Elsewhere: `TooltipContent` in [Tooltip](tooltip.md).

## Examples

### In a form

Type to search

```html
<div style="display: grid; gap: 12px; width: 280px">
    <div class="pk-field"><span class="pk-field-label">Station</span></div>
    <div class="pk-field"><span class="pk-field-label">Units</span></div>
    <div class="pk-field"><span class="pk-field-label">Send to</span></div>
    <span class="result"></span>
</div>
```

```js
const [station, units, target] = root.querySelectorAll(".pk-field");
const result = root.querySelector(".result");
const names = ("Lviv, airport|Lviv, centre|Odesa, harbour|Odesa, lighthouse|Kharkiv, north|Kharkiv, university|Poltava, station|" +
    "Uzhhorod, castle|Chernivtsi, roof|Dnipro, bridge|Dnipro, island|Rivne, park|Lutsk, tower|Ternopil, lake|Sumy, garden").split("|");

station.append(
    new Select({
        label: station.firstElementChild,
        placeholder: "Select a station",
        clearable: true,
        items: names.map((name, index) => ({ value: index, label: name, disabled: name === "Dnipro, island" })),
        onChange: (value, item) => (result.textContent = "Selected: " + (item?.label ?? "nothing")),
    }).mount(),
);
units.append(
    new Select({
        label: units.firstElementChild,
        value: "metric",
        items: [
            { value: "metric", label: "Metric", trailing: "°C, km/h" },
            { value: "imperial", label: "Imperial", trailing: "°F, mph" },
        ],
    }).mount(),
);
target.append(
    new Select({
        label: target.firstElementChild,
        value: "file",
        items: [
            { value: "file", label: "File", icon: "save" },
            { value: "clipboard", label: "Clipboard", icon: "copy" },
            { value: "browser", label: "Browser", icon: "globe" },
        ],
    }).mount(),
);
```

### In a toolbar

The list is wider than the field

```html
<section class="pk-panel" style="width: 560px">
    <div class="pk-toolbar">
        <span class="pk-toolbar-text">Model</span>
        <button class="pk-button pk-push"><svg data-icon="run"></svg>Run</button>
    </div>
</section>
```

```js
const model = new Select({
    label: "Model",
    value: "short",
    items: [
        { value: "global", label: "Whole world", section: true },
        { value: "short", label: "Short, 3 days" },
        { value: "long", label: "Long, 14 days, calculated twice a day" },
        { value: "local", label: "Only Europe", section: true },
        { value: "fine", label: "Fine, 2 km, for the mountains", trailing: "slow" },
    ],
});
model.root.style.flexBasis = "150px";
root.querySelector(".pk-toolbar-text").after(model.mount());
```

### Items that are loaded

The second one has a value, so it loads at once; the third fails

```js
const load = () =>
    new Promise((done) => setTimeout(() => done(["Lviv", "Odesa", "Kharkiv"].map((name, index) => ({ value: index, label: name }))), 1500));
const fail = () => new Promise((_, failed) => setTimeout(() => failed(new Error("No connection")), 800));

for (const options of [{ items: load }, { items: load, value: 1 }, { items: fail }]) {
    const city = new Select({ label: "City", placeholder: "City", ...options });
    city.root.style.width = "160px";
    root.append(city.mount());
}
```

### States

```js
const items = ["Lviv", "Odesa", "Kharkiv"].map((name) => ({ value: name, label: name }));
for (const options of [{ size: "small" }, { disabled: true }, { readOnly: true }, { invalid: true, value: null }]) {
    const city = new Select({ label: "City", placeholder: "Select a city", value: "Lviv", items, ...options });
    city.root.style.width = "150px";
    root.append(city.mount());
}
```

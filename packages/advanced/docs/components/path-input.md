---
title: "Path input"
summary: "A field for a path, such as a category or a folder. Below it one finds what is there already, level by level."
---

# Path input

`import { PathInput } from "@persephone-ui/advanced";`

## Rules

- For a place that the user may also invent. When it has to exist, show a tree, or a select.
- Give it all paths that exist. A folder is known from the paths in it, and needs no entry of its own.
- An arrow at the end of a suggestion says that there is more in it. Choosing it goes on with the next level.
- Any text can be typed. Check it in onChange, set invalid, and say below the field what is wrong.
- With a label above it, put both into a `<div class="pk-field">`, not into a `<label>`, and give the label element to it.

## Options and members

- `value`: The path. pathInput.value is always what stands in the field, without a separator at its end.
- `onChange(value)`: The user has finished: with Enter, by choosing the last name, with the x, or by leaving the field. Only when the path is another one.
- `onInput(value)`: With every letter, for example to enable a button.
- `paths`: Paths that exist already, an array of strings in any order. One that ends with a separator is an empty folder.
- `separator`: Stands between the names. “/” without it.
- `maxDepth`: The last level that has suggestions. With 2, “work/stations” is a whole path, whatever is in it.
- `label`: The element with the label, or the name, when none is shown.
- `placeholder`: Stands in the empty field.
- `size: "small"`: 24 px high.
- `maxRows`: Height of the suggestions at most. 10 without it.
- `disabled, readOnly, invalid`: As for an input.
- `focus()`: Puts the cursor into it.
- `Typing`: Finds names in the folder that is typed so far, also by a part of the name; those that begin with the text come first.
- `Keys`: Arrow down goes to the suggestions, Enter or Tab takes one, Escape closes them. Otherwise Enter takes what is typed, also when it is a folder. Ctrl+Enter does that too, and goes on to the form around it.

## Types

```ts
class PathInput {
    constructor(props?: PathInputProps);
    readonly value: string;
    focus(): void;
}

interface PathInputProps {
    value?: string;
    onChange?: (value: string) => void;
    onInput?: (value: string) => void;
    paths?: string[];
    separator?: string;
    maxDepth?: number;
    label?: HTMLElement | string;
    placeholder?: string;
    maxRows?: number;
    size?: "small";
    disabled?: boolean;
    readOnly?: boolean;
    invalid?: boolean;
}
```

## Examples

### In a form

```html
<div class="pk-field"><span class="pk-field-label">Category</span></div>
<span class="result"></span>
```

```js
const [field, result] = root.children;
field.append(
    new PathInput({
        label: field.firstElementChild,
        placeholder: "Category, for example work/reports",
        value: "work/stations/north",
        paths: [
            "home/garden", "home/garden/roses", "home/repairs", "music", "photos/2025", "photos/2026/harbour", "photos/2026/snow",
            "work/reports", "work/stations/east", "work/stations/north", "work/stations/north sea/buoys", "work/stations/south", "work/tides",
        ],
        onChange: (value) => (result.textContent = "Category: " + (value || "none")),
    }).mount(),
);
```

### Folders of a disk

Another separator, and many names in a folder

```html
<div class="pk-field"><span class="pk-field-label">Save in</span></div>
```

```js
const [field] = root.children;
const stations = Array.from({ length: 60 }, (_, index) => "D:\\measurements\\2026\\station-" + (index + 1));
field.append(
    new PathInput({
        label: field.firstElementChild,
        separator: "\\",
        size: "small",
        value: "D:\\measurements\\2026\\station-24",
        paths: ["C:\\Temp", "D:\\archive\\2024", "D:\\archive\\2025", "D:\\measurements\\drafts", ...stations],
    }).mount(),
);
```

### States

```js
const value = "archive/2024/measurements of all stations in the north/wind and waves/january";
for (const options of [{ disabled: true, value: "work/tides" }, { readOnly: true }, { invalid: true, value: "work//tides" }]) {
    root.append(new PathInput({ label: "Category", value, paths: ["work/tides"], ...options }).mount());
}
```

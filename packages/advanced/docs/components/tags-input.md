---
title: "Tags input"
summary: "A field with several words that the user types or picks: tags of a note, file patterns, addresses."
---

# Tags input

`import { TagsInput } from "@persephone-ui/advanced";`

## Rules

- For words of the user's own. When all choices are known and there are few, take a multi-select.
- Give it the tags that exist already as suggestions, so that the same thing isn't written in two ways.
- In a filter set allowNew: false, because a tag that nothing has finds nothing.
- The placeholder says what to do: “Add a tag”. It is seen only while the field is empty.
- With a label above it, put both into a `<div class="pk-field">`, not into a `<label>`, and give the label element to it.
- The field is as wide as its container, and gets higher with more tags.

## Options and members

- `value`: The tags, an array of strings. tagsInput.value is always the current one.
- `onChange(value)`: The user has added or removed something.
- `suggestions`: Tags that exist already. Those that aren't in the field yet are offered below it; typing searches in them.
- `allowNew: false`: Only suggestions can be added.
- `label`: The element with the label, or the name, when none is shown.
- `placeholder`: Stands in the field while there are no tags.
- `size: "small"`: 24 px high, with one line.
- `maxRows`: Height of the suggestions at most. 10 without it.
- `disabled, readOnly, invalid`: As for an input.
- `focus()`: Puts the cursor into it.
- `Adding`: Enter, a comma, or leaving the field makes a tag of what is typed. A pasted text is divided at commas and lines. A tag that is there already isn't added again, and upper and lower case don't matter for that.
- `Keys`: Arrow down goes to the suggestions, Escape closes them. In the empty field Backspace or arrow left goes to the last tag; there Delete or Backspace removes it.

## Types

```ts
class TagsInput {
    constructor(props?: TagsInputProps);
    readonly value: string[];
    focus(): void;
}

interface TagsInputProps {
    value?: string[];
    onChange?: (value: string[]) => void;
    suggestions?: string[];
    allowNew?: boolean;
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
<div class="pk-field"><span class="pk-field-label">Tags</span></div>
<span class="result"></span>
```

```js
const [field, result] = root.children;
field.append(
    new TagsInput({
        label: field.firstElementChild,
        placeholder: "Add a tag",
        value: ["harbour", "work:tides"],
        suggestions: ["forecast", "garden", "harbour", "home:cooking", "home:repairs", "music", "photos", "travel", "work:stations", "work:tides"],
        onChange: (value) => (result.textContent = "Tags: " + (value.join(", ") || "none")),
    }).mount(),
);
```

### In a filter

Only tags that exist

```html
<div class="pk-field"><span class="pk-field-label">Notes with the tags</span></div>
```

```js
const [field] = root.children;
field.append(
    new TagsInput({
        label: field.firstElementChild,
        placeholder: "All notes",
        allowNew: false,
        size: "small",
        suggestions: Array.from({ length: 60 }, (_, index) => ["idea", "station", "report"][index % 3] + "-" + (index + 1)),
    }).mount(),
);
```

### Without suggestions

```html
<div class="pk-field"><span class="pk-field-label">Folders to leave out</span></div>
```

```js
const [field] = root.children;
field.append(
    new TagsInput({
        label: field.firstElementChild,
        placeholder: "Name or pattern",
        value: ["node_modules", ".git", "dist", "coverage", "**/generated/**/*.d.ts", "archive/2024/measurements-of-all-stations-in-the-north"],
    }).mount(),
);
```

### States

```js
for (const options of [{ disabled: true }, { readOnly: true }, { invalid: true, value: [], placeholder: "Add at least one tag" }]) {
    root.append(new TagsInput({ label: "Tags", value: ["harbour", "photos"], ...options }).mount());
}
```

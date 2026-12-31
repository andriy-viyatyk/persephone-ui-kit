---
title: "Date input"
summary: "A field for a date: the user types it, or chooses it from a calendar below the field."
---

# Date input

`import { DateInput } from "@persephone-ui/dates";`

## Rules

- For a date that is always in view, such as in a journal, take a calendar. For two dates that belong together take a date range input.
- The value is a text such as “2026-03-11”, whatever the format of the field is, or null.
- Set dateDefaults.format once for the whole page: “dd.MM.yyyy”, “MM/dd/yyyy”. Without it dates look like the value.
- Say with min, max and disabledDays what is possible. The field refuses the rest, and its tooltip says why.
- The field is as wide as its container, and in a toolbar as wide as a date. 138px are enough.
- With a label above it, put both into a `<div class="pk-field">`, not into a `<label>`, and give the label element to it.

## Options and members

- `value`: “2026-03-11”, or null. dateInput.value is the current one; while something is typed, still the one before.
- `onChange(value)`: The user has chosen another date, has typed one and pressed Enter or left the field, or has cleared the field.
- `problem, onProblem(problem)`: Why the typed text is refused: “text” (no complete date), “year” (far away: only 1900 to 2100, unless min or max is there), “min”, “max”, “disabled”. undefined when it is right again.
- `min, max, disabledDays`: What can be chosen, as for a calendar.
- `presets, extras, weekStart, locale`: For the calendar. A preset is taken at once, as a click on a day is.
- `scrollable: true`: The weeks of the calendar go on without an end, and the mouse wheel moves them.
- `calendarSize: "large"`: Larger days.
- `format`: yyyy, MM and dd, in any order, with something between them.
- `label`: The element with the label, or the name, when none is shown.
- `placeholder`: Stands in the empty field. Without it, the format.
- `dropdown: false, onInput(value)`: For a page that has a calendar beside the field: no button, nothing opens, and with every key what stands in the field now: a date, null, or undefined while it is no date yet.
- `clearable: false`: No x, for a field that must have a date.
- `size: "small"`: 24 px high.
- `disabled, readOnly, invalid`: As for an input.
- `focus(), open(), close()`: Puts the cursor into it; opens and closes the calendar.
- `Typing`: One part of the date is selected, and digits fill it and go on to the next one. Arrow up and down change it by one, arrow left and right go to another part. A two-digit year is one of this century. A date in another form can be pasted.
- `Keys`: Alt and arrow down, or F4, opens the calendar. Escape closes it and brings the old date back.

## Types

```ts
class DateInput {
    constructor(props?: DateInputProps);
    readonly value: string | null;
    readonly problem: DateProblem | undefined;
    readonly isOpen: boolean;
    focus(): void;
    open(): void;
    close(): void;
}

interface DateInputProps {
    onProblem?: (problem: DateProblem | undefined) => void;
    scrollable?: boolean;
    min?: string;
    max?: string;
    disabled?: boolean;
    format?: string;
    extras?: (date: string) => DayExtras | undefined;
    presets?: DatePreset<string>[];
    weekStart?: number;
    locale?: string;
    calendarSize?: "large";
    value?: string | null;
    onChange?: (value: string | null) => void;
    onInput?: (value: string | null | undefined) => void;
    placeholder?: string;
    label?: HTMLElement | string;
    size?: "small";
    readOnly?: boolean;
    invalid?: boolean;
    clearable?: boolean;
    dropdown?: boolean;
    disabledDays?: DisabledDays | DisabledDays[];
}

type DateProblem = "text" | "year" | "min" | "max" | "disabled";

interface DatePreset<Value extends string | OpenDateRange = string> {
    label: string;
    name?: string;
    value: Value | null | (() => Value | null);
    selected?: boolean;
}

interface DayExtras {
    text?: string;
    dot?: boolean | Tone; // A dot below the number: `true`, or a tone.
    tooltip?: string; // Says what the text or the dot means, also to a screen reader.
    className?: string; // For styles of the page.
}

type DisabledDays = string | { from: string; to: string; } | { weekdays: number[]; } | "past" | "future" | ((date: string) => boolean);
```

Elsewhere: `Tone` in [Notification](../../../core/docs/components/notification.md), `OpenDateRange` in [Date range input](date-range-input.md).

## Examples

### In a form

```html
<div class="pk-field"><span class="pk-field-label">Due</span></div>
<span class="result"></span>
```

```js
const [field, result] = root.children;
field.append(
    new DateInput({
        label: field.firstElementChild,
        presets: [
            { label: "Today", value: today },
            { label: "In a week", value: () => addDays(today(), 7) },
        ],
        onChange: (value) => (result.textContent = "Due: " + value),
    }).mount(),
);
```

### In a toolbar, with weeks that scroll

```html
<div class="pk-toolbar"></div>
```

```js
root.firstElementChild.append(new DateInput({ size: "small", label: "Day", value: today(), scrollable: true }).mount());
```

### Only some days

Working days from today on

```html
<div class="pk-field"><span class="pk-field-label">Visit</span><span class="pk-field-hint"></span></div>
```

```js
const [label, hint] = root.firstElementChild.children;
const why = { text: "Not a complete date", min: "This day is over", disabled: "Nobody is there at the weekend" };
hint.before(
    new DateInput({
        label,
        min: today(),
        disabledDays: { weekdays: [0, 6] },
        onProblem: (problem) => {
            hint.textContent = why[problem] ?? "";
            hint.className = problem ? "pk-field-error" : "pk-field-hint";
        },
    }).mount(),
);
```

### Other formats

```js
for (const format of ["dd.MM.yyyy", "MM/dd/yyyy"]) {
    const input = new DateInput({ format, label: format, value: "2026-03-11" });
    input.root.style.width = "140px";
    root.append(input.mount());
}
```

### States

```js
for (const options of [{ disabled: true }, { readOnly: true }, { invalid: true }]) {
    root.append(new DateInput({ label: "Date", value: "2026-03-11", ...options }).mount());
}
```

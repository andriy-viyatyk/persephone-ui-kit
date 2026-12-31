---
title: "Time input"
summary: "A field for a time of day: the user types it, or chooses hour and minute below the field."
---

# Time input

`import { TimeInput } from "@persephone-ui/dates";`

## Rules

- For a time of day, not for how long something takes.
- The value is a text with 24 hours such as “14:30”, however the field shows it, or null.
- For AM and PM set dateDefaults.hours24 = false once for the whole page.
- For a day with a time put a date input and a time input side by side.
- min and max lie in one day. For a shift over midnight check the two times yourself.
- The field is as wide as its container, and in a toolbar as wide as a time. 100px are enough, and 124px with AM and PM.
- With a label above it, put both into a `<div class="pk-field">`, not into a `<label>`, and give the label element to it.

## Options and members

- `value`: “14:30”, or null. timeInput.value is the current one; while something is typed or chosen, still the one before.
- `onChange(value)`: The user has chosen another time, has typed one and pressed Enter or left the field, or has cleared the field. Once, when the dropdown closes, not for each click in it.
- `problem, onProblem(problem)`: Why the typed text is refused: “text” (no complete time), “min”, “max”. undefined when it is right again.
- `min, max`: The earliest and the latest time.
- `step`: Minutes from one to the next in the dropdown, a divisor of 60. Without it 5. Every minute can be typed.
- `hours24: false`: 02:30 PM in place of 14:30, and a switch for AM and PM in the dropdown.
- `label`: The element with the label, or the name, when none is shown.
- `placeholder`: Stands in the empty field. Without it, the form.
- `clearable: false`: No x, for a field that must have a time.
- `size: "small"`: 24 px high.
- `disabled, readOnly, invalid`: As for an input.
- `focus(), open(), close()`: Puts the cursor into it; opens and closes the dropdown.
- `Typing`: Digits fill the hour and go on to the minute: 930 is 9:30, and 130 is 1:30. An hour alone is the full hour. Arrow up and down change the selected part. “2.30 p.m.” and similar texts can be pasted.
- `Typing with AM and PM`: A and P set the half of the day. Without them 7 to 11 is the morning and 12 to 6 the afternoon, and 14 becomes 02 PM.
- `Keys`: Alt and arrow down, or F4, opens the dropdown. There the arrow keys go from cell to cell, and Enter chooses. Escape closes it and brings the old time back.
- `formatTime(time), parseTime(text), toTimeString(date)`: To the text that the field shows, from a text that somebody has written, and from a Date.

## Types

```ts
class TimeInput {
    constructor(props?: TimeInputProps);
    readonly value: string | null;
    readonly problem: TimeProblem | undefined;
    readonly isOpen: boolean;
    focus(): void;
    open(): void;
    close(): void;
}

interface TimeInputProps {
    onProblem?: (problem: TimeProblem | undefined) => void;
    step?: number;
    hours24?: boolean;
    value?: string | null;
    onChange?: (value: string | null) => void;
    onInput?: (value: string | null | undefined) => void; // With every key: what stands in the field now, `null` for nothing, or `undefined`, when it is no value yet.
    placeholder?: string;
    label?: HTMLElement | string;
    size?: "small";
    disabled?: boolean;
    readOnly?: boolean;
    invalid?: boolean;
    clearable?: boolean;
    dropdown?: boolean;
    min?: string;
    max?: string;
}

type TimeProblem = "text" | "min" | "max";
```

## Examples

### In a form

```html
<div class="pk-field"><span class="pk-field-label">Start</span></div>
<span class="result"></span>
```

```js
const [field, result] = root.children;
field.append(
    new TimeInput({
        label: field.firstElementChild,
        value: "14:30",
        onChange: (value) => (result.textContent = "Start: " + value),
    }).mount(),
);
```

### With AM and PM

```html
<div class="pk-field"><span class="pk-field-label">Start</span></div>
<span class="result"></span>
```

```js
const [field, result] = root.children;
field.append(
    new TimeInput({
        label: field.firstElementChild,
        hours24: false,
        onChange: (value) => (result.textContent = "Start: " + value),
    }).mount(),
);
```

### With a date in a toolbar

```html
<div class="pk-toolbar"></div>
```

```js
const now = toTimeString(new Date());
root.firstElementChild.append(
    new DateInput({ size: "small", label: "Day", value: today() }).mount(),
    new TimeInput({ size: "small", label: "Time", value: now }).mount(),
);
```

### Only some times

Quarters of an hour, from 09:30 to 17:00

```html
<div class="pk-field"><span class="pk-field-label">Visit</span><span class="pk-field-hint"></span></div>
```

```js
const [label, hint] = root.firstElementChild.children;
const why = { text: "Not a complete time", min: "We open at 09:30", max: "The last visit is at 17:00" };
hint.before(
    new TimeInput({
        label,
        min: "09:30",
        max: "17:00",
        step: 15,
        onProblem: (problem) => {
            hint.textContent = why[problem] ?? "";
            hint.className = problem ? "pk-field-error" : "pk-field-hint";
        },
    }).mount(),
);
```

### States

```js
for (const options of [{ disabled: true }, { readOnly: true }, { invalid: true }]) {
    root.append(new TimeInput({ label: "Time", value: "08:15", ...options }).mount());
}
```

---
title: "Calendar"
summary: "One month that is always in view, of which the user selects a day or a range: a journal, a log, a plan."
---

# Calendar

`import { Calendar } from "@persephone-ui/dates";`

## Rules

- For a date in a form take a date input, for a range a date range input: they open a calendar when it is needed.
- Take scrollable: true when the user looks through many weeks, and doesn't think in months.
- For ranges that go from one month to another a dual calendar is easier.
- A calendar has no ground of its own. Put it on a panel, or into a popover.
- Dates are texts such as “2026-03-11”, without a time zone, and can be compared with < and >. A wrong one throws an error.
- Show with extras which days have something: with a dot, or with a count and size: "large". The tooltip says what it means.
- Set dateDefaults.weekStart, .locale and .format once for the whole page, not for each calendar.

## Options and members

- `value`: The selected day, “2026-03-11”, or null. calendar.value is always the current one. Another value shows its month.
- `selection: "range"`: The value is { from, to }, with both days, or null. The user drags over the days, or clicks on one and with Shift on another one.
- `scrollable: true`: The weeks go on without an end, and the mouse wheel moves them, one week with each step. Day 1 has the name of its month.
- `onChange(value)`: The user has selected something else. While the user drags, not yet.
- `onOpenDay(value)`: A double click on a day, or Enter.
- `month, onMonthChange(month)`: The month that is shown, “2026-03”, and the user has gone to another one. calendar.month is the current one. Give it once, or keep what onMonthChange says.
- `min, max`: The first and the last day that can be chosen. The user can't go to a month outside.
- `disabledDays`: Days that can't be chosen: “past”, “future”, { weekdays: [0, 6] }, { from, to }, a date, a function (date) => boolean, or an array of these.
- `minDays, maxDays, spanDisabled: true`: For a range: how many days it must and may have; it may go over days that can't be chosen.
- `extras(date)`: What a day shows besides its number: { text, dot, tooltip, className }. The text stands in the corner; dot is true or “success”, “warning”, “danger”, “info”.
- `refresh()`: Asks extras again, when its data have changed.
- `presets`: Buttons below the days, in one line: { label, value, name }. name is written as data-name. Those that have no room are in the menu of the last button, so put the most important ones first. The value is a date, null, or a function that returns one of these. With selected: true or false it is a button that is switched on or off.
- `onPreset(preset)`: The user has pressed a preset, also when its days are selected already.
- `weeks: "month"`: Only the weeks of the month, so the height changes. Without it there are always six.
- `size: "large"`: Larger days, for a text in the corner or for touch.
- `weekStart, locale`: 0 is Sunday and 1 Monday; the language of the names.
- `label`: The element with the label, or the name, when none is shown.
- `Keys`: Arrows, Home and End for the week, Page Up and Page Down for the month, with Shift for the year. Space or Enter selects, with Shift the range up to there. Escape ends dragging.
- `today(), addDays(date, 7), addMonths(date, 1), weekdayOf(date)`: Functions for such dates.
- `formatDate(date), parseDate(text), toDateString(new Date())`: To a text for people, back again (null when it is no date), and from a Date. formatRange and parseRange do it for a range.

## Types

```ts
class Calendar<Selection extends CalendarSelection = "day"> {
    constructor(props?: CalendarProps<Selection>);
    readonly month: string;
    readonly value: CalendarValue<Selection> | null;
    focus(): void; // Puts the keyboard on a day: where it was last, else the selected one, else today.
    refresh(): void;
}

interface CalendarProps<Selection extends CalendarSelection = "day"> {
    selection?: Selection;
    month?: string;
    onMonthChange?: (month: string) => void;
    scrollable?: boolean;
    weeks?: "month";
    value?: CalendarValue<Selection> | null;
    onChange?: (value: CalendarValue<Selection> | null) => void;
    onOpenDay?: (value: CalendarValue<Selection>) => void;
    extras?: (date: string) => DayExtras | undefined;
    presets?: DatePreset<CalendarValue<Selection>>[];
    onPreset?: (preset: DatePreset<CalendarValue<Selection>>) => void;
    weekStart?: number;
    locale?: string;
    size?: "large";
    label?: HTMLElement | string;
    minDays?: number;
    maxDays?: number;
    spanDisabled?: boolean;
    min?: string;
    max?: string;
    disabledDays?: DisabledDays | DisabledDays[];
}

type CalendarSelection = "day" | "range";

type CalendarValue<Selection extends CalendarSelection> = Selection extends "range" ? DateRange : string;

interface DateRange {
    from: string;
    to: string;
}

interface DatePreset<Value extends string | OpenDateRange = string> {
    label: string;
    name?: string;
    value: Value | null | (() => Value | null);
    selected?: boolean;
}

interface DayExtras {
    text?: string;
    dot?: boolean | Tone;
    tooltip?: string;
    className?: string;
}

type DisabledDays = string | { from: string; to: string; } | { weekdays: number[]; } | "past" | "future" | ((date: string) => boolean);
```

Elsewhere: `Tone` in [Notification](../../../core/docs/components/notification.md), `OpenDateRange` in [Date range input](date-range-input.md).

## Examples

### One day

```html
<div></div>
<span class="result"></span>
```

```js
const [place, result] = root.children;
place.append(
    new Calendar({
        value: today(),
        presets: [{ label: "Today", value: today }],
        onChange: (value) => (result.textContent = value),
    }).mount(),
);
```

### A range

Drag over the days, or click and Shift+click

```html
<div></div>
<span class="result"></span>
```

```js
const [place, result] = root.children;
place.append(
    new Calendar({
        selection: "range",
        value: { from: addDays(today(), -6), to: today() },
        presets: [
            { label: "Last 7 days", value: () => ({ from: addDays(today(), -6), to: today() }) },
            { label: "None", value: null },
        ],
        onChange: (range) => (result.textContent = formatRange(range)),
    }).mount(),
);
```

### Weeks that scroll

With the mouse wheel. A range can be dragged over the edge

```html
<div></div>
<span class="result"></span>
```

```js
const [place, result] = root.children;
place.append(
    new Calendar({
        scrollable: true,
        selection: "range",
        presets: [{ label: "Today", value: () => ({ from: today(), to: today() }) }],
        onChange: (range) => (result.textContent = formatRange(range)),
    }).mount(),
);
```

### Days with something in them

The dots stand for notes

```js
const notes = { 3: "success", 8: true, 9: true, 14: "warning", 21: true, 22: "danger" };
root.append(
    new Calendar({
        label: "Notes",
        extras: (date) => {
            const dot = notes[Number(date.slice(8))];
            return dot && { dot, tooltip: "Has a note" };
        },
    }).mount(),
);
```

### Large, with counts

```js
root.append(
    new Calendar({
        size: "large",
        label: "Measurements",
        extras: (date) => {
            const count = (Number(date.slice(8)) * 7) % 23;
            return count > 6 ? { text: String(count), tooltip: count + " measurements" } : undefined;
        },
    }).mount(),
);
```

### Only some days

Working days from today on, for two months

```js
root.append(
    new Calendar({
        min: today(),
        max: addMonths(today(), 2),
        disabledDays: { weekdays: [0, 6] },
        weeks: "month",
        presets: [
            { label: "Today", value: today },
            { label: "In a week", value: () => addDays(today(), 7) },
            { label: "None", value: null },
        ],
    }).mount(),
);
```

### Another language

```js
root.append(new Calendar({ locale: "uk", weekStart: 1, value: "2026-03-11" }).mount());
```

---
title: "Dual calendar"
summary: "Two months for one range, which can go from one to the other: a period of a report, a stay, a sprint."
---

# Dual calendar

`import { DualCalendar } from "@persephone-ui/dates";`

## Rules

- In a form or a toolbar take a date range input: it opens a dual calendar when it is needed.
- For a range within a few weeks a calendar with selection: "range" is enough, and half as wide.
- For periods in the past set spareMonth: "previous", so that no empty future month is shown.
- Set openEnded: true for a filter: “from March 5 on” and “until March 5” are often what people want.
- On a page that may get narrow set orientation: "auto", and in a narrow place "vertical".
- It has no ground of its own. Put it on a panel, or into a popover.

## Options and members

- `value`: { from: “2026-03-11”, to: “2026-04-02” }, with both days, or null. calendar.value is always the current one.
- `openEnded: true`: A range may have only one end; the other one is null: { from: “2026-03-05”, to: null }. A switch above the months, From, To or Range, says what a click chooses. Dragging, or Shift and a click, always chooses both.
- `onChange(value)`: The user has selected another range. While the user drags, not yet.
- `onOpenDay(value)`: A double click on a day, or Enter.
- `months, onMonthsChange(months)`: The two months that are shown, [“2026-03”, “2026-04”], and the user has gone to others. Without it, those of the value. calendar.months are the current ones.
- `spareMonth: "previous"`: Beside a range that lies in one month stands the month before it. Without it, the next one.
- `orientation`: “vertical”: one month below the other. “auto”: only while the window is too narrow for both, as the date range input and the filter of the grid do it. Without it they are side by side, and the days of a week go down.
- `minDays, maxDays, spanDisabled: true`: How many days a range must and may have; it may go over days that can't be chosen.
- `min, max, disabledDays, extras, refresh(), presets, size, weekStart, locale, label`: As for a calendar. The value of a preset is a range.
- `Mouse`: Drag over the days, also from one month to the other. Or click on a day, and with Shift or Ctrl on another one.
- `Months`: Each month has its own arrows and lists. When months between them are left out, a dashed line shows it; the range includes their days.
- `Keys`: Arrows, Page Up and Page Down go to another day. Space or Enter selects it, with Shift the range up to there. Escape ends dragging.

## Types

```ts
class DualCalendar<OpenEnded extends boolean = false> {
    constructor(props?: DualCalendarProps<OpenEnded>);
    readonly months: TwoMonths;
    readonly value: RangeValue<OpenEnded> | null;
    focus(): void; // Puts the keyboard on a day: where it was last, else the selected one, else today.
    refresh(): void;
}

interface DualCalendarProps<OpenEnded extends boolean = false> {
    openEnded?: OpenEnded;
    months?: TwoMonths;
    onMonthsChange?: (months: TwoMonths) => void;
    spareMonth?: "previous";
    orientation?: "vertical" | "auto";
    value?: RangeValue<OpenEnded> | null;
    onChange?: (value: RangeValue<OpenEnded> | null) => void;
    onOpenDay?: (value: RangeValue<OpenEnded>) => void;
    extras?: (date: string) => DayExtras | undefined;
    presets?: DatePreset<RangeValue<OpenEnded>>[];
    onPreset?: (preset: DatePreset<RangeValue<OpenEnded>>) => void; // The user has pressed a preset, also when its days are selected already. After `onChange`.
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

type TwoMonths = [ first: string, second: string ];

type RangeValue<OpenEnded extends boolean> = OpenEnded extends true ? OpenDateRange : DateRange;

interface DateRange {
    from: string;
    to: string;
}

interface OpenDateRange {
    from: string | null;
    to: string | null;
}

interface DatePreset<Value extends string | OpenDateRange = string> {
    label: string;
    name?: string; // Written as `data-name`, for tests and agents.
    value: Value | null | (() => Value | null);
    selected?: boolean;
}

interface DayExtras {
    text?: string; // A short text in the corner, such as a count.
    dot?: boolean | Tone; // A dot below the number: `true`, or a tone.
    tooltip?: string; // Says what the text or the dot means, also to a screen reader.
    className?: string; // For styles of the page.
}

type DisabledDays = string | { from: string; to: string; } | { weekdays: number[]; } | "past" | "future" | ((date: string) => boolean);
```

Elsewhere: `Tone` in [Notification](../../../core/docs/components/notification.md).

## Examples

### A period

```html
<div></div>
<span class="result"></span>
```

```js
const [place, result] = root.children;
const last = (days) => () => ({ from: addDays(today(), 1 - days), to: today() });
place.append(
    new DualCalendar({
        spareMonth: "previous",
        value: last(14)(),
        presets: [
            { label: "Last 7 days", value: last(7) },
            { label: "Last 30 days", value: last(30) },
            { label: "Last 90 days", value: last(90) },
        ],
        onChange: (range) => (result.textContent = formatRange(range)),
    }).mount(),
);
```

### From, to or both

```html
<div></div>
<span class="result"></span>
```

```js
const [place, result] = root.children;
place.append(
    new DualCalendar({
        openEnded: true,
        value: { from: today(), to: null },
        presets: [
            { label: "Until today", value: () => ({ from: null, to: today() }) },
            { label: "Any time", value: null },
        ],
        onChange: (range) => (result.textContent = range ? formatRange(range) : "Any time"),
    }).mount(),
);
```

### Months that are left out

```js
root.append(new DualCalendar({ value: { from: "2026-02-16", to: "2026-06-12" } }).mount());
```

### A stay

At least 2 and at most 14 days, from today on, not over days that are taken

```js
root.append(
    new DualCalendar({
        size: "large",
        min: today(),
        minDays: 2,
        maxDays: 14,
        disabledDays: { from: addDays(today(), 9), to: addDays(today(), 12) },
    }).mount(),
);
```

### One below the other

```js
root.append(new DualCalendar({ orientation: "vertical", value: { from: "2026-03-23", to: "2026-04-08" } }).mount());
```

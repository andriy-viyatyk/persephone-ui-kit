import type { Story } from "@persephone-ui/core/stories";

export const dualCalendar: Story = {
    id: "dual-calendar",
    name: "Dual calendar",
    summary: "Two months for one range, which can go from one to the other: a period of a report, a stay, a sprint.",
    rules: [
        "In a form or a toolbar take a date range input: it opens a dual calendar when it is needed.",
        "For a range within a few weeks a calendar with selection: \"range\" is enough, and half as wide.",
        "For periods in the past set spareMonth: \"previous\", so that no empty future month is shown.",
        "Set openEnded: true for a filter: “from March 5 on” and “until March 5” are often what people want.",
        "On a page that may get narrow set orientation: \"auto\", and in a narrow place \"vertical\".",
        "It has no ground of its own. Put it on a panel, or into a popover.",
    ],
    exports: ["DualCalendar", "DualCalendarProps", "TwoMonths", "RangeValue", "DateRange", "OpenDateRange", "DatePreset", "DayExtras", "DisabledDays"],
    apiTitle: "Options and members",
    api: [
        { name: "value", description: "{ from: “2026-03-11”, to: “2026-04-02” }, with both days, or null. calendar.value is always the current one." },
        { name: "openEnded: true", description: "A range may have only one end; the other one is null: { from: “2026-03-05”, to: null }. A switch above the months, From, To or Range, says what a click chooses. Dragging, or Shift and a click, always chooses both." },
        { name: "onChange(value)", description: "The user has selected another range. While the user drags, not yet." },
        { name: "onOpenDay(value)", description: "A double click on a day, or Enter." },
        { name: "months, onMonthsChange(months)", description: "The two months that are shown, [“2026-03”, “2026-04”], and the user has gone to others. Without it, those of the value. calendar.months are the current ones." },
        { name: 'spareMonth: "previous"', description: "Beside a range that lies in one month stands the month before it. Without it, the next one." },
        { name: "orientation", description: "“vertical”: one month below the other. “auto”: only while the window is too narrow for both, as the date range input and the filter of the grid do it. Without it they are side by side, and the days of a week go down." },
        { name: "minDays, maxDays, spanDisabled: true", description: "How many days a range must and may have; it may go over days that can't be chosen." },
        { name: "min, max, disabledDays, extras, refresh(), presets, size, weekStart, locale, label", description: "As for a calendar. The value of a preset is a range." },
        { name: "Mouse", description: "Drag over the days, also from one month to the other. Or click on a day, and with Shift or Ctrl on another one." },
        { name: "Months", description: "Each month has its own arrows and lists. When months between them are left out, a dashed line shows it; the range includes their days." },
        { name: "Keys", description: "Arrows, Page Up and Page Down go to another day. Space or Enter selects it, with Shift the range up to there. Escape ends dragging." },
    ],
    examples: [
        {
            title: "A period",
            layout: "page",
            html: `
<div></div>
<span class="result"></span>`,
            script: `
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
);`,
        },
        {
            title: "From, to or both",
            layout: "page",
            html: `
<div></div>
<span class="result"></span>`,
            script: `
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
);`,
        },
        {
            title: "Months that are left out",
            layout: "page",
            html: "",
            script: `
root.append(new DualCalendar({ value: { from: "2026-02-16", to: "2026-06-12" } }).mount());`,
        },
        {
            title: "A stay",
            note: "At least 2 and at most 14 days, from today on, not over days that are taken",
            layout: "page",
            html: "",
            script: `
root.append(
    new DualCalendar({
        size: "large",
        min: today(),
        minDays: 2,
        maxDays: 14,
        disabledDays: { from: addDays(today(), 9), to: addDays(today(), 12) },
    }).mount(),
);`,
        },
        {
            title: "One below the other",
            html: "",
            script: `
root.append(new DualCalendar({ orientation: "vertical", value: { from: "2026-03-23", to: "2026-04-08" } }).mount());`,
        },
    ],
};

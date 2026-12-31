import type { Story } from "@persephone-ui/core/stories";

export const calendar: Story = {
    id: "calendar",
    name: "Calendar",
    summary: "One month that is always in view, of which the user selects a day or a range: a journal, a log, a plan.",
    rules: [
        "For a date in a form take a date input, for a range a date range input: they open a calendar when it is needed.",
        "Take scrollable: true when the user looks through many weeks, and doesn't think in months.",
        "For ranges that go from one month to another a dual calendar is easier.",
        "A calendar has no ground of its own. Put it on a panel, or into a popover.",
        "Dates are texts such as “2026-03-11”, without a time zone, and can be compared with < and >. A wrong one throws an error.",
        "Show with extras which days have something: with a dot, or with a count and size: \"large\". The tooltip says what it means.",
        "Set dateDefaults.weekStart, .locale and .format once for the whole page, not for each calendar.",
    ],
    exports: ["Calendar", "CalendarProps", "CalendarSelection", "CalendarValue", "DateRange", "DatePreset", "DayExtras", "DisabledDays"],
    apiTitle: "Options and members",
    api: [
        { name: "value", description: "The selected day, “2026-03-11”, or null. calendar.value is always the current one. Another value shows its month." },
        { name: 'selection: "range"', description: "The value is { from, to }, with both days, or null. The user drags over the days, or clicks on one and with Shift on another one." },
        { name: "scrollable: true", description: "The weeks go on without an end, and the mouse wheel moves them, one week with each step. Day 1 has the name of its month." },
        { name: "onChange(value)", description: "The user has selected something else. While the user drags, not yet." },
        { name: "onOpenDay(value)", description: "A double click on a day, or Enter." },
        { name: "month, onMonthChange(month)", description: "The month that is shown, “2026-03”, and the user has gone to another one. calendar.month is the current one. Give it once, or keep what onMonthChange says." },
        { name: "min, max", description: "The first and the last day that can be chosen. The user can't go to a month outside." },
        { name: "disabledDays", description: "Days that can't be chosen: “past”, “future”, { weekdays: [0, 6] }, { from, to }, a date, a function (date) => boolean, or an array of these." },
        { name: "minDays, maxDays, spanDisabled: true", description: "For a range: how many days it must and may have; it may go over days that can't be chosen." },
        { name: "extras(date)", description: "What a day shows besides its number: { text, dot, tooltip, className }. The text stands in the corner; dot is true or “success”, “warning”, “danger”, “info”." },
        { name: "refresh()", description: "Asks extras again, when its data have changed." },
        { name: "presets", description: "Buttons below the days, in one line: { label, value, name }. name is written as data-name. Those that have no room are in the menu of the last button, so put the most important ones first. The value is a date, null, or a function that returns one of these. With selected: true or false it is a button that is switched on or off." },
        { name: "onPreset(preset)", description: "The user has pressed a preset, also when its days are selected already." },
        { name: 'weeks: "month"', description: "Only the weeks of the month, so the height changes. Without it there are always six." },
        { name: 'size: "large"', description: "Larger days, for a text in the corner or for touch." },
        { name: "weekStart, locale", description: "0 is Sunday and 1 Monday; the language of the names." },
        { name: "label", description: "The element with the label, or the name, when none is shown." },
        { name: "Keys", description: "Arrows, Home and End for the week, Page Up and Page Down for the month, with Shift for the year. Space or Enter selects, with Shift the range up to there. Escape ends dragging." },
        { name: "today(), addDays(date, 7), addMonths(date, 1), weekdayOf(date)", description: "Functions for such dates." },
        { name: "formatDate(date), parseDate(text), toDateString(new Date())", description: "To a text for people, back again (null when it is no date), and from a Date. formatRange and parseRange do it for a range." },
    ],
    examples: [
        {
            title: "One day",
            html: `
<div></div>
<span class="result"></span>`,
            script: `
const [place, result] = root.children;
place.append(
    new Calendar({
        value: today(),
        presets: [{ label: "Today", value: today }],
        onChange: (value) => (result.textContent = value),
    }).mount(),
);`,
        },
        {
            title: "A range",
            note: "Drag over the days, or click and Shift+click",
            html: `
<div></div>
<span class="result"></span>`,
            script: `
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
);`,
        },
        {
            title: "Weeks that scroll",
            note: "With the mouse wheel. A range can be dragged over the edge",
            html: `
<div></div>
<span class="result"></span>`,
            script: `
const [place, result] = root.children;
place.append(
    new Calendar({
        scrollable: true,
        selection: "range",
        presets: [{ label: "Today", value: () => ({ from: today(), to: today() }) }],
        onChange: (range) => (result.textContent = formatRange(range)),
    }).mount(),
);`,
        },
        {
            title: "Days with something in them",
            note: "The dots stand for notes",
            html: "",
            script: `
const notes = { 3: "success", 8: true, 9: true, 14: "warning", 21: true, 22: "danger" };
root.append(
    new Calendar({
        label: "Notes",
        extras: (date) => {
            const dot = notes[Number(date.slice(8))];
            return dot && { dot, tooltip: "Has a note" };
        },
    }).mount(),
);`,
        },
        {
            title: "Large, with counts",
            html: "",
            script: `
root.append(
    new Calendar({
        size: "large",
        label: "Measurements",
        extras: (date) => {
            const count = (Number(date.slice(8)) * 7) % 23;
            return count > 6 ? { text: String(count), tooltip: count + " measurements" } : undefined;
        },
    }).mount(),
);`,
        },
        {
            title: "Only some days",
            note: "Working days from today on, for two months",
            html: "",
            script: `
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
);`,
        },
        {
            title: "Another language",
            html: "",
            script: `
root.append(new Calendar({ locale: "uk", weekStart: 1, value: "2026-03-11" }).mount());`,
        },
    ],
};

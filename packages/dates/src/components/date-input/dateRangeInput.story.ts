import type { Story } from "@persephone-ui/core/stories";

export const dateRangeInput: Story = {
    id: "date-range-input",
    name: "Date range input",
    summary: "A field for a range of dates: the user types both, or chooses them from two months below the field.",
    rules: [
        "For a range that is always in view take a dual calendar.",
        "Offer the usual periods as presets: most people need nothing else.",
        "In a filter set openEnded: true, so that people can also ask for everything from a day on, or until a day.",
        "For periods in the past set spareMonth: \"previous\".",
        "Both days belong to the range. For a query with a time, take the days until the end of the last one.",
        "The field is as wide as its container, and in a toolbar as wide as two dates. 226px are enough.",
        "With a label above it, put both into a <div class=\"pk-field\">, not into a <label>, and give the label element to it.",
    ],
    exports: ["DateRangeInput", "DateRangeInputProps", "RangeValue", "DateRange", "OpenDateRange", "RangeProblem", "DatePreset", "DisabledDays"],
    apiTitle: "Options and members",
    api: [
        { name: "value", description: "{ from: “2026-03-11”, to: “2026-03-20” }, or null. While something is typed, input.value is still the one before." },
        { name: "openEnded: true", description: "One of the two dates may stay empty, and is null in the value: { from: “2026-03-05”, to: null }. The field says “From 2026-03-05” then, and the calendar has a switch From, To, Range." },
        { name: "onChange(value)", description: "The user has chosen another range, has typed one and pressed Enter or left the field, or has cleared the field." },
        { name: "problem, onProblem(problem)", description: "Why the typed text is refused: “text” (not two complete dates), “year” (far away: only 1900 to 2100, unless min or max is there), “order” (the end is before the beginning), “length”, “min”, “max”, “disabled”. undefined when it is right again." },
        { name: "min, max, disabledDays, minDays, maxDays, spanDisabled", description: "What can be chosen, as for a dual calendar." },
        { name: 'presets, extras, weekStart, locale, spareMonth: "previous"', description: "For the calendar. A preset is taken at once, and the calendar stays open, so that the user sees the range and can change it." },
        { name: 'calendarSize: "large"', description: "Larger days." },
        { name: "format, label, placeholder, clearable: false, dropdown: false, onInput(value), size, disabled, readOnly, invalid", description: "As for a date input." },
        { name: "focus(), open(), close()", description: "Puts the cursor into it; opens and closes the calendar." },
        { name: "Calendar", description: "Drag over the days, or click on one and with Shift on another one. Each time the range stands in the field at once, and the calendar stays open. A double click, Enter or a click elsewhere closes it." },
        { name: "Typing", description: "As in a date input; after the first date it goes on with the second one. A pasted text may have two dates, or one for a range of one day." },
        { name: "Keys", description: "Alt and arrow down, or F4, opens the calendar. Escape closes it." },
    ],
    examples: [
        {
            title: "In a form",
            html: `
<div class="pk-field"><span class="pk-field-label">Period</span></div>
<span class="result"></span>`,
            script: `
const [field, result] = root.children;
const last = (days) => () => ({ from: addDays(today(), 1 - days), to: today() });
field.append(
    new DateRangeInput({
        label: field.firstElementChild,
        spareMonth: "previous",
        presets: [
            { label: "Today", value: last(1) },
            { label: "Last 7 days", value: last(7) },
            { label: "Last 30 days", value: last(30) },
        ],
        onChange: (range) => (result.textContent = range ? range.from + " to " + range.to : "Any time"),
    }).mount(),
);`,
        },
        {
            title: "From, to or both",
            html: `
<div class="pk-field"><span class="pk-field-label">Changed</span></div>
<span class="result"></span>`,
            script: `
const [field, result] = root.children;
field.append(
    new DateRangeInput({
        openEnded: true,
        label: field.firstElementChild,
        placeholder: "Any time",
        value: { from: addDays(today(), -6), to: null },
        onChange: (range) => (result.textContent = JSON.stringify(range)),
    }).mount(),
);`,
        },
        {
            title: "In a toolbar",
            html: `
<div class="pk-toolbar"></div>`,
            script: `
root.firstElementChild.append(
    new DateRangeInput({ size: "small", label: "Period", value: { from: "2026-03-23", to: "2026-04-08" } }).mount(),
);`,
        },
        {
            title: "With limits",
            note: "Two to fourteen days, from today on",
            html: `
<div class="pk-field"><span class="pk-field-label">Stay</span><span class="pk-field-hint"></span></div>`,
            script: `
const [label, hint] = root.firstElementChild.children;
const why = { text: "Two dates, please", order: "The end is before the beginning", year: "Is the year right?", min: "This day is over", length: "Two to fourteen days" };
hint.before(
    new DateRangeInput({
        label,
        min: today(),
        minDays: 2,
        maxDays: 14,
        onProblem: (problem) => {
            hint.textContent = why[problem] ?? "";
            hint.className = problem ? "pk-field-error" : "pk-field-hint";
        },
    }).mount(),
);`,
        },
        {
            title: "States",
            html: "",
            script: `
for (const options of [{ disabled: true }, { readOnly: true }, { invalid: true }]) {
    root.append(new DateRangeInput({ label: "Period", value: { from: "2026-03-23", to: "2026-04-08" }, ...options }).mount());
}`,
        },
    ],
};

import type { Story } from "@persephone-ui/core/stories";

export const dateInput: Story = {
    id: "date-input",
    name: "Date input",
    summary: "A field for a date: the user types it, or chooses it from a calendar below the field.",
    rules: [
        "For a date that is always in view, such as in a journal, take a calendar. For two dates that belong together take a date range input.",
        "The value is a text such as “2026-03-11”, whatever the format of the field is, or null.",
        "Set dateDefaults.format once for the whole page: “dd.MM.yyyy”, “MM/dd/yyyy”. Without it dates look like the value.",
        "Say with min, max and disabledDays what is possible. The field refuses the rest, and its tooltip says why.",
        "The field is as wide as its container, and in a toolbar as wide as a date. 138px are enough.",
        "With a label above it, put both into a <div class=\"pk-field\">, not into a <label>, and give the label element to it.",
    ],
    exports: ["DateInput", "DateInputProps", "DateProblem", "DatePreset", "DayExtras", "DisabledDays"],
    apiTitle: "Options and members",
    api: [
        { name: "value", description: "“2026-03-11”, or null. dateInput.value is the current one; while something is typed, still the one before." },
        { name: "onChange(value)", description: "The user has chosen another date, has typed one and pressed Enter or left the field, or has cleared the field." },
        { name: "problem, onProblem(problem)", description: "Why the typed text is refused: “text” (no complete date), “year” (far away: only 1900 to 2100, unless min or max is there), “min”, “max”, “disabled”. undefined when it is right again." },
        { name: "min, max, disabledDays", description: "What can be chosen, as for a calendar." },
        { name: "presets, extras, weekStart, locale", description: "For the calendar. A preset is taken at once, as a click on a day is." },
        { name: "scrollable: true", description: "The weeks of the calendar go on without an end, and the mouse wheel moves them." },
        { name: 'calendarSize: "large"', description: "Larger days." },
        { name: "format", description: "yyyy, MM and dd, in any order, with something between them." },
        { name: "label", description: "The element with the label, or the name, when none is shown." },
        { name: "placeholder", description: "Stands in the empty field. Without it, the format." },
        { name: "dropdown: false, onInput(value)", description: "For a page that has a calendar beside the field: no button, nothing opens, and with every key what stands in the field now: a date, null, or undefined while it is no date yet." },
        { name: "clearable: false", description: "No x, for a field that must have a date." },
        { name: 'size: "small"', description: "24 px high." },
        { name: "disabled, readOnly, invalid", description: "As for an input." },
        { name: "focus(), open(), close()", description: "Puts the cursor into it; opens and closes the calendar." },
        { name: "Typing", description: "One part of the date is selected, and digits fill it and go on to the next one. Arrow up and down change it by one, arrow left and right go to another part. A two-digit year is one of this century. A date in another form can be pasted." },
        { name: "Keys", description: "Alt and arrow down, or F4, opens the calendar. Escape closes it and brings the old date back." },
    ],
    examples: [
        {
            title: "In a form",
            html: `
<div class="pk-field"><span class="pk-field-label">Due</span></div>
<span class="result"></span>`,
            script: `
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
);`,
        },
        {
            title: "In a toolbar, with weeks that scroll",
            html: `
<div class="pk-toolbar"></div>`,
            script: `
root.firstElementChild.append(new DateInput({ size: "small", label: "Day", value: today(), scrollable: true }).mount());`,
        },
        {
            title: "Only some days",
            note: "Working days from today on",
            html: `
<div class="pk-field"><span class="pk-field-label">Visit</span><span class="pk-field-hint"></span></div>`,
            script: `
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
);`,
        },
        {
            title: "Other formats",
            layout: "row",
            html: "",
            script: `
for (const format of ["dd.MM.yyyy", "MM/dd/yyyy"]) {
    const input = new DateInput({ format, label: format, value: "2026-03-11" });
    input.root.style.width = "140px";
    root.append(input.mount());
}`,
        },
        {
            title: "States",
            html: "",
            script: `
for (const options of [{ disabled: true }, { readOnly: true }, { invalid: true }]) {
    root.append(new DateInput({ label: "Date", value: "2026-03-11", ...options }).mount());
}`,
        },
    ],
};

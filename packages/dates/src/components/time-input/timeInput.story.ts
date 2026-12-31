import type { Story } from "@persephone-ui/core/stories";

export const timeInput: Story = {
    id: "time-input",
    name: "Time input",
    summary: "A field for a time of day: the user types it, or chooses hour and minute below the field.",
    rules: [
        "For a time of day, not for how long something takes.",
        "The value is a text with 24 hours such as “14:30”, however the field shows it, or null.",
        "For AM and PM set dateDefaults.hours24 = false once for the whole page.",
        "For a day with a time put a date input and a time input side by side.",
        "min and max lie in one day. For a shift over midnight check the two times yourself.",
        "The field is as wide as its container, and in a toolbar as wide as a time. 100px are enough, and 124px with AM and PM.",
        "With a label above it, put both into a <div class=\"pk-field\">, not into a <label>, and give the label element to it.",
    ],
    exports: ["TimeInput", "TimeInputProps", "TimeProblem"],
    apiTitle: "Options and members",
    api: [
        { name: "value", description: "“14:30”, or null. timeInput.value is the current one; while something is typed or chosen, still the one before." },
        { name: "onChange(value)", description: "The user has chosen another time, has typed one and pressed Enter or left the field, or has cleared the field. Once, when the dropdown closes, not for each click in it." },
        { name: "problem, onProblem(problem)", description: "Why the typed text is refused: “text” (no complete time), “min”, “max”. undefined when it is right again." },
        { name: "min, max", description: "The earliest and the latest time." },
        { name: "step", description: "Minutes from one to the next in the dropdown, a divisor of 60. Without it 5. Every minute can be typed." },
        { name: "hours24: false", description: "02:30 PM in place of 14:30, and a switch for AM and PM in the dropdown." },
        { name: "label", description: "The element with the label, or the name, when none is shown." },
        { name: "placeholder", description: "Stands in the empty field. Without it, the form." },
        { name: "clearable: false", description: "No x, for a field that must have a time." },
        { name: 'size: "small"', description: "24 px high." },
        { name: "disabled, readOnly, invalid", description: "As for an input." },
        { name: "focus(), open(), close()", description: "Puts the cursor into it; opens and closes the dropdown." },
        { name: "Typing", description: "Digits fill the hour and go on to the minute: 930 is 9:30, and 130 is 1:30. An hour alone is the full hour. Arrow up and down change the selected part. “2.30 p.m.” and similar texts can be pasted." },
        { name: "Typing with AM and PM", description: "A and P set the half of the day. Without them 7 to 11 is the morning and 12 to 6 the afternoon, and 14 becomes 02 PM." },
        { name: "Keys", description: "Alt and arrow down, or F4, opens the dropdown. There the arrow keys go from cell to cell, and Enter chooses. Escape closes it and brings the old time back." },
        { name: "formatTime(time), parseTime(text), toTimeString(date)", description: "To the text that the field shows, from a text that somebody has written, and from a Date." },
    ],
    examples: [
        {
            title: "In a form",
            html: `
<div class="pk-field"><span class="pk-field-label">Start</span></div>
<span class="result"></span>`,
            script: `
const [field, result] = root.children;
field.append(
    new TimeInput({
        label: field.firstElementChild,
        value: "14:30",
        onChange: (value) => (result.textContent = "Start: " + value),
    }).mount(),
);`,
        },
        {
            title: "With AM and PM",
            html: `
<div class="pk-field"><span class="pk-field-label">Start</span></div>
<span class="result"></span>`,
            script: `
const [field, result] = root.children;
field.append(
    new TimeInput({
        label: field.firstElementChild,
        hours24: false,
        onChange: (value) => (result.textContent = "Start: " + value),
    }).mount(),
);`,
        },
        {
            title: "With a date in a toolbar",
            html: `
<div class="pk-toolbar"></div>`,
            script: `
const now = toTimeString(new Date());
root.firstElementChild.append(
    new DateInput({ size: "small", label: "Day", value: today() }).mount(),
    new TimeInput({ size: "small", label: "Time", value: now }).mount(),
);`,
        },
        {
            title: "Only some times",
            note: "Quarters of an hour, from 09:30 to 17:00",
            html: `
<div class="pk-field"><span class="pk-field-label">Visit</span><span class="pk-field-hint"></span></div>`,
            script: `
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
);`,
        },
        {
            title: "States",
            html: "",
            script: `
for (const options of [{ disabled: true }, { readOnly: true }, { invalid: true }]) {
    root.append(new TimeInput({ label: "Time", value: "08:15", ...options }).mount());
}`,
        },
    ],
};

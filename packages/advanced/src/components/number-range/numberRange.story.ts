import type { Story } from "@persephone-ui/core/stories";

export const numberRange: Story = {
    id: "number-range",
    name: "Number range",
    summary: "From a number, up to a number, or both, for a filter. It can be typed, or entered with the mouse alone on a small calculator.",
    rules: [
        "For a filter or a search. In a form where two numbers always belong together take two inputs.",
        "Give it extent when you know the least and the greatest number: they stand in the empty fields, and tell the user what to expect.",
        "Both numbers belong to the range.",
        "While problem is set, value is still the range before. Don't let the user apply it then.",
        "It has no ground of its own. Put it on a panel, or into a popover. 220 px are enough for its width.",
    ],
    exports: ["NumberRange", "NumberRangeProps", "OpenNumberRange", "NumberRangeProblem"],
    apiTitle: "Options and members",
    api: [
        { name: "value", description: "{ from: 100, to: 250 }, or null. One of the two may be null: { from: 100, to: null } is from 100 on." },
        { name: "onChange(value)", description: "The user has entered another range. It comes while they type, as soon as there is a number." },
        { name: "problem, onProblem(problem)", description: "Why it can't be taken: “text” (no number, or a sum that isn't finished), “order” (the first number is greater than the second one). undefined when it is right again." },
        { name: "onEnter()", description: "Enter, when there is nothing left to work out: apply the filter." },
        { name: "extent", description: "{ from: 0, to: 980 }: the least and the greatest number that there are. No limit, any number can be entered." },
        { name: "label", description: "The element with the label, or the name, when none is shown." },
        { name: "focus()", description: "Goes into the field that was used last." },
        { name: "Calculator", description: "Its keys write into the field that was used last. After a result, or a click into a field, a digit begins a new number, and + − × ÷ go on with the one that is there." },
        { name: "Typing", description: "The same can be typed: 1200*1.2. =, Enter and leaving the field work it out; × and ÷ come before + and −. Numbers may be pasted with thousands, “1,200.50” or “1.200,50”." },
        { name: "calculate(text)", description: "The arithmetic alone: the result, or undefined, when the text is no sum of numbers." },
    ],
    examples: [
        {
            title: "In a filter",
            note: "Click on 1 2 0 × 4 =, then into the second field",
            html: `
<section class="pk-panel" style="width: 260px"><div class="pk-panel-body"></div></section>
<span class="result"></span>`,
            script: `
const result = root.querySelector(".result");
const range = new NumberRange({
    label: "Price",
    extent: { from: 0, to: 980 },
    onChange: (value) => (result.textContent = JSON.stringify(value)),
    onProblem: (problem) => (result.textContent = problem ?? ""),
});
root.querySelector(".pk-panel-body").append(range.mount());`,
        },
        {
            title: "With one end",
            html: `
<section class="pk-panel" style="width: 260px"><div class="pk-panel-body"></div></section>`,
            script: `
root.querySelector(".pk-panel-body").append(new NumberRange({ label: "Size", value: { from: 100, to: null } }).mount());`,
        },
    ],
};

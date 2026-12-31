import type { Story } from "../../story.js";

export const multiSelect: Story = {
    id: "multi-select",
    name: "Multi-select",
    summary: "A field with a list below it, in which every item has a checkbox. For filters and forms.",
    rules: [
        "Where there is room, take a list with checkboxes: one sees everything without a click.",
        "Every change works at once, while the list is open.",
        "Say with the placeholder what it means when nothing is selected, for example “All cities” in a filter.",
        "With a label above it, put both into a <div class=\"pk-field\">, not into a <label>, and give the label element to it.",
        "Set selectAll when selecting everything makes sense.",
    ],
    exports: ["MultiSelect", "MultiSelectProps", "ListItem"],
    apiTitle: "Options and members, besides those of a select",
    api: [
        { name: "value", description: "The values of the selected items, an array. select.value is always the current one." },
        { name: "onChange(value, items)", description: "The user has changed something. Both are in the order of the items." },
        { name: "clearable: false", description: "Without it there is an x while the mouse is on the field, which takes all away. The Delete key does the same." },
        { name: "selectAll", description: "Has a checkbox for all items above the list." },
        { name: "format(items)", description: "Makes the text in the field. Without it there are the labels and, from two on, their number." },
        { name: "readOnly", description: "The list opens, but can't be changed." },
        { name: "Search", description: "The list has one by itself, when it has more items than maxRows." },
        { name: "Keys", description: "Enter, Space or an arrow key open the list. There, as in a list with checkboxes; Escape closes." },
    ],
    examples: [
        {
            title: "In a form",
            html: `
<div style="display: grid; gap: 12px; width: 280px">
    <div class="pk-field"><span class="pk-field-label">Cities</span></div>
    <div class="pk-field"><span class="pk-field-label">Days</span></div>
    <span class="result"></span>
</div>`,
            script: `
const [cities, days] = root.querySelectorAll(".pk-field");
const names = "Lviv|Odesa|Kharkiv|Poltava|Uzhhorod|Chernivtsi|Dnipro|Rivne|Lutsk|Ternopil|Sumy|Kherson|Zhytomyr|Cherkasy".split("|");

cities.append(
    new MultiSelect({
        label: cities.firstElementChild,
        placeholder: "All cities",
        selectAll: true,
        items: names.map((name, index) => ({ value: index, label: name })),
        value: [0, 1, 4, 5],
        onChange: (value, items) => (root.querySelector(".result").textContent = "Selected: " + (items.map((item) => item.label).join(", ") || "nothing")),
    }).mount(),
);
days.append(
    new MultiSelect({
        label: days.firstElementChild,
        placeholder: "Every day",
        items: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((name) => ({ value: name, label: name })),
    }).mount(),
);`,
        },
        {
            title: "With a text of its own",
            html: `
<section class="pk-panel" style="width: 560px">
    <div class="pk-toolbar"></div>
</section>`,
            script: `
const kinds = new MultiSelect({
    label: "Kinds of messages",
    items: ["Errors", "Warnings", "Information"].map((name) => ({ value: name, label: name })),
    value: ["Errors", "Warnings"],
    format: (items) => (items.length === 3 ? "All messages" : items.length + " of 3 kinds"),
    placeholder: "No messages",
});
root.querySelector(".pk-toolbar").append(kinds.mount());`,
        },
        {
            title: "States",
            layout: "row",
            html: "",
            script: `
const items = ["Lviv", "Odesa", "Kharkiv"].map((name) => ({ value: name, label: name }));
for (const options of [{ size: "small" }, { disabled: true }, { readOnly: true }, { invalid: true, value: [] }]) {
    const cities = new MultiSelect({ label: "Cities", placeholder: "Select cities", value: ["Lviv", "Odesa"], items, ...options });
    cities.root.style.width = "160px";
    root.append(cities.mount());
}`,
        },
    ],
};

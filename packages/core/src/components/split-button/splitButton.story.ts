import type { Story } from "../../story.js";

export const splitButton: Story = {
    id: "split-button",
    name: "Split button",
    summary: "An action that most people want, and an arrow with its variations: Pull, and behind the arrow Pull with rebase.",
    rules: [
        "The action on the left works with one click, and it is in the menu too, so that the menu is complete.",
        "The menu has variations of that action. For different actions take a button that only opens a menu.",
        "Both buttons have the same variant and size.",
        "The arrow has an aria-label and a title that say what is in the menu, and aria-haspopup=\"menu\".",
        "Give the arrow to a Menu as its button. The menu stands below both buttons, and sets aria-expanded.",
    ],
    api: [
        { name: "pk-split-button", description: "On the element around exactly two buttons: the action, then the arrow." },
        { name: "pk-button, pk-icon-button", description: "On the two buttons, with their usual variants and sizes. The arrow becomes narrow by itself." },
        { name: 'aria-expanded="true"', description: "On the arrow while the menu is open: it stays pressed." },
        { name: "disabled", description: "On either of the two. The arrow can stay usable when the action isn't." },
    ],
    examples: [
        {
            title: "Variants",
            layout: "row",
            html: `
<div class="pk-split-button">
    <button class="pk-button" data-variant="primary"><svg data-icon="run"></svg>Run</button>
    <button class="pk-button" data-variant="primary" aria-label="More ways to run" title="More ways to run" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>
<div class="pk-split-button">
    <button class="pk-button"><svg data-icon="download"></svg>Pull</button>
    <button class="pk-button" aria-label="More ways to pull" title="More ways to pull" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>
<div class="pk-split-button">
    <button class="pk-button" data-variant="quiet">Export</button>
    <button class="pk-button" data-variant="quiet" aria-label="Other formats" title="Other formats" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>`,
            script: `
const [run, pull, exportAs] = root.querySelectorAll("[aria-haspopup]");

new Menu({
    button: run,
    items: [
        { label: "Run", icon: "run", hotKey: "F5" },
        { label: "Run selection", hotKey: "Ctrl+Enter" },
        { label: "Run all", icon: "run-all" },
    ],
});
new Menu({
    button: pull,
    items: [{ label: "Pull", icon: "download" }, { label: "Pull with rebase" }, { label: "Fetch only" }],
});
new Menu({
    button: exportAs,
    items: [{ label: "CSV" }, { label: "JSON" }, { label: "Excel" }],
});`,
        },
        {
            title: "Icon only",
            layout: "row",
            html: `
<div class="pk-split-button">
    <button class="pk-icon-button" aria-label="New page" title="New page"><svg data-icon="plus"></svg></button>
    <button class="pk-icon-button" aria-label="Other kinds of page" title="Other kinds of page" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>`,
            script: `
new Menu({
    button: root.querySelector("[aria-haspopup]"),
    items: [{ label: "Text page", icon: "plus" }, { label: "Grid", icon: "columns" }, { label: "Drawing", icon: "edit" }],
});`,
        },
        {
            title: "Small, open and disabled",
            layout: "row",
            html: `
<div class="pk-split-button">
    <button class="pk-button" data-size="small"><svg data-icon="download"></svg>Small</button>
    <button class="pk-button" data-size="small" aria-label="More" title="More" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>
<div class="pk-split-button">
    <button class="pk-button">Open</button>
    <button class="pk-button" aria-label="More" title="More" aria-haspopup="menu" aria-expanded="true"><svg data-icon="chevron-down"></svg></button>
</div>
<div class="pk-split-button">
    <button class="pk-button" disabled>Disabled</button>
    <button class="pk-button" aria-label="More" title="More" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
</div>`,
            script: `
for (const arrow of root.querySelectorAll("[aria-haspopup]:not([aria-expanded])")) {
    new Menu({ button: arrow, items: [{ label: "First way" }, { label: "Second way" }] });
}`,
        },
    ],
};

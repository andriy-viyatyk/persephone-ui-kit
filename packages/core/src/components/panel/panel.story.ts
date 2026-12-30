import type { Story } from "../../story.js";

export const panel: Story = {
    id: "panel",
    name: "Panel",
    summary: "The rounded surface that everything lies on. A page is a dark ground with panels on it, close together.",
    rules: [
        "Every part of a page is in a panel: the toolbar, the list, the details. Nothing lies on the ground itself.",
        "Don't put a panel in a panel. Inside one, a title and some space are enough to separate things.",
        "The gap between panels comes from the page; panels have no margin.",
        "The header holds the title on the left and the actions for this panel on the right, after pk-push.",
        "The scrollbar of the content is seen only while the mouse is on it. For the main view of a page, where one should see that there is more, set data-scrollbar=\"always\".",
    ],
    api: [
        { name: "pk-page", description: "The ground: a column of panels with the right gaps. Also sets font and text colour." },
        { name: "pk-panel", description: "The panel. Give it flex: 1 when it takes the space that is left." },
        { name: "pk-panel-header", description: "Title and actions. Alone in a panel it is a toolbar." },
        { name: "pk-panel-title", description: "Title in the header. Cut with an ellipsis when it is too long." },
        { name: "pk-push", description: "Goes to the right end of the header, with everything after it." },
        { name: "pk-panel-body", description: "The content. It scrolls when it is too high." },
        { name: "data-flush", description: "On the body: no padding, for a list or a grid that reaches the edges." },
        { name: 'data-scrollbar="always"', description: "On the body: its scrollbar is always seen, and not only while the mouse is on it." },
    ],
    examples: [
        {
            title: "With header",
            layout: "page",
            html: `
<section class="pk-panel">
    <header class="pk-panel-header">
        <h2 class="pk-panel-title">Search results</h2>
        <button class="pk-icon-button pk-push" aria-label="Refresh"><svg data-icon="refresh"></svg></button>
        <button class="pk-icon-button" aria-label="Close"><svg data-icon="close"></svg></button>
    </header>
    <div class="pk-panel-body">12 files contain the text.</div>
</section>`,
        },
        {
            title: "Scrolling",
            note: "The scrollbar on the left is seen while the mouse is there, the one on the right always",
            layout: "row",
            html: `
<section class="pk-panel" style="width: 260px; height: 130px">
    <div class="pk-panel-body">Monday, sunny.<br>Tuesday, sunny.<br>Wednesday, clouds.<br>Thursday, rain.<br>Friday, rain.<br>Saturday, storm.<br>Sunday, sunny again.</div>
</section>
<section class="pk-panel" style="width: 260px; height: 130px">
    <div class="pk-panel-body" data-scrollbar="always">Monday, sunny.<br>Tuesday, sunny.<br>Wednesday, clouds.<br>Thursday, rain.<br>Friday, rain.<br>Saturday, storm.<br>Sunday, sunny again.</div>
</section>`,
        },
        {
            title: "Without header",
            layout: "page",
            html: `
<section class="pk-panel">
    <div class="pk-panel-body">Select a file to see its history.</div>
</section>`,
        },
        {
            title: "Toolbar",
            note: "A header alone in its panel. It has no line below.",
            layout: "page",
            html: `
<section class="pk-panel">
    <header class="pk-panel-header">
        <h1 class="pk-panel-title">requests.json</h1>
        <button class="pk-button pk-push"><svg data-icon="run"></svg>Run</button>
        <button class="pk-button" data-variant="primary"><svg data-icon="save"></svg>Save</button>
    </header>
</section>`,
        },
    ],
};

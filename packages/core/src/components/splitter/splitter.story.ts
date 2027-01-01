import type { Story } from "../../story.js";

export const splitter: Story = {
    id: "splitter",
    name: "Splitter",
    summary: "Lies in the gap between two panels, and the user drags it to give one of them another size.",
    rules: [
        "Put it between the two panels, in a container with display: flex. It finds out by itself whether they are beside or below each other.",
        "It resizes the panel before it, or the one after it with resizes: “after”. Take the smaller one, such as a list or a log; the other one has flex: 1 and gets the rest.",
        "Don't resize the panel yourself. To remember the size, save what onChange brings, and give it back as size.",
        "It keeps the gap as it is. Where there is no gap, inside of a panel, it is the line between the two parts, so they need no border there.",
        "When the window gets too small, the panel gets smaller too, and has its size again later.",
        "It writes flex on the panel itself. Where the panels lie below each other in a narrow window, your CSS needs !important for it: see “A narrow window” in page.md.",
        "For two parts that matter the same, such as two editors, give the size in percent.",
        "A panel that is hidden with the attribute hidden takes its splitter with it.",
        "The panel may be replaced by another one: that gets its size.",
    ],
    exports: ["Splitter", "SplitterProps", "SplitterSize"],
    apiTitle: "Options and members",
    api: [
        { name: "size", description: "Of the panel, in pixels, or as “50%” of the container. Without it the panel begins as large as it is. splitter.size is always the current one. A size from update that comes while the user drags waits, and is dropped when they have chosen another." },
        { name: "defaultSize", description: "A double click brings the panel back to it. Without it, back to the first size. Give it when size is one that was saved." },
        { name: "resizes", description: "“before”, or “after”: which of the two it resizes." },
        { name: "min, max", description: "The least and the largest size in pixels. Without them 60, and as much as there is." },
        { name: "minOther", description: "So many pixels are always left for the other panel. Without it 60." },
        { name: "onChange(size)", description: "The user has resized the panel. Called when they let go, in percent when size was in percent. Not called after update." },
        { name: "label", description: "The name for a screen reader, for example “Width of the list”." },
        { name: "update({ … }), dispose()", description: "Changes the options that are given; ends it." },
        { name: "Keys", description: "Arrows move it, Home and End make the panel as small and as large as possible, Enter does the same as a double click. Escape while dragging goes back." },
    ],
    examples: [
        {
            title: "Between panels",
            note: "Drag the gaps; a double click brings the first size back",
            layout: "page",
            html: `
<div style="display: flex; gap: 6px; height: 300px">
    <section class="pk-panel list">
        <header class="pk-panel-header"><h3 class="pk-panel-title">Stations</h3></header>
        <div class="pk-panel-body" data-flush></div>
    </section>
    <div class="right" style="display: flex; flex-direction: column; flex: 1; gap: 6px; min-width: 0">
        <section class="pk-panel" style="flex: 1">
            <header class="pk-panel-header"><h3 class="pk-panel-title">Harbour</h3></header>
            <div class="pk-panel-body">Wind from the north-west, 14 km/h.</div>
        </section>
        <section class="pk-panel log">
            <header class="pk-panel-header"><h3 class="pk-panel-title">Log</h3></header>
            <div class="pk-panel-body">10:00 Station answers<br>10:05 Station answers</div>
        </section>
    </div>
</div>
<span class="result"></span>`,
            script: `
const result = root.querySelector(".result");
const listPanel = root.querySelector(".list");
const logPanel = root.querySelector(".log");

const width = new Splitter({
    label: "Width of the list",
    size: 200,
    min: 120,
    minOther: 200,
    onChange: (size) => (result.textContent = "Width of the list: " + size),
});
const height = new Splitter({
    label: "Height of the log",
    resizes: "after",
    size: 110,
    onChange: (size) => (result.textContent = "Height of the log: " + size),
});
listPanel.after(width.mount());
logPanel.before(height.mount());

const stations = new List({
    label: root.querySelector("h3"),
    value: "Harbour",
    items: ["Airport", "Castle hill", "Harbour", "Lighthouse", "University"].map((name) => ({ value: name, label: name })),
});
listPanel.querySelector(".pk-panel-body").append(stations.mount());`,
        },
        {
            title: "Inside of a panel, two equal parts",
            note: "Without a gap it is a line. The size is in percent",
            html: `
<section class="pk-panel" style="width: 560px; max-width: none; height: 140px">
    <div class="parts" style="display: flex; flex: 1; min-height: 0">
        <div class="pk-panel-body">Before:<br>wind 12 km/h<br>rain 0 mm</div>
        <div class="pk-panel-body">After:<br>wind 31 km/h<br>rain 4 mm</div>
    </div>
</section>`,
            script: `
const middle = new Splitter({ label: "Width of the first part", size: "50%", min: 100, minOther: 100 });
root.querySelector(".pk-panel-body").after(middle.mount());`,
        },
    ],
};

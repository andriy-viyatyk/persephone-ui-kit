import type { Story } from "@persephone-ui/core/stories";

export const minimap: Story = {
    id: "minimap",
    name: "Minimap",
    summary: "A small picture of a long page beside it, with a mark on what is in view: for a report, an article, a log.",
    rules: [
        "For a content of many screens in which one looks for places: headings, tables, charts. For two or three screens the scrollbar is enough.",
        "Put it right after the element that is scrolled, into the same container with display: flex. There it is as high as that element, and the page's styles fit its copy too.",
        "For a page that is scrolled as a whole: document.body.append(new Minimap().mount()). It stays at the right edge; leave room for it with body { padding-right: calc(var(--pk-minimap-width) + 16px) }.",
        "It follows changes of the content by itself, also what the user enters. A chart on a canvas is copied when something changes, when the mouse comes, and once more 1.2 seconds later; after drawing at another time call refresh().",
        "Its copy has the same ids and classes as the content, or the page's styles wouldn't fit it. document.querySelector finds the content first; where a script takes all elements of a class, let it begin at the scrolled element. Attributes that only scripts and tests look for: leaveOut: [“data-testid”].",
        "Not beside a list, a tree or a grid with many rows: only those in view exist, so there is nothing else to show.",
        "Frames, videos and elements of your own kind (<my-chart>) are shown as empty boxes.",
    ],
    exports: ["Minimap", "MinimapProps"],
    apiTitle: "Options and members",
    api: [
        { name: "target", description: "The element that is scrolled. Without it the page itself." },
        { name: "leaveOut", description: "Names of attributes that the copy doesn’t get, so that who looks for one finds only the content. “id” too, when no style of the page needs it; those in an SVG stay." },
        { name: "refresh()", description: "Copies everything anew. For what it can’t notice: another stylesheet, or something drawn on a canvas." },
        { name: "update({ … }), dispose()", description: "Changes the options that are given; ends it." },
        { name: "--pk-minimap-width", description: "Its width, 120px. The copy gets as much smaller as the content is wider, at most to a quarter." },
        { name: "Mouse", description: "Dragging the mark scrolls the content; a press beside it brings that place into the middle; the wheel scrolls as in the content." },
        { name: "Keys", description: "None, and a screen reader doesn’t see it: the content is there for both." },
    ],
    examples: [
        {
            title: "A report",
            note: "Drag the mark, press somewhere else, or use the wheel",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 420px">
    <header class="pk-panel-header"><h3 class="pk-panel-title">Weather of the year</h3></header>
    <div style="display: flex; flex: 1; min-height: 0">
        <div class="pk-panel-body report" style="line-height: 1.5"></div>
    </div>
</section>`,
            script: `
const report = root.querySelector(".report");
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const warmth = (month, day) => Math.round(9 - 11 * Math.cos((month + day / 30) / 1.91) + 3 * Math.sin(day * 1.7 + month));

for (const [month, name] of months.entries()) {
    const title = document.createElement("h2");
    title.textContent = name;
    const text = document.createElement("p");
    text.textContent =
        "The warmest day had " + Math.max(...Array.from({ length: 30 }, (_, day) => warmth(month, day))) + " °C. " +
        "The station at the harbour answered on all days, the one on the castle hill was repaired in the second week. ".repeat(1 + (month % 3));

    const chart = document.createElement("canvas");
    chart.width = 600;
    chart.height = 100;
    chart.style.maxWidth = "100%";
    const pen = chart.getContext("2d");
    pen.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--pk-info");
    for (let day = 0; day < 30; day++) pen.fillRect(day * 20, 90 - warmth(month, day) * 3.6, 14, 10 + warmth(month, day) * 3.6);

    report.append(title, text, chart);
}

report.after(new Minimap({ target: report }).mount());`,
        },
        {
            title: "Content that changes",
            note: "The copy follows",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 300px">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Log</h3>
        <button class="pk-button pk-push add" data-size="small">Add an entry</button>
    </header>
    <div style="display: flex; flex: 1; min-height: 0">
        <div class="pk-panel-body log" style="line-height: 1.5"></div>
    </div>
</section>`,
            script: `
const log = root.querySelector(".log");
let hour = 0;
function add() {
    hour++;
    const entry = document.createElement("details");
    entry.open = hour % 5 === 0;
    entry.innerHTML = "<summary></summary><p>Wind from the north-west.<br>No rain.<br>The next answer is expected in an hour.</p>";
    entry.firstElementChild.textContent = "Hour " + hour + ": the station answers";
    log.append(entry);
}
for (let i = 0; i < 60; i++) add();
root.querySelector(".add").onclick = () => {
    add();
    log.scrollTop = log.scrollHeight;
};

log.after(new Minimap({ target: log }).mount());`,
        },
    ],
};

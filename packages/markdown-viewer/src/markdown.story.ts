import type { Story } from "@persephone-ui/core/stories";

const fence = "```";

const DOCUMENT = `# Tide tables

The harbour office publishes the tides **every morning**. This page says how to read them, how to get them
by script, and what to do when a station ~~sleeps~~ doesn't answer. More is in the [handbook](https://example.com/handbook),
or jump to [the stations](#stations).

## By script

Call \`loadTides()\` with the name of a station. Press <kbd>Ctrl</kbd> + <kbd>R</kbd> to load them again.

${fence}ts
/** The next high water of a station. */
export async function nextHighWater(station: string, after = new Date()): Promise<Tide | undefined> {
    const answer = await fetch(\`/tides/\${station}?limit=20\`);
    if (!answer.ok) throw new Error("The station doesn't answer");
    const tides: Tide[] = await answer.json();
    return tides.find((tide) => tide.isHigh && tide.at > after);
}
${fence}

${fence}json
{ "station": "North pier", "level": 4.2, "isHigh": true, "note": null }
${fence}

### Stations

| Station | Level | State |
|---|--:|:-:|
| North pier | 4.20 m | answers |
| Lighthouse | 3.85 m | answers |
| Old bridge | 1.10 m | **silent** |

> The level is measured from the *mean low water*, not from the ground[^1].

#### Before you leave

1. Look at the wind.
2. Ask the office:
   - by radio, channel 12
   - or by telephone
3. Tell somebody when you will be back.

- [x] Radio is charged
- [ ] Lamp has oil

<details>
<summary>What the colours of the lamp mean</summary>

Green is a rising tide, red a falling one. **White** is for the harbour master.

</details>

---

##### Small print

Heights are given without the waves.

[^1]: The mean of the lowest water of each day, over nineteen years.
`;

const ANSWER = `The tide at the **lighthouse** is unusual today, so I looked at the last fourteen hours.

${fence}tide
0.4 1.1 2.3 3.4 4.2 4.0 3.1 2.0 1.0 0.5 0.9 1.9 3.2 4.1
${fence}

Three things stand out:

1. The high water came **twenty minutes early**.
2. The script reads the level only once an hour:
   ${fence}ts
   for (const station of stations) {
       const { level } = await readTide(station);
       if (level > LIMIT) warn(station, level);
   }
   ${fence}
3. The old bridge doesn't answer.

| Station | Level | State |
|---|--:|:-:|
| North pier | 4.20 m | answers |
| Lighthouse | 3.85 m | answers |
| Old bridge | 1.10 m | **silent** |

I would read the level every ten minutes. Then a warning for the lighthouse comes in time, also when the high water is early.
`;

const PICTURE = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120"><rect width="240" height="120" fill="#16324f"/><circle cx="185" cy="35" r="14" fill="#f4d58d"/><path d="M95 95 101 38h18l6 57z" fill="#e8e8e8"/><path d="M99 60h22l2 15H97zM103 38v-12h14v12z" fill="#c8453b"/><path d="M0 95q30-10 60 0t60 0 60 0 60 0v25H0z" fill="#2a6f97"/></svg>`,
)}`;

const BLOCKS = `The tide at the lighthouse, hour by hour:

${fence}tide
0.4 1.1 2.3 3.4 4.2 4.0 3.1 2.0 1.0 0.5 0.9 1.9 3.2 4.1
${fence}

| Station | Level | State |
|---|--:|:-:|
| North pier | 4.20 m | answers |
| Old bridge | 1.10 m | **silent** |

![The lighthouse](${PICTURE})

${fence}powershell
Get-ChildItem *.csv | Where-Object Length -gt 1MB | Sort-Object Name
${fence}
`;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const REPORT = `# Tides of the year

Every station was asked once an hour. Months with a storm have a note.

${MONTHS.map((month, index) => {
    const level = (3.6 + ((index * 7) % 9) / 10).toFixed(1);
    const isStormy = index % 3 === 1;
    return `## ${month}

The highest water was **${level} m**, ${index % 2 ? "in the first week, shortly after the new moon" : "in the last days of the month"}. The station at the old bridge didn't answer on ${2 + (index % 4)} days.

| Station | Highest | Lowest | Answers |
|---|--:|--:|--:|
| North pier | ${level} m | 0.${3 + (index % 5)} m | ${700 + index * 3} |
| Lighthouse | ${(Number(level) - 0.3).toFixed(1)} m | 0.${2 + (index % 4)} m | ${712 - index * 5} |
| Old bridge | ${(Number(level) - 1.9).toFixed(1)} m | 0.1 m | ${640 + index} |
${isStormy ? `\n> A storm from the north-west on the ${11 + index}th. The lower part of the pier was closed for two days.\n` : ""}
### Work in ${month}

- ${["The lamp of the lighthouse was cleaned", "New cable at the old bridge", "The script asks twice before it gives up"][index % 3]}
- Measured with \`tides ${month.toLowerCase()} --all\`
`;
}).join("\n")}`;

export const markdown: Story = {
    id: "markdown",
    name: "Markdown viewer",
    summary: "Shows Markdown: a document, a help page, or the messages of a chat.",
    rules: [
        "Put it into something that scrolls, such as a pk-panel-body: the viewer is as high as its text.",
        "compact for a chat, a side panel, a preview. Without it for a document that is read from the beginning to the end.",
        "The text may come from anywhere, also from an agent: scripts, forms, frames, classes and dangerous addresses are taken out. Never write such a text into innerHTML yourself.",
        "In a board or an application give onLink and open the address there; by itself a link opens a new window. An address is written as in HTML, so a path needs decodeURIComponent.",
        "Relative addresses are relative to your page, not to the document. Change them in resolveUrl.",
        "An image from the web tells its server that the text was read, and its address can carry data away. For the text of an agent or a stranger return undefined for images; then a link stands in its place.",
        "What resolveUrl returns is used as it is. Without it, images come from the web, from the place of the page or from a data: address, never from a disk or a network share.",
        "Code, tables and images have a button “Copy” by themselves, shown while the mouse is on them. Add what your page can do with a block in blockButtons, such as “Open in the editor”.",
        "“Copy” puts a table into the clipboard in two forms: as text with tabs, which Excel and the grid divide into cells, and as HTML for Word and Teams. An image goes there as a picture, if its server allows to read it.",
        "The buttons stand half over the upper edge of a block. Leave 12px of room above the text, as a pk-panel-body does.",
        "A diagram or a chart is a block of code that your page draws: give a function for its language in blocks. The code comes from the text, so never write it into innerHTML.",
        "A text that is still arriving, such as the answer of an agent: call update({ text }) with all that is there so far, as often as you like. Only what is new is drawn; what is finished, a selection in it, and what the user has opened stay.",
        "For a long text that arrives in many small pieces, collect them for 50 ms before you call update.",
        "A block that the page draws stays code until its last ``` has arrived.",
        "To find something in it, put a FindBar of core beside it. For a chat, one for all messages.",
        "The class pk-markdown alone gives the look to HTML that you make yourself. There is no highlighting and no cleaning then.",
    ],
    exports: ["MarkdownViewer", "MarkdownViewerProps", "ResolveUrl", "UrlKind", "Highlighter", "knowsLanguage", "MarkdownBlock", "BlockButton", "OwnBlock", "OwnBlockView"],
    apiTitle: "Options and members",
    api: [
        { name: "text", description: "The Markdown, as on GitHub: tables, tasks, footnotes, bare addresses. HTML in it is shown as far as it is harmless. Data at the beginning (---) is shown as a block of code." },
        { name: "compact", description: "true: 14px instead of 16px, with less space around everything." },
        { name: "onLink(url, event)", description: "The user has clicked on a link, also with the middle button. Links to a heading (#first-steps) scroll by themselves, and only come here when there is no such heading." },
        { name: "resolveUrl(url, kind)", description: "Returns the address to use for a “link” or an “image”, or undefined to leave it out." },
        { name: "highlight(code, language)", description: "Another highlighter: returns an element, or undefined to use the kit’s own. That knows about 40 languages, among them ts, js, json, css, html, bash, powershell, python, csharp, sql, yaml and diff; knowsLanguage(name) says whether it knows one." },
        { name: "blockButtons(block)", description: "Returns more buttons for a block: icon, label, onClick(event), and name, written as data-name. While a block is arriving, it is asked again with each piece. block has kind (“code”, “table”, “image”, “own”), language, element, and text: the code, the table with tabs between its cells, or the address of the image. A table has csv, html and markdown too, an image toPng()." },
        { name: "blocks", description: "Functions by language, in small letters: { mermaid: (code) => element }. Instead of an element it may be a View, which is mounted and disposed by the viewer. With undefined the block stays code. An element that needs time is returned at once and filled later. Its box is as wide as the text; for a narrow diagram: [data-block=“mermaid”] { width: fit-content; }" },
        { name: "onCopy(block)", description: "Copies a block instead of the viewer. When it throws an error, the button says that it didn’t work." },
        { name: "scrollToAnchor(name)", description: "Scrolls to the heading with this name, such as “first-steps”. Returns whether it exists." },
        { name: "update({ … }), dispose()", description: "Changes the options that are given; ends it." },
        { name: "--pk-markdown-font, --pk-markdown-size", description: "Font and size of the text; everything else follows. Code has the font of the kit." },
        { name: "--pk-code-…", description: "Colours of code: keyword, name, type, string, number, comment. They follow the theme." },
        { name: "markdownTexts", description: "The few texts of the viewer itself, to be translated." },
    ],
    examples: [
        {
            title: "A document",
            note: "Compact is for a chat or a side panel",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 640px">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">tides.md</h3>
        <label class="pk-choice pk-push"><input type="checkbox" class="pk-switch compact"><span>Compact</span></label>
    </header>
    <div class="pk-panel-body viewer"></div>
</section>
<script type="text/markdown">
${DOCUMENT}</script>`,
            script: `
const text = root.querySelector("script").textContent;
const viewer = new MarkdownViewer({ text });
root.querySelector(".viewer").append(viewer.mount());

const compact = root.querySelector(".compact");
compact.onchange = () => viewer.update({ compact: compact.checked });`,
        },
        {
            title: "Links and images",
            note: "The page decides where they lead, and which images may load",
            layout: "page",
            html: `
<section class="pk-panel">
    <div class="pk-panel-body viewer"></div>
</section>
<p class="pk-field-hint result">Click on a link</p>`,
            script: `
const viewer = new MarkdownViewer({
    compact: true,
    text: "Changed [src/tides.ts](src/tides.ts:42) and the [map of the harbour](docs/My%20map.md).\\n\\n" +
        "![The harbour](https://example.com/harbour.png)\\n\\n" +
        "<a href='javascript:alert(1)'>This one</a> would have run a script.",
    resolveUrl: (url, kind) => {
        if (kind === "image") return undefined; // a link instead
        return /^[a-z]+:/i.test(url) ? url : "C:/work/" + url;
    },
    onLink: (url) => (root.querySelector(".result").textContent = decodeURIComponent(url)),
});
root.querySelector(".viewer").append(viewer.mount());`,
        },
        {
            title: "Buttons, and a block that the page draws",
            note: "Move the mouse over the diagram, the table, the picture and the code",
            layout: "page",
            html: `
<section class="pk-panel">
    <div class="pk-panel-body viewer"></div>
</section>
<p class="pk-field-hint result">Open one of the blocks</p>
<script type="text/markdown">
${BLOCKS}</script>`,
            script: `
// Draws "0 1.1 3 4.2 …" as a line.
const drawTide = (code) => {
    const numbers = code.split(/\\s+/).map(Number);
    if (numbers.some(Number.isNaN)) return undefined; // stays code
    const points = numbers.map((level, index) => (index * 300) / (numbers.length - 1) + "," + (55 - level * 10)).join(" ");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 300 60");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.style.cssText = "display: block; width: 100%; height: 70px; fill: none; stroke: var(--pk-info); stroke-width: 2";
    svg.append(document.createElementNS("http://www.w3.org/2000/svg", "polyline"));
    svg.firstChild.setAttribute("points", points);
    svg.firstChild.setAttribute("vector-effect", "non-scaling-stroke");
    return svg;
};

const result = root.querySelector(".result");
const open = (where, text) => (result.textContent = "Opened in the " + where + ": " + text.slice(0, 60) + "…");

const viewer = new MarkdownViewer({
    compact: true,
    text: root.querySelector("script").textContent,
    blocks: { tide: drawTide },
    blockButtons: (block) => {
        if (block.kind === "table") return [{ icon: "open-link", label: "Open in the grid", onClick: () => open("grid", block.csv) }];
        if (block.kind === "image") return [{ icon: "open-link", label: "Open the picture", onClick: () => open("viewer", block.text) }];
        return [{ icon: "open-link", label: "Open in the editor", onClick: () => open("editor", block.text) }];
    },
});
root.querySelector(".viewer").append(viewer.mount());`,
        },
        {
            title: "A text that is arriving, and search",
            note: "Select something while it is arriving. Ctrl+F finds a text",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 420px">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Answer</h3>
        <button class="pk-button pk-push again" data-size="small">Once more</button>
        <button class="pk-icon-button find" data-size="small" title="Find" aria-label="Find"><svg data-icon="search"></svg></button>
    </header>
    <div style="display: flex; flex: 1; min-height: 0">
        <div class="pk-panel-body viewer" style="flex: 1"></div>
    </div>
</section>
<script type="text/markdown">
${ANSWER}</script>`,
            script: `
const answer = root.querySelector("script").textContent;
const scroller = root.querySelector(".viewer");
const drawTide = (code) => {
    const chart = document.createElement("div");
    chart.style.cssText = "display: flex; align-items: end; gap: 3px; height: 60px";
    for (const level of code.split(/\\s+/)) {
        const bar = chart.appendChild(document.createElement("div"));
        bar.style.cssText = "flex: 1; border-radius: 2px; background: var(--pk-info); height: " + level * 14 + "px";
    }
    return chart;
};

const viewer = new MarkdownViewer({ compact: true, blocks: { tide: drawTide } });
scroller.append(viewer.mount());

let timer;
function write() {
    clearInterval(timer);
    let length = 0;
    timer = setInterval(() => {
        // Goes on with the text, unless the user has scrolled up.
        const isAtEnd = scroller.scrollTop + scroller.clientHeight > scroller.scrollHeight - 20;
        length += 6;
        viewer.update({ text: answer.slice(0, length) });
        if (isAtEnd) scroller.scrollTop = scroller.scrollHeight;
        if (length >= answer.length || !scroller.isConnected) clearInterval(timer);
    }, 40);
}
write();
root.querySelector(".again").onclick = write;

const bar = new FindBar({ target: scroller, shortcuts: document });
scroller.after(bar.mount());
root.querySelector(".find").onclick = () => bar.open();`,
        },
        {
            title: "A long document",
            note: "With contents, a minimap, and Ctrl+F after a click into the text",
            layout: "page",
            html: `
<div style="display: flex; height: 560px">
    <section class="pk-panel contents" style="width: 200px">
        <header class="pk-panel-header"><h3 class="pk-panel-title">Contents</h3></header>
        <div class="pk-panel-body" data-flush></div>
    </section>
    <section class="pk-panel" style="flex: 1; min-width: 0; margin-left: var(--pk-gap-panels)">
        <header class="pk-panel-header">
            <h3 class="pk-panel-title">report.md</h3>
            <button class="pk-icon-button pk-push find" data-size="small" title="Find" aria-label="Find"><svg data-icon="search"></svg></button>
        </header>
        <div style="display: flex; flex: 1; min-height: 0">
            <div class="pk-panel-body text" tabindex="-1" style="flex: 1; outline: none"></div>
        </div>
    </section>
</div>
<script type="text/markdown">
${REPORT}</script>`,
            script: `
const scroller = root.querySelector(".text");
const viewer = new MarkdownViewer({ text: root.querySelector("script").textContent });
scroller.append(viewer.mount());

const bar = new FindBar({ target: scroller, shortcuts: scroller });
scroller.after(bar.mount(), new Minimap({ target: scroller }).mount());
root.querySelector(".find").onclick = () => bar.open();

// Search in viewer.root: the minimap is a copy, with the same headings.
const headings = [...viewer.root.querySelectorAll("h1[data-anchor], h2[data-anchor]")];
const contents = new List({
    label: root.querySelector(".contents h3"),
    items: headings.map((heading) => ({ value: heading.dataset.anchor, label: heading.textContent })),
    onChange: (name) => name && viewer.scrollToAnchor(name),
});
root.querySelector(".contents .pk-panel-body").append(contents.mount());`,
        },
    ],
};

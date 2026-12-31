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
        "The class pk-markdown alone gives the look to HTML that you make yourself. There is no highlighting and no cleaning then.",
    ],
    exports: ["MarkdownViewer", "MarkdownViewerProps", "ResolveUrl", "UrlKind", "Highlighter"],
    apiTitle: "Options and members",
    api: [
        { name: "text", description: "The Markdown, as on GitHub: tables, tasks, footnotes, bare addresses. HTML in it is shown as far as it is harmless. Data at the beginning (---) is shown as a block of code." },
        { name: "compact", description: "true: 14px instead of 16px, with less space around everything." },
        { name: "onLink(url, event)", description: "The user has clicked on a link, also with the middle button. Links to a heading (#first-steps) scroll by themselves, and only come here when there is no such heading." },
        { name: "resolveUrl(url, kind)", description: "Returns the address to use for a “link” or an “image”, or undefined to leave it out." },
        { name: "highlight(code, language)", description: "Another highlighter: returns an element, or undefined to use the kit’s own. That knows about 40 languages, among them ts, js, json, css, html, bash, powershell, python, csharp, sql, yaml and diff." },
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
    ],
};

---
title: "Code, tables, images and own blocks"
summary: "Buttons such as “Open in…” on blocks, what is copied, diagrams and charts that the page draws, and another highlighter."
---

# Blocks

Every code, table and image has a button “Copy”, seen while the mouse or the focus is there. Images below 100 x 48px, and those in a link, have none.

## Buttons

`blockButtons(block)` returns more of them, behind “Copy”:

```js
const viewer = new MarkdownViewer({
    text: "| Station | Level |\n|---|--:|\n| North pier | 4.2 |\n\n```json\n{ \"level\": 4.2 }\n```",
    blockButtons: (block) => {
        if (block.kind === "table") return [{ icon: "open-link", title: "Open in the grid", onClick: () => open(block.csv, "csv") }];
        if (block.kind === "code") return [{ icon: "open-link", title: "Open in the editor", onClick: () => open(block.text, block.language ?? "txt") }];
        return []; // an image, or a block of your own
    },
});
element.append(viewer.mount());
```

| `block.kind` | `text` | also |
|---|---|---|
| `"code"` | the code | `language`, as it is written behind the fence, or `undefined` |
| `"table"` | the table with tabs, for Excel and the [grid](../../av-grid/docs/index.md) | `csv`, `html` for Word, `markdown` |
| `"image"` | its address | `toPng()`, a `Blob`; fails when the server doesn't allow to read it |
| `"own"` | the code of a block that your page has drawn | `language` |

- `block.element` is the element that is shown.
- Read the texts of a table in `onClick`, not before: they are made when somebody asks for them.
- `title` is the tooltip, so say what happens: “Open in the grid”. `onClick` may be `async`; when it throws, the button says that it didn't work.
- `name` is written as `data-name`, for CSS and tests. “Copy” has `copy`.
- For several ways to open something use one button with a [menu](../../core/docs/components/menu.md), opened at `event.currentTarget`.
- The rows for a grid: `parseCsv(block.csv)` of [core](../../core/docs/helpers.md#csv); the first row has the names of the columns.

## Copying

A code is copied as text. A table goes to the clipboard as text with tabs and as HTML, so both Excel and Word get a table. An image goes there as a picture. For another way
to the clipboard, or another form, give `onCopy`; it then copies all kinds of blocks:

```js
const viewer = new MarkdownViewer({
    text: "```\nnpm install\n```",
    onCopy: (block) => navigator.clipboard.writeText(block.text),
});
element.append(viewer.mount());
```

## A diagram or a chart

A block of code whose language is in `blocks` is drawn by your page. The function gets the code, and returns an element or a [View](../../core/docs/extending.md#a-component-of-your-own):

```js
const blocks = {
    levels: (code) => {
        const levels = code.split(/\s+/).map(Number);
        if (levels.some(Number.isNaN)) return undefined; // it stays code
        const chart = document.createElement("div");
        chart.style.cssText = "display: flex; align-items: end; gap: 3px; height: 60px";
        for (const level of levels) {
            const bar = chart.appendChild(document.createElement("div"));
            bar.style.cssText = `flex: 1; border-radius: 2px; background: var(--pk-info); height: ${level * 14}px`;
        }
        return chart;
    },
};
const viewer = new MarkdownViewer({ text: "```levels\n0.4 1.1 2.3 3.4 4.2 4.0 3.1\n```", blocks });
element.append(viewer.mount());
```

- **The code comes from the text, so never write it into `innerHTML`**, except what a library has made safe.
- The names in `blocks` are in small letters; in the text they may be written in any way.
- The function isn't called before the last fence is there. A text that ends without it shows code.
- What takes time: return an element at once, and fill it later. It may be out of the page by then.
- A `View` is mounted when its place is in the page, and disposed when its block is gone. Use one for listeners, timers, or a chart that has to know its size.
- The box is as wide as the text. For a narrower one: `[data-block="levels"] { width: fit-content; }`.
- Clicks in it are yours: `onLink` isn't called for a link in it.
- When the colours of the drawing don't come from variables, draw it anew for another theme with `viewer.update({ blocks: { ...blocks } })`.

[Mermaid](https://mermaid.js.org) isn't part of the kit. With its package in your page:

```ts
mermaid.initialize({ startOnLoad: false, securityLevel: "strict" }); // and a theme of Mermaid that fits the page
let count = 0;
const blocks = {
    mermaid: (code: string) => {
        const box = document.createElement("div");
        mermaid.render(`diagram-${count++}`, code).then(
            ({ svg }) => (box.innerHTML = svg), // made safe by securityLevel
            () => (box.textContent = code),
        );
        return box;
    },
};
```

## Another highlighter

The one of the kit knows about 40 languages, among them `ts`, `js`, `json`, `css`, `html`, `bash`, `powershell`, `python`, `csharp`, `sql`, `yaml` and `diff`. For another
one give `highlight`. It returns an element or a fragment, or `undefined` to use the kit's own. `knowsLanguage("ts")` says whether that knows a language:

```js
const viewer = new MarkdownViewer({
    text: "```log\nERROR no answer\nINFO ready\n```",
    highlight: (code, language) => {
        if (language !== "log") return undefined;
        const lines = document.createElement("span");
        for (const line of code.split("\n")) {
            const part = lines.appendChild(document.createElement("span"));
            part.textContent = line + "\n";
            if (line.startsWith("ERROR")) part.style.color = "var(--pk-danger)";
        }
        return lines;
    },
});
element.append(viewer.mount());
```

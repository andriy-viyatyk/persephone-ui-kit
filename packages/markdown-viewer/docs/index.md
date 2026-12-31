---
title: "Markdown viewer"
summary: "MarkdownViewer: shows Markdown safely, with highlighted code and buttons on blocks. Start here, then open the one page that your task needs."
---

# Markdown viewer: `@persephone-ui/markdown-viewer`

Shows Markdown as GitHub writes it: a document, a help page, the answer of an agent, the messages of a chat. The text may come from anywhere: what could harm
is taken out.

```js
import "@persephone-ui/core/core.css";
import "@persephone-ui/markdown-viewer/markdown-viewer.css";
import { startTooltips } from "@persephone-ui/core";
import { MarkdownViewer } from "@persephone-ui/markdown-viewer";

startTooltips(); // once per page: the buttons on blocks have tooltips

const viewer = new MarkdownViewer({ text: "# Tides\n\nThe **high water** is at 14:20.", compact: true });
element.append(viewer.mount()); // element is scrolled, for example a pk-panel-body
viewer.update({ text: "# Tides\n\nThe **high water** is at 14:35." });
```

Without a build take [the files of core](../../core/docs/index.md#setup), and these two from the `dist` of this package. `markdown-viewer.js` has everything in it
but `core`; keep `third-party-licenses.md` beside it.

```html
<link rel="stylesheet" href="./ui/markdown-viewer/markdown-viewer.css">
<!-- in "imports" of the import map -->
"@persephone-ui/markdown-viewer": "./ui/markdown-viewer/markdown-viewer.js"
```

## Which page

Read only what the task needs. Every example runs as it is; `element` is a `<div>`, `root` the element around the HTML before the script, and `open` a function of your page.

| The task | Page |
|---|---|
| Messages of a chat, a text that is still arriving, one search for all messages | [chat.md](chat.md) |
| A long document or report: contents, search, minimap | [document.md](document.md) |
| Where links lead, relative addresses, which images may load, what is taken out | [links-and-images.md](links-and-images.md) |
| “Open in…” on code and tables, copying, diagrams and charts, another highlighter | [blocks.md](blocks.md) |
| The exact name or type of an option, a member or an export | [api.md](api.md) |

## Rules

- **It is as high as its text**, and doesn't scroll. Put it into something that does, such as a `pk-panel-body`; that also has the 12px of room that the buttons of the
  first block need above it.
- **`compact: true`** for a chat, a side panel, a preview: 14px and less space. Without it, 16px, for a document that is read from the beginning to the end.
- **A new text goes to `update({ text })`.** Never make a new viewer for it: the old one draws only what is different, and keeps the selection and what the user has opened.
- **In `update` give only what changes.** `blocks`, `blockButtons`, `resolveUrl` and `highlight` draw everything anew when they are another object, so make them once,
  outside of the function that updates.
- **Give `onLink`** in a board or an application. By itself a link opens a new window.
- **Never write such a text into `innerHTML`**, also not a part of it in a button or a block of your own.
- `viewer.dispose()` when the page takes it away; its blocks end with it.
- It only shows. To edit Markdown take a [Textarea](../../core/docs/components/textarea.md) and a viewer beside it.

## The look

It follows the theme. On the viewer or anywhere around it:

```css
.my-help { --pk-markdown-size: 15px; --pk-markdown-font: Georgia, serif; }
```

- Everything else gets its size from the text. Code keeps the font of the kit.
- The colours of code are `--pk-code-keyword`, `--pk-code-name`, `--pk-code-type`, `--pk-code-string`, `--pk-code-number` and `--pk-code-comment`. They are made from the theme;
  change them only for a highlighter of your own.
- HTML that you make yourself looks the same in an element with the class `pk-markdown`, and `data-compact` for the small look. Nothing is cleaned or highlighted there.
- Another language: `Object.assign(markdownTexts, { copy: "Копіювати", copied: "Скопійовано" })`, before the first viewer.

## When something is wrong

| You see | Look at |
|---|---|
| No look at all | The two stylesheets |
| The text is cut off, or the page gets too high | What is around it doesn't scroll: `overflow: auto`, and `min-height: 0` in a flex column |
| Everything is drawn anew with each update; a diagram blinks | `blocks`, `blockButtons`, `resolveUrl` or `highlight` is a new object each time |
| An image is only a link, or missing | [links-and-images.md](links-and-images.md#images) |
| A path arrives as `My%20map.md` | `decodeURIComponent(url)` in `onLink` |
| A diagram stays code | Its last fence is missing, the function returned `undefined`, or the language in `blocks` isn't in small letters |
| Code has no colours | No language behind the fence, one that the highlighter doesn't know, or more than 200,000 characters |
| Classes, ids or styles of the text are gone | They are taken out, see [what is taken out](links-and-images.md#what-is-taken-out) |

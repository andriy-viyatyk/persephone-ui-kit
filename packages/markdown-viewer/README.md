# @persephone-ui/markdown-viewer

Shows Markdown as GitHub writes it: a document, a help page, the answer of an agent, the messages of a chat. With highlighted code, buttons on blocks, and a compact look. The text may
come from anywhere: what could harm is taken out. Part of the [Persephone UI kit](https://github.com/andriy-viyatyk/persephone-ui-kit). Plain TypeScript and CSS, no framework.

```bash
npm install @persephone-ui/core @persephone-ui/markdown-viewer
```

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

It uses [marked](https://github.com/markedjs/marked), [DOMPurify](https://github.com/cure53/DOMPurify) and [highlight.js](https://github.com/highlightjs/highlight.js).

## Documentation

[`docs/index.md`](https://github.com/andriy-viyatyk/persephone-ui-kit/blob/main/packages/markdown-viewer/docs/index.md), for people and for AI agents. It is in the package too, so it always belongs to the version that is installed:
`node_modules/@persephone-ui/markdown-viewer/docs/index.md`.

All packages of the kit have the same version. Use them together in one version.

## License

MIT

---
title: "Options, members and types of the Markdown viewer"
summary: "Every option and member of MarkdownViewer, and every type and value that the package exports."
---

# Options, members and types

What to do with them is in the pages of the [index](index.md).

- `text`: The Markdown, as on GitHub: tables, tasks, footnotes, bare addresses. HTML in it is shown as far as it is harmless. Data at the beginning (---) is shown as a block of code.
- `compact`: true: 14px instead of 16px, with less space around everything.
- `onLink(url, event)`: The user has clicked on a link, also with the middle button. Links to a heading (#first-steps) scroll by themselves, and only come here when there is no such heading.
- `resolveUrl(url, kind)`: Returns the address to use for a “link” or an “image”, or undefined to leave it out.
- `highlight(code, language)`: Another highlighter: returns an element, or undefined to use the kit’s own. That knows about 40 languages, among them ts, js, json, css, html, bash, powershell, python, csharp, sql, yaml and diff; knowsLanguage(name) says whether it knows one.
- `blockButtons(block)`: Returns more buttons for a block: icon, label, onClick(event), and name, written as data-name. While a block is arriving, it is asked again with each piece. block has kind (“code”, “table”, “image”, “own”), language, element, and text: the code, the table with tabs between its cells, or the address of the image. A table has csv, html and markdown too, an image toPng().
- `blocks`: Functions by language, in small letters: { mermaid: (code) => element }. Instead of an element it may be a View, which is mounted and disposed by the viewer. With undefined the block stays code. An element that needs time is returned at once and filled later. Its box is as wide as the text; for a narrow diagram: [data-block=“mermaid”] { width: fit-content; }
- `onCopy(block)`: Copies a block instead of the viewer. When it throws an error, the button says that it didn’t work.
- `scrollToAnchor(name)`: Scrolls to the heading with this name, such as “first-steps”. Returns whether it exists.
- `update({ … }), dispose()`: Changes the options that are given; ends it.
- `--pk-markdown-font, --pk-markdown-size`: Font and size of the text; everything else follows. Code has the font of the kit.
- `--pk-code-…`: Colours of code: keyword, name, type, string, number, comment. They follow the theme.
- `markdownTexts`: The few texts of the viewer itself, to be translated.

## Types

```ts
class MarkdownViewer {
    constructor(props?: MarkdownViewerProps);
    scrollToAnchor(name: string): boolean; // Scrolls to a heading by its name in links, such as "first-steps", or to an id in the text, and opens the `<details>` that it is in
}

interface MarkdownViewerProps {
    text?: string; // The Markdown
    compact?: boolean; // Smaller text with less space around it, as in a chat
    onLink?: (url: string, event: MouseEvent) => void; // The user has clicked on a link
    resolveUrl?: ResolveUrl; // Gives the address for a link or an image, or `undefined` to leave it out
    highlight?: Highlighter; // Another highlighter for blocks of code
    blocks?: Record<string, OwnBlock>; // Blocks of code that the page draws itself, by their language: `{ mermaid: (code) => element }`
    blockButtons?: (block: MarkdownBlock) => BlockButton[] | undefined; // More buttons for a block, behind "Copy"
    onCopy?: (block: MarkdownBlock) => void | Promise<void>; // Copies a block, instead of the viewer
}

type OwnBlock = (code: string) => Element | OwnBlockView | undefined;

interface OwnBlockView {
    root: HTMLElement;
    mount(): unknown;
    dispose(): void;
}

interface MarkdownBlock {
    kind: "code" | "table" | "image" | "own";
    element: Element; // What is shown: the `<pre>`, `<table>` or `<img>`, or what the page has made
    text: string; // The code, also of an own block; the table with tabs between its cells, for Excel or a grid; the address of the image
    language?: string; // Of a code: the word behind its first fence, if there is one
    csv?: string; // Of a table: with commas, for a file
    html?: string; // Of a table: with lines around the cells, for Word, Teams or a mail
    markdown?: string; // Of a table: for an editor
    toPng?: () => Promise<Blob>; // Of an image
}

interface BlockButton {
    icon: IconName | Element;
    label: string; // What it does, as its tooltip: "Open in the editor"
    name?: string; // Written as `data-name`, for CSS and tests
    onClick: (event: MouseEvent) => void | Promise<void>; // `event.currentTarget` is the button, for example to open a menu there
}

type ResolveUrl = (url: string, kind: UrlKind) => string | undefined;

type UrlKind = "link" | "image";

type Highlighter = (code: string, language: string) => Node | undefined;

type MarkdownTexts = typeof markdownTexts;
```

## Values

```ts
const knowsLanguage: (language: string) => boolean; // Whether the viewer colours a code in this language by itself, by its name or a short one: `typescript`, `ts`
const markdownTexts: { backToText: string; copy: string; copied: string; notCopied: string; failed: string; }; // The few texts that the viewer brings itself
```

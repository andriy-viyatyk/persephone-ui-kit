import { View } from "@persephone-ui/core";
import { findAnchor, nameHeadings } from "./anchors.js";
import { copyBlock, imageBlock, tableBlock, type MarkdownBlock } from "./blocks.js";
import { makeButtons, type BlockButton } from "./buttons.js";
import { clean, type ResolveUrl } from "./clean.js";
import { highlight, type Highlighter } from "./highlight.js";
import { toHtml } from "./toHtml.js";

/** A component with a life of its own, such as a `View`. The viewer mounts it, and disposes it when its text is gone. */
export interface OwnBlockView {
    root: HTMLElement;
    mount(): unknown;
    dispose(): void;
}

/** Draws a block of code in a way of its own. With `undefined` it stays a block of code. */
export type OwnBlock = (code: string) => Element | OwnBlockView | undefined;

export interface MarkdownViewerProps {
    /** The Markdown. HTML in it is shown too, as far as it is harmless. */
    text?: string | undefined;
    /** Smaller text with less space around it, as in a chat. */
    compact?: boolean | undefined;
    /** The user has clicked on a link. Without it, the link opens in a new window. Links to a heading of the same text work by themselves. */
    onLink?: ((url: string, event: MouseEvent) => void) | undefined;
    /** Gives the address for a link or an image, or `undefined` to leave it out. For relative addresses, and to say which images may load. */
    resolveUrl?: ResolveUrl | undefined;
    /** Another highlighter for blocks of code. When it returns `undefined`, the kit's own is used. */
    highlight?: Highlighter | undefined;
    /** Blocks of code that the page draws itself, by their language: `{ mermaid: (code) => element }`. */
    blocks?: Record<string, OwnBlock> | undefined;
    /** More buttons for a block, behind "Copy". It is asked for each code, table, image and own block. */
    blockButtons?: ((block: MarkdownBlock) => BlockButton[] | undefined) | undefined;
    /** Copies a block, instead of the viewer. For a page that has a way of its own to the clipboard. */
    onCopy?: ((block: MarkdownBlock) => void | Promise<void>) | undefined;
}

const REDRAW: (keyof MarkdownViewerProps)[] = ["text", "resolveUrl", "highlight", "blocks", "blockButtons"];

/** Shows Markdown. It is as high as its text; what is around it scrolls. */
export class MarkdownViewer extends View<MarkdownViewerProps> {
    private ownViews: OwnBlockView[] = [];

    constructor(props: MarkdownViewerProps = {}) {
        super(document.createElement("div"), props);
    }

    /** Scrolls to a heading by its name in links, such as "first-steps", or to an id in the text. Returns whether it exists. */
    scrollToAnchor(name: string): boolean {
        const place = findAnchor(this.root, name.replace(/^#/, ""));
        place?.scrollIntoView({ block: "start" });
        return place !== undefined;
    }

    protected override onMount(): void {
        this.root.classList.add("pk-markdown");
        this.listen(this.root, "click", (event) => this.onClick(event));
        this.listen(this.root, "auxclick", (event) => event.button === 1 && this.onClick(event));
        this.own(() => this.endOwnViews());
        this.applyLook();
        this.draw();
    }

    protected override onUpdate(changes: Partial<MarkdownViewerProps>): void {
        this.applyLook();
        if (REDRAW.some((name) => name in changes)) this.draw();
    }

    private applyLook(): void {
        this.root.toggleAttribute("data-compact", this.props.compact ?? false);
    }

    private draw(): void {
        const content = clean(toHtml(this.props.text ?? ""), this.props.resolveUrl);
        nameHeadings(content);
        wrap(content);
        const codes = content.querySelectorAll("pre");
        for (const table of content.querySelectorAll("table")) this.drawTable(table);
        for (const image of content.querySelectorAll("img")) if (!image.closest("a")) this.drawImage(image);
        this.endOwnViews();
        this.root.replaceChildren(content);
        // In the page, because a block of its own may want to know its size.
        for (const code of codes) this.drawCode(code);
    }

    private drawTable(table: HTMLTableElement): void {
        if (table.parentElement?.closest("table")) return;
        const scroller = document.createElement("div");
        scroller.className = "pk-markdown-table";
        const box = boxAround(table, "div", "pk-markdown-block");
        scroller.append(table);
        box.append(scroller, this.makeButtons(tableBlock(table)));
    }

    private drawImage(image: HTMLImageElement): void {
        const box = boxAround(image, "span", "pk-markdown-image");
        moveSize(image, box);
        // Is as large as the image, and so knows whether it has room for buttons.
        const over = document.createElement("span");
        over.className = "pk-markdown-image-over";
        over.append(this.makeButtons(imageBlock(image)));
        box.append(over);
    }

    private drawCode(pre: HTMLPreElement): void {
        const only = pre.childNodes.length === 1 ? pre.firstElementChild : null;
        const element = only?.localName === "code" ? only : undefined;
        const language = element?.className.replace("language-", "") || undefined;
        const text = pre.textContent.replace(/\n$/, "");
        const box = boxAround(pre, "div", "pk-markdown-block");
        const own = language && this.drawOwn(text, language.toLowerCase(), box);
        if (own) {
            box.append(this.makeButtons({ kind: "own", element: own, text, language }));
            return;
        }
        const drawn = language && (this.props.highlight?.(text, language) ?? highlight(text, language));
        if (drawn) element!.replaceChildren(drawn);
        box.append(this.makeButtons({ kind: "code", element: pre, text, language }));
    }

    /** Fills the box with what the page has made of the code, or leaves it as it is. */
    private drawOwn(code: string, language: string, box: HTMLElement): Element | undefined {
        const { blocks } = this.props;
        if (!blocks || !Object.hasOwn(blocks, language)) return undefined;
        const before = [...box.childNodes];
        try {
            const made = blocks[language]!(code);
            if (!made) return undefined;
            const isElement = made instanceof Element;
            const element = isElement ? made : made.root;
            box.replaceChildren(element);
            if (!isElement) {
                this.ownViews.push(made);
                made.mount();
            }
            box.dataset.block = language;
            return element;
        } catch (error) {
            // One broken block doesn't take the whole text away.
            box.replaceChildren(...before);
            reportError(error);
            return undefined;
        }
    }

    private endOwnViews(): void {
        const views = this.ownViews;
        this.ownViews = [];
        for (const view of views) view.dispose();
    }

    private makeButtons(block: MarkdownBlock): HTMLElement {
        const copy = () => (this.props.onCopy ?? copyBlock)(block);
        return makeButtons(copy, this.props.blockButtons?.(block) ?? []);
    }

    private onClick(event: MouseEvent): void {
        const { target } = event;
        if (!(target instanceof Element) || target.closest("[data-block]")) return; // the page's own blocks do it themselves
        const link = target.closest("a[href]");
        const url = link?.getAttribute("href");
        if (!url) return;
        const isPlace = url.startsWith("#");
        if (isPlace) event.preventDefault(); // the address of the page stays as it is
        if (isPlace && this.scrollToAnchor(url)) return;
        if (!this.props.onLink) return;
        event.preventDefault();
        this.props.onLink(url, event);
    }
}

/** Puts a box in the place of an element, and the element into it. */
function boxAround(element: HTMLElement, tag: "div" | "span", className: string): HTMLElement {
    const box = document.createElement(tag);
    box.className = className;
    element.replaceWith(box);
    box.append(element);
    return box;
}

/** What an image says about its place in the text now counts for its box: a part of the width, and standing beside the text. */
function moveSize(image: HTMLImageElement, box: HTMLElement): void {
    const align = image.align.toLowerCase();
    box.style.float = image.style.float || (align === "left" || align === "right" ? align : "");
    const width = image.style.width || image.getAttribute("width") || "";
    if (width.endsWith("%")) {
        box.style.width = width;
        image.style.width = "100%";
    }
    if (image.style.maxWidth.endsWith("%")) {
        box.style.maxWidth = image.style.maxWidth;
        image.style.maxWidth = "";
    }
}

/** What is in a `<details>` has a line beside it, and the box of a task stands where the dot would be. */
function wrap(content: DocumentFragment): void {
    for (const details of content.querySelectorAll("details")) {
        const box = content.ownerDocument.createElement("div");
        box.className = "pk-markdown-details";
        const summary = [...details.children].find((child) => child.localName === "summary");
        box.append(...[...details.childNodes].filter((node) => node !== summary));
        details.append(box);
    }
    for (const box of content.querySelectorAll("li > input, li > p:first-child > input:first-child")) box.closest("li")!.className = "pk-markdown-task";
}

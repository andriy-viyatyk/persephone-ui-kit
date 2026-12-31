import { openDetails, View } from "@persephone-ui/core";
import { findAnchor, nameHeadings } from "./anchors.js";
import { BlockDrawer, type OwnBlock } from "./BlockDrawer.js";
import type { MarkdownBlock } from "./blocks.js";
import type { BlockButton } from "./buttons.js";
import { clean, type ResolveUrl } from "./clean.js";
import type { Highlighter } from "./highlight.js";
import { Parts } from "./parts.js";
import { toHtml } from "./toHtml.js";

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

/** With another one of these everything is drawn anew. What `resolveUrl` changes can be seen in the content itself. */
const LOOKS = ["highlight", "blocks", "blockButtons"] as const;

/** Shows Markdown. It is as high as its text; what is around it scrolls. With a new text only what is different in it is drawn. */
export class MarkdownViewer extends View<MarkdownViewerProps> {
    private readonly parts: Parts = new Parts((box, next) => this.blocks.change(box, next));
    private readonly blocks: BlockDrawer = new BlockDrawer(this.root, this.parts, () => this.props);
    /** The options with which it was drawn */
    private shown: MarkdownViewerProps = {};

    constructor(props: MarkdownViewerProps = {}) {
        super(document.createElement("div"), props);
    }

    /** Scrolls to a heading by its name in links, such as "first-steps", or to an id in the text, and opens the `<details>` that it is in. Returns whether it exists. */
    scrollToAnchor(name: string): boolean {
        const place = findAnchor(this.root, name.replace(/^#/, ""));
        if (place) openDetails(place);
        // Only what is around the text brings the heading to its top; the page outside moves no more than it has to.
        const toTop: ScrollIntoViewOptions & { container: "nearest" } = { block: "start", container: "nearest" };
        place?.scrollIntoView(toTop);
        place?.scrollIntoView({ block: "nearest" });
        return place !== undefined;
    }

    protected override onMount(): void {
        this.root.classList.add("pk-markdown");
        this.listen(this.root, "click", (event) => this.onClick(event));
        this.listen(this.root, "auxclick", (event) => event.button === 1 && this.onClick(event));
        this.own(() => this.blocks.endAll());
        this.applyLook();
        this.draw();
    }

    protected override onUpdate(): void {
        this.applyLook();
        const isNew = LOOKS.some((name) => this.props[name] !== this.shown[name]);
        if (isNew || this.props.text !== this.shown.text || this.props.resolveUrl !== this.shown.resolveUrl) this.draw(isNew);
    }

    private applyLook(): void {
        this.root.toggleAttribute("data-compact", this.props.compact ?? false);
    }

    private draw(isNew = true): void {
        this.shown = this.props;
        const content = this.read();
        this.parts.remember(content);
        if (isNew) {
            this.blocks.endAll();
            this.root.replaceChildren();
        }
        const added = this.parts.show(this.root, content);
        this.blocks.tidy();
        this.blocks.draw(added);
    }

    private read(): DocumentFragment {
        const { text = "", resolveUrl } = this.props;
        try {
            const content = clean(toHtml(text), resolveUrl);
            nameHeadings(content);
            wrap(content);
            return content;
        } catch (error) {
            // For example a thousand quotes in each other. One text doesn't take the page away that it is on.
            reportError(error);
            return asCode(text);
        }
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

/** The text as it is written. */
function asCode(text: string): DocumentFragment {
    const content = document.createDocumentFragment();
    const code = content.appendChild(document.createElement("pre")).appendChild(document.createElement("code"));
    code.textContent = text;
    return content;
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

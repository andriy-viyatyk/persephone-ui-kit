import { View } from "@persephone-ui/core";
import { findAnchor, nameHeadings } from "./anchors.js";
import { clean, type ResolveUrl } from "./clean.js";
import { highlight, type Highlighter } from "./highlight.js";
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
}

/** Shows Markdown. It is as high as its text; what is around it scrolls. */
export class MarkdownViewer extends View<MarkdownViewerProps> {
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
        this.applyLook();
        this.draw();
    }

    protected override onUpdate(changes: Partial<MarkdownViewerProps>): void {
        this.applyLook();
        if ("text" in changes || "resolveUrl" in changes || "highlight" in changes) this.draw();
    }

    private applyLook(): void {
        this.root.toggleAttribute("data-compact", this.props.compact ?? false);
    }

    private draw(): void {
        const content = clean(toHtml(this.props.text ?? ""), this.props.resolveUrl);
        nameHeadings(content);
        this.colour(content);
        wrap(content);
        this.root.replaceChildren(content);
    }

    private colour(content: DocumentFragment): void {
        for (const element of content.querySelectorAll<HTMLElement>("pre > code[class]")) {
            const language = element.className.replace("language-", "");
            const code = element.textContent.replace(/\n$/, "");
            const drawn = this.props.highlight?.(code, language) ?? highlight(code, language);
            if (drawn) element.replaceChildren(drawn);
        }
    }

    private onClick(event: MouseEvent): void {
        const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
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

/** The boxes that the look needs: a table scrolls in one, and what is in a `<details>` has a line beside it. */
function wrap(content: DocumentFragment): void {
    for (const table of content.querySelectorAll("table")) {
        if (table.parentElement?.closest("table")) continue;
        const box = content.ownerDocument.createElement("div");
        box.className = "pk-markdown-table";
        table.replaceWith(box);
        box.append(table);
    }
    for (const details of content.querySelectorAll("details")) {
        const box = content.ownerDocument.createElement("div");
        box.className = "pk-markdown-details";
        const summary = [...details.children].find((child) => child.localName === "summary");
        box.append(...[...details.childNodes].filter((node) => node !== summary));
        details.append(box);
    }
    for (const box of content.querySelectorAll("li > input, li > p:first-child > input:first-child")) box.closest("li")!.className = "pk-markdown-task";
}

import { copyBlock, imageBlock, tableBlock, type MarkdownBlock } from "./blocks.js";
import { BlockButtons, type BlockButton } from "./buttons.js";
import { highlight, type Highlighter } from "./highlight.js";
import type { Parts } from "./parts.js";

/** A component with a life of its own, such as a `View`. The viewer mounts it, and disposes it when its text is gone. */
export interface OwnBlockView {
    root: HTMLElement;
    mount(): unknown;
    dispose(): void;
}

/** Draws a block of code in a way of its own. With `undefined` it stays a block of code. */
export type OwnBlock = (code: string) => Element | OwnBlockView | undefined;

/** The options that decide how a block looks. */
export interface BlockOptions {
    highlight?: Highlighter | undefined;
    blocks?: Record<string, OwnBlock> | undefined;
    blockButtons?: ((block: MarkdownBlock) => BlockButton[] | undefined) | undefined;
    onCopy?: ((block: MarkdownBlock) => void | Promise<void>) | undefined;
}

interface DrawnBlock {
    block: MarkdownBlock;
    buttons: BlockButtons;
    ownView?: OwnBlockView | undefined;
}

/** Puts a box with buttons around every code, table and image, colours the code, and lets the page draw its own blocks. */
export class BlockDrawer {
    /** By their boxes */
    private readonly drawn = new Map<Element, DrawnBlock>();

    constructor(
        private readonly root: HTMLElement,
        private readonly parts: Parts,
        private readonly options: () => BlockOptions,
    ) {}

    /** Draws what is in these elements, which are in the page already: a block of its own may want to know its size. */
    draw(elements: Element[]): void {
        const all = <T extends Element>(name: string) =>
            elements.flatMap((element) => [...(element.localName === name ? [element] : []), ...element.querySelectorAll(name)]) as T[];
        const tables = all<HTMLTableElement>("table").filter((table) => !this.isIn(table, "table"));
        const images = all<HTMLImageElement>("img").filter((image) => !this.isIn(image, "a"));
        const codes = all<HTMLPreElement>("pre");
        for (const table of tables) this.drawTable(table);
        for (const image of images) this.drawImage(image);
        for (const code of codes) this.drawCode(code);
    }

    /** Gives a block that has got longer its new content. With `false` nothing has happened, and it has to be drawn anew. */
    change(box: HTMLElement, next: Element): boolean {
        const { block, buttons } = this.drawn.get(box) ?? {};
        if (block?.kind === "table" && next.localName === "table") this.parts.changeElement(block.element, next);
        else if (block?.kind === "code" && next.localName === "pre") {
            const { element, text, language, isArriving } = readCode(next);
            const old = readCode(block.element);
            if (!old.element || !element || old.language !== language || !text.startsWith(block.text)) return false;
            if (!isArriving && this.ownBlock(language)) return false;
            old.element.toggleAttribute("data-arriving", isArriving);
            this.colour(old.element, text, language, element);
            block.text = text;
        } else return false;
        buttons!.update(this.buttonsFor(block));
        return true;
    }

    /** Ends what isn't in the page any more. */
    tidy(): void {
        for (const box of [...this.drawn.keys()]) if (!this.root.contains(box)) this.end(box);
    }

    endAll(): void {
        for (const box of [...this.drawn.keys()]) this.end(box);
    }

    private end(box: Element): void {
        const { ownView } = this.drawn.get(box)!;
        this.drawn.delete(box);
        ownView?.dispose();
    }

    /** What is around the viewer doesn't count. */
    private isIn(element: Element, selector: string): boolean {
        const outer = element.parentElement?.closest(selector);
        return !!outer && this.root.contains(outer);
    }

    private drawTable(table: HTMLTableElement): void {
        const box = this.boxAround(table, "div", "pk-markdown-block");
        const scroller = document.createElement("div");
        scroller.className = "pk-markdown-table";
        scroller.append(table);
        box.append(scroller);
        this.addButtons(box, box, tableBlock(table));
    }

    private drawImage(image: HTMLImageElement): void {
        const box = this.boxAround(image, "span", "pk-markdown-image");
        moveSize(image, box);
        // Is as large as the image, and so knows whether it has room for buttons.
        const over = document.createElement("span");
        over.className = "pk-markdown-image-over";
        box.append(over);
        this.addButtons(box, over, imageBlock(image));
    }

    private drawCode(pre: HTMLPreElement): void {
        const { element, text, language, isArriving } = readCode(pre);
        const box = this.boxAround(pre, "div", "pk-markdown-block");
        const own = isArriving ? undefined : this.drawOwn(text, language, box);
        if (own) {
            this.addButtons(box, box, { kind: "own", element: own.element, text, language }, own.view);
            return;
        }
        if (element) this.colour(element, text, language);
        this.addButtons(box, box, { kind: "code", element: pre, text, language });
    }

    /** `next`: the element with the same code, when this one still has an older one. */
    private colour(element: Element, text: string, language: string | undefined, next?: Element): void {
        const byPage = language && this.options().highlight?.(text, language);
        if (byPage) return element.replaceChildren(byPage); // may be filled later, so it is this one and no copy
        const drawn = language && highlight(text, language);
        if (next) this.parts.showChildren(element, drawn || next);
        else if (drawn) element.replaceChildren(drawn);
    }

    private ownBlock(language: string | undefined): OwnBlock | undefined {
        const { blocks } = this.options();
        const name = language?.toLowerCase();
        return name && blocks && Object.hasOwn(blocks, name) ? blocks[name] : undefined;
    }

    /** Fills the box with what the page has made of the code, or leaves it as it is. */
    private drawOwn(code: string, language: string | undefined, box: HTMLElement): { element: Element; view?: OwnBlockView } | undefined {
        const before = [...box.childNodes];
        try {
            const made = this.ownBlock(language)?.(code);
            if (!made) return undefined;
            const isElement = made instanceof Element;
            const element = isElement ? made : made.root;
            box.replaceChildren(element);
            if (!isElement) mount(made);
            box.dataset.block = language!.toLowerCase();
            return isElement ? { element } : { element, view: made };
        } catch (error) {
            // One broken block doesn't take the whole text away.
            box.replaceChildren(...before);
            reportError(error);
            return undefined;
        }
    }

    private buttonsFor(block: MarkdownBlock): BlockButton[] {
        return this.options().blockButtons?.(block) ?? [];
    }

    private addButtons(box: Element, place: Element, block: MarkdownBlock, ownView?: OwnBlockView): void {
        const buttons = new BlockButtons(() => (this.options().onCopy ?? copyBlock)(block), this.buttonsFor(block));
        place.append(buttons.root);
        this.drawn.set(box, { block, buttons, ownView });
    }

    /** Puts a box in the place of an element, and the element into it. */
    private boxAround(element: HTMLElement, tag: "div" | "span", className: string): HTMLElement {
        const box = document.createElement(tag);
        box.className = className;
        this.parts.replace(element, box);
        box.append(element);
        return box;
    }
}

function mount(view: OwnBlockView): void {
    try {
        view.mount();
    } catch (error) {
        view.dispose();
        throw error;
    }
}

function readCode(pre: Element) {
    const only = pre.childNodes.length === 1 ? pre.firstElementChild : null;
    const element = only?.localName === "code" ? (only as HTMLElement) : undefined;
    const language = element?.className.replace("language-", "") || undefined;
    return { element, language, text: pre.textContent.replace(/\n$/, ""), isArriving: element?.dataset.arriving !== undefined };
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

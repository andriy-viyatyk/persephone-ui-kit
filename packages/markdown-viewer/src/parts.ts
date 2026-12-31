/** What the viewer makes something else of. */
const DRAWN = "pre, table, img";
/** What the viewer puts around it. A text can't have these classes. */
const BOX = ".pk-markdown-block, .pk-markdown-image";

/**
 * Shows a new version of a text and leaves everything as it is that is the same in both: a diagram isn't drawn again, a
 * selection and an opened `<details>` stay. A part that has only got longer goes on where it was.
 *
 * What is in the page has got buttons and colours since it was made, so for every such part it is remembered how it was before.
 */
export class Parts {
    private readonly sources = new WeakMap<Node, string>();
    private added: Element[] = [];

    /** `changeBox` gives a box another content, or returns `false` when a new one has to be made. */
    constructor(private readonly changeBox: (box: HTMLElement, next: Element) => boolean) {}

    /** For a text that isn't in the page yet, before anything is drawn in it. */
    remember(content: DocumentFragment): void {
        for (const element of content.querySelectorAll(`${DRAWN}, details`)) {
            for (let node: Node = element; node !== content && !this.sources.has(node); node = node.parentNode!) this.sourceOf(node);
        }
    }

    /** From now on the box is there instead of the element. */
    replace(element: Element, box: Element): void {
        this.sources.set(box, this.sourceOf(element));
        element.replaceWith(box);
    }

    /** Gives an element the content of another one. Returns the elements that are new in it, still to be drawn. */
    show(parent: Node, content: Node): Element[] {
        this.added = [];
        this.showChildren(parent, content);
        return this.added;
    }

    /** The same for a part of it, while a box is changed. */
    showChildren(parent: Node, content: Node): void {
        const olds = [...parent.childNodes];
        const news = [...content.childNodes];
        const same = (a: Node | undefined, b: Node | undefined) => a !== undefined && b !== undefined && this.sourceOf(a) === this.sourceOf(b);
        let start = 0;
        while (same(olds[start], news[start])) start++;
        let end = 0;
        while (end < Math.min(olds.length, news.length) - start && same(olds.at(-1 - end), news.at(-1 - end))) end++;
        if (start + end === olds.length && start + end === news.length) return;

        // Between them, for example when a footnote has come: first what is the same, then what may have changed into it.
        const left = new Set<Node>(olds.slice(start, olds.length - end));
        const bySource = new Map<string, Node[]>();
        for (const node of left) {
            const source = this.sourceOf(node);
            const others = bySource.get(source);
            if (others) others.push(node);
            else bySource.set(source, [node]);
        }
        const wanted = news.slice(start, news.length - end);
        const kept = wanted.map((node) => {
            const old = bySource.get(this.sourceOf(node))?.shift();
            if (old) left.delete(old);
            return old;
        });
        const result = wanted.map((node, index) => kept[index] ?? this.changeOne(left, node) ?? this.add(node));

        for (const node of left) node.parentNode?.removeChild(node);
        let place: Node | null = start ? olds[start - 1]!.nextSibling : parent.firstChild;
        for (const node of result) {
            if (node === place) place = node.nextSibling;
            else parent.insertBefore(node, place);
        }
    }

    /** Gives an element the attributes and the content of another one. */
    changeElement(element: Element, next: Element): void {
        const isKept = (name: string) => name === "open"; // the user has opened or closed it since
        for (const { name } of [...element.attributes]) if (!next.hasAttribute(name) && !isKept(name)) element.removeAttribute(name);
        for (const { name, value } of next.attributes) if (element.getAttribute(name) !== value && !isKept(name)) element.setAttribute(name, value);
        this.showChildren(element, next);
    }

    private changeOne(olds: Set<Node>, next: Node): Node | undefined {
        for (const old of olds) {
            const source = this.sourceOf(next); // before its content is taken out
            if (!this.change(old, next)) continue;
            if (isElement(old)) this.sources.set(old, source);
            olds.delete(old);
            return old;
        }
        return undefined;
    }

    private change(old: Node, next: Node): boolean {
        if (isText(old) && isText(next)) {
            // Only adding leaves a selection in it alone.
            if (next.data.startsWith(old.data)) old.appendData(next.data.slice(old.length));
            else old.data = next.data;
            return true;
        }
        if (!isElement(old) || !isElement(next)) return false;
        if (old.matches(BOX)) return this.changeBox(old as HTMLElement, next);
        if (old.localName !== next.localName || next.matches(DRAWN)) return false;
        // Another one shouldn't be open because this one was.
        if (old.localName === "details" && !this.hasSameStart(old, next)) return false;
        this.changeElement(old, next);
        return true;
    }

    private hasSameStart(old: Element, next: Element): boolean {
        const [a, b] = [old, next].map((details) => [...details.children].find((child) => child.localName === "summary"));
        return a && b ? this.sourceOf(a) === this.sourceOf(b) : a === b;
    }

    private add(node: Node): Node {
        if (isElement(node)) this.added.push(node);
        return node;
    }

    private sourceOf(node: Node): string {
        if (!isElement(node)) return `#${node.nodeValue}`; // an element begins with <
        let source = this.sources.get(node);
        if (source === undefined) this.sources.set(node, (source = node.outerHTML));
        return source;
    }
}

const isElement = (node: Node): node is Element => node.nodeType === Node.ELEMENT_NODE;
const isText = (node: Node): node is Text => node.nodeType === Node.TEXT_NODE;

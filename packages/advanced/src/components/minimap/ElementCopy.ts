/** These are copied without what is in them, and without attributes: a copy would load, run or define something again. */
const EMPTY = new Set(["SCRIPT", "STYLE", "LINK", "META", "TEMPLATE", "NOSCRIPT"]);
/** Of these the copy is only a box of the same size. */
const BOXES = new Set(["IFRAME", "VIDEO", "AUDIO", "OBJECT", "EMBED"]);
/** A canvas that the page draws in steps, such as a chart that grows, is copied once more after so many ms. */
const LATER = 1200;

/**
 * A copy of all that is in an element, which follows its changes. It is only looked at: it runs nothing, plays nothing, and
 * has no names, because a copied radio button would take the choice from the real one.
 */
export class ElementCopy {
    /** The copy of the element itself */
    readonly root: Element;

    private readonly copies = new WeakMap<Node, Node>();
    private readonly canvases = new Map<HTMLCanvasElement, HTMLCanvasElement>();
    private readonly changes: MutationObserver;
    private later: ReturnType<typeof setTimeout> | undefined;

    /** `without` is left out: the minimap itself, when it is in the element that it shows. `leaveOut`: attributes that the page doesn't want twice. */
    constructor(
        private readonly source: Element,
        private readonly without: Element,
        private readonly leaveOut: readonly string[],
        private readonly onChange: () => void,
    ) {
        this.root = this.copy(source) as Element;
        this.changes = new MutationObserver((records) => this.follow(records));
        this.changes.observe(source, { childList: true, subtree: true, characterData: true, attributes: true });
        source.addEventListener("scroll", this.onScroll, { capture: true, passive: true });
        source.addEventListener("input", this.onInput, { capture: true, passive: true });
        source.addEventListener("change", this.onInput, { capture: true, passive: true });
        this.paint();
    }

    stop(): void {
        this.changes.disconnect();
        clearTimeout(this.later);
        this.source.removeEventListener("scroll", this.onScroll, { capture: true });
        this.source.removeEventListener("input", this.onInput, { capture: true });
        this.source.removeEventListener("change", this.onInput, { capture: true });
    }

    /** Copies what is drawn on each canvas, now and once more a little later. Drawing on it is no change that is told. */
    paint(): void {
        clearTimeout(this.later);
        if (this.canvases.size === 0) return;
        this.paintNow();
        this.later = setTimeout(() => this.paintNow(), LATER);
    }

    private paintNow(): void {
        for (const [canvas, copy] of this.canvases) {
            if (!this.source.contains(canvas)) {
                this.canvases.delete(canvas);
                continue;
            }
            // Setting the size empties it, also when it is the same.
            copy.width = canvas.width;
            copy.height = canvas.height;
            if (canvas.width > 0 && canvas.height > 0) copy.getContext("2d")?.drawImage(canvas, 0, 0);
        }
    }

    // Copying

    private copy(node: Node): Node {
        const copy = this.copyOne(node);
        this.copies.set(node, copy);
        if (this.isWhole(node)) {
            for (const child of node.childNodes) if (child !== this.without) copy.appendChild(this.copy(child));
        }
        return copy;
    }

    /** Whether what is in it is copied too */
    private isWhole(node: Node): boolean {
        return !(node instanceof Element) || !(EMPTY.has(node.tagName) || isBox(node));
    }

    private copyOne(node: Node): Node {
        if (!(node instanceof Element)) return node.cloneNode(false);
        if (EMPTY.has(node.tagName)) return document.createElement(node.tagName);
        if (isBox(node)) return boxFor(node);
        const copy = node.cloneNode(false) as Element;
        for (const name of node.getAttributeNames()) if (this.isLeftOut(node, name)) copy.removeAttribute(name);
        if (node instanceof HTMLCanvasElement) this.canvases.set(node, copy as HTMLCanvasElement);
        copyValue(node, copy);
        return copy;
    }

    /** Names would put a copy into the group or the form of the real one; the others would run or take the focus. */
    private isLeftOut(element: Element, name: string): boolean {
        if (name === "name" || name === "form" || name === "autofocus" || name.startsWith("on")) return true;
        if (name === "id" && element instanceof SVGElement) return false; // its styles and gradients find it by that
        return this.leaveOut.includes(name);
    }

    // Following

    private follow(records: MutationRecord[]): void {
        const parents = new Set<Node>();
        for (const { type, target, attributeName, removedNodes } of records) {
            if (this.without.contains(target)) continue;
            if (type === "childList") {
                parents.add(target);
                // What comes back later has perhaps changed until then.
                for (const node of removedNodes) if (!this.source.contains(node)) this.forget(node);
            } else if (type === "characterData") {
                const copy = this.copies.get(target);
                if (copy) copy.nodeValue = target.nodeValue;
            } else if (attributeName) {
                this.followAttribute(target as Element, attributeName);
            }
        }
        for (const parent of parents) this.followChildren(parent);
        this.paint();
        this.onChange();
    }

    private forget(node: Node): void {
        this.copies.delete(node);
        for (const child of node.childNodes) this.forget(child);
    }

    private followAttribute(element: Element, name: string): void {
        const copy = this.copies.get(element);
        if (!(copy instanceof Element) || EMPTY.has(element.tagName) || this.isLeftOut(element, name)) return;
        if (isBox(element)) {
            const box = boxFor(element);
            copy.replaceWith(box);
            this.copies.set(element, box);
            return;
        }
        const value = element.getAttribute(name);
        if (value === null) copy.removeAttribute(name);
        else copy.setAttribute(name, value);
        if (name === "value" || name === "checked") copyValue(element, copy);
    }

    /** One pass over the children as they are now. The single changes would add a node twice that came with its parent. */
    private followChildren(parent: Node): void {
        const copy = this.copies.get(parent);
        if (!copy || !this.isWhole(parent) || !(parent === this.source || this.source.contains(parent))) return;
        let place = copy.firstChild;
        for (const child of parent.childNodes) {
            if (child === this.without) continue;
            const its = this.copies.get(child) ?? this.copy(child);
            if (its === place) place = place.nextSibling;
            else copy.insertBefore(its, place);
        }
        while (place) {
            const next = place.nextSibling;
            place.remove();
            place = next;
        }
    }

    /** Something inside of it has been scrolled, such as a list or wide code. */
    private readonly onScroll = (event: Event): void => {
        const { target } = event;
        if (!(target instanceof Element) || target === this.source) return;
        const copy = this.copies.get(target);
        if (copy instanceof Element) copy.scrollTo({ left: target.scrollLeft, top: target.scrollTop, behavior: "instant" });
    };

    private readonly onInput = (event: Event): void => {
        const { target } = event;
        const copy = target instanceof Element && this.copies.get(target);
        if (copy instanceof Element) copyValue(target as Element, copy);
    };
}

/** An element of the page's own runs a script when it is copied. */
function isBox(element: Element): boolean {
    return BOXES.has(element.tagName) || (element instanceof HTMLElement && element.tagName.includes("-"));
}

function boxFor(element: Element): HTMLElement {
    const box = document.createElement("div");
    box.className = element.getAttribute("class") ?? "";
    box.style.cssText = element.getAttribute("style") ?? "";
    const { width, height, display } = getComputedStyle(element);
    box.style.boxSizing = "border-box";
    Object.assign(box.style, { width, height, display });
    box.setAttribute("data-pk-box", "");
    return box;
}

/** What the user has entered isn't in the attributes. */
function copyValue(from: Element, to: Element): void {
    if (from instanceof HTMLInputElement && to instanceof HTMLInputElement) {
        if (from.type === "file") return;
        to.checked = from.checked;
        to.indeterminate = from.indeterminate;
        if (to.value !== from.value) to.value = from.value;
    } else if (
        (from instanceof HTMLTextAreaElement && to instanceof HTMLTextAreaElement) ||
        (from instanceof HTMLSelectElement && to instanceof HTMLSelectElement)
    ) {
        to.value = from.value;
    }
}

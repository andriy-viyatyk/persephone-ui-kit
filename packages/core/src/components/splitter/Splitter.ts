import { showLabel } from "../../label.js";
import { texts } from "../../texts.js";
import { View } from "../../view.js";

/** Pixels, or a part of the container, such as "50%", which stays the same part when the container changes. */
export type SplitterSize = number | `${number}%`;

export interface SplitterProps {
    /** Of the panel that it resizes. Without it the panel begins as large as it is. */
    size?: SplitterSize | undefined;
    /** A double click brings it back to this one. Without it to the first `size`. */
    defaultSize?: SplitterSize | undefined;
    /** Which one it resizes: the panel before it, or the one after it. The other one gets the rest. */
    resizes?: "before" | "after" | undefined;
    /** The least size, in pixels. */
    min?: number | undefined;
    /** The largest size, in pixels. */
    max?: number | undefined;
    /** So much is left for the panel on the other side, in pixels. */
    minOther?: number | undefined;
    /** The user has resized it. Called at the end of dragging. */
    onChange?: ((size: SplitterSize) => void) | undefined;
    /** The name for a screen reader, or the element with it. */
    label?: HTMLElement | string | undefined;
}

const MIN = 60;
/** What an arrow key moves. */
const STEP = 16;

/** Where it lies at the moment. */
interface Surroundings {
    container: HTMLElement;
    target: HTMLElement;
    other: HTMLElement | undefined;
    isColumn: boolean;
}

/** Lies between two panels in a row or a column; the user drags it to give one of them another size. */
export class Splitter extends View<SplitterProps> {
    /** What the user or the page wants. When there is too little room, the panel is smaller for that time. */
    private wanted: SplitterSize | undefined;
    /** The page has given it while the user was dragging. */
    private late: SplitterSize | undefined;
    private readonly defaultSize: SplitterSize | undefined;
    private watched: HTMLElement[] = [];
    /** The one that it resizes. */
    private panel: HTMLElement | undefined;
    private stopDragging: (() => void) | undefined;
    private releaseLabel: (() => void) | undefined;
    // Of itself, to learn that it is in the page or seen again; of its container; and of the panels, to learn that another one has taken the
    // place of one: that one loses its size, and a new one changes that of the panel on the other side.
    private readonly sizes = new ResizeObserver(() => this.onResize());

    constructor(props: SplitterProps = {}) {
        super(document.createElement("div"), props);
        this.wanted = props.size;
        this.defaultSize = props.defaultSize ?? props.size;
    }

    /** What the panel should have; in pixels, or in percent, when it was given so. */
    get size(): SplitterSize | undefined {
        return this.wanted;
    }

    protected override onMount(): void {
        const { root } = this;
        this.wanted = this.props.size;
        root.className = "pk-splitter";
        root.tabIndex = 0;
        root.setAttribute("role", "separator");
        this.listen(root, "pointerdown", (event) => this.drag(event));
        this.listen(root, "dblclick", () => this.reset());
        this.listen(root, "keydown", (event) => this.onKeyDown(event));
        this.sizes.observe(root);
        this.own(() => this.sizes.disconnect());
        this.own(() => this.stopDragging?.());
        this.own(() => this.releaseLabel?.());
        this.showName();
    }

    protected override onUpdate(changes: Partial<SplitterProps>): void {
        if (changes.size !== undefined) {
            if (this.stopDragging) this.late = changes.size;
            else this.wanted = changes.size;
        }
        if ("label" in changes) this.showName();
        this.fitAndWatch();
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.root, this.props.label ?? texts.resize, () => {});
    }

    private look(): Surroundings | undefined {
        const { root } = this;
        const container = boxAround(root);
        const [before, after] = [neighbourOf(root, "before"), neighbourOf(root, "after")];
        const [target, other] = this.props.resizes === "after" ? [after, before] : [before, after];
        if (!container || !(target instanceof HTMLElement) || !isSeen(root) || !isSeen(target)) return undefined;
        return {
            container,
            target,
            other: other instanceof HTMLElement ? other : undefined,
            isColumn: getComputedStyle(container).flexDirection.startsWith("column"),
        };
    }

    private onResize(): void {
        const before = this.watched;
        const look = this.lookOfPanel();
        const elements = this.fit();
        if (!elements || (look === this.lookOfPanel() && elements.every((element, index) => element === before[index]))) return;
        // What it changes here, or begins to watch, would be reported again at once: a loop for the browser, which reports that as an error.
        this.sizes.disconnect();
        this.watched = [];
        requestAnimationFrame(() => {
            if (this.isDisposed) return;
            this.sizes.observe(this.root);
            this.fitAndWatch();
        });
    }

    /** What `fit` changes: the size of the panel, and its own. */
    private lookOfPanel(): string {
        const { root, panel } = this;
        return [panel?.style.flex, root.dataset.direction, root.style.getPropertyValue("--_pk-gap")].join();
    }

    private fitAndWatch(): void {
        const elements = this.fit();
        if (elements) this.watch(elements);
    }

    /** Returns what it lies between, when that can be seen. */
    private fit(): HTMLElement[] | undefined {
        const around = this.look();
        if (!around) return undefined;
        const { container, target, other, isColumn } = around;
        this.panel = target;
        const { rowGap, columnGap } = getComputedStyle(container);
        const gap = parseFloat(isColumn ? rowGap : columnGap) || 0;
        const { root } = this;
        root.dataset.direction = isColumn ? "column" : "row";
        root.style.setProperty("--_pk-gap", `${gap}px`);
        root.toggleAttribute("data-flat", gap === 0);
        root.setAttribute("aria-orientation", isColumn ? "horizontal" : "vertical");

        const wanted = this.wanted === undefined ? sizeOf(target, isColumn) : this.toPixels(this.wanted, around);
        this.show(wanted, around);
        return other ? [container, target, other] : [container, target];
    }

    private watch(elements: HTMLElement[]): void {
        for (const element of this.watched) if (!elements.includes(element)) this.sizes.unobserve(element);
        // One that is watched already would be reported again.
        for (const element of elements) if (!this.watched.includes(element)) this.sizes.observe(element);
        this.watched = elements;
    }

    /** Gives the panel this size, as far as there is room, and returns the size that it got. */
    private show(pixels: number, around: Surroundings): number {
        const { target, isColumn } = around;
        const { min, max } = this.limits(around);
        const size = Math.round(Math.max(min, Math.min(max, pixels)));
        target.style.boxSizing = "border-box";
        target.style.flex = `0 0 ${size}px`;
        target.style[isColumn ? "minHeight" : "minWidth"] = "0";
        this.root.setAttribute("aria-valuenow", String(size));
        this.root.setAttribute("aria-valuemin", String(min));
        this.root.setAttribute("aria-valuemax", String(Math.round(Math.max(min, max))));
        return size;
    }

    private limits({ container, target, other, isColumn }: Surroundings): { min: number; max: number } {
        const { min = MIN, max = Infinity, minOther = MIN } = this.props;
        const overflow = isColumn
            ? container.scrollHeight - container.clientHeight
            : container.scrollWidth - container.clientWidth;
        const room = other ? sizeOf(target, isColumn) + sizeOf(other, isColumn) - minOther - overflow : Infinity;
        const all = contentSize(container, isColumn);
        return { min, max: Math.min(max, room, all) };
    }

    private toPixels(size: SplitterSize, { container, isColumn }: Surroundings): number {
        return typeof size === "number" ? size : (parseFloat(size) / 100) * contentSize(container, isColumn);
    }

    /** The user has chosen a size. */
    private choose(pixels: number, around: Surroundings): void {
        const size = this.show(pixels, around);
        const part = (size / contentSize(around.container, around.isColumn)) * 100;
        this.wanted = typeof (this.wanted ?? 0) === "string" ? `${Math.round(part * 100) / 100}%` : size;
    }

    private changed(before: SplitterSize | undefined): void {
        if (this.wanted === before || this.wanted === undefined) return;
        this.props.size = this.wanted;
        this.props.onChange?.(this.wanted);
    }

    /** What the user has chosen is newer than what the page has said meanwhile. Without a choice the page has its way. */
    private dragged(before: SplitterSize | undefined): void {
        const { late } = this;
        this.late = undefined;
        if (this.wanted !== before) this.changed(before);
        else if (late !== undefined) {
            this.wanted = late;
            this.fit();
        }
    }

    private reset(): void {
        const before = this.wanted;
        if (this.defaultSize === undefined || before === this.defaultSize) return;
        this.wanted = this.defaultSize;
        this.fit();
        this.changed(before);
    }

    // Mouse

    private drag(start: PointerEvent): void {
        const around = this.look();
        if (!around || start.button !== 0 || this.stopDragging) return;
        start.preventDefault(); // no selection of text
        const { root } = this;
        const { target, isColumn } = around;
        const before = this.wanted;
        const startSize = sizeOf(target, isColumn);
        const direction = this.directionOf(around);
        const position = (event: PointerEvent) => (isColumn ? event.clientY : event.clientX);
        root.setPointerCapture(start.pointerId);
        root.setAttribute("data-dragging", "");

        const ended = new AbortController();
        const { signal } = ended;
        this.stopDragging = () => {
            this.stopDragging = undefined;
            ended.abort();
            root.removeAttribute("data-dragging");
            if (root.hasPointerCapture(start.pointerId)) root.releasePointerCapture(start.pointerId);
        };
        root.addEventListener(
            "pointermove",
            (event) => {
                const moved = position(event) - position(start);
                if (moved !== 0 || this.wanted !== before) this.choose(startSize + moved * direction, around);
            },
            { signal },
        );
        root.addEventListener(
            "lostpointercapture",
            () => {
                this.stopDragging?.();
                this.dragged(before);
            },
            { signal },
        );
        window.addEventListener(
            "keydown",
            (event) => {
                if (event.key !== "Escape") return;
                event.preventDefault();
                event.stopPropagation();
                this.stopDragging?.();
                this.wanted = before;
                this.show(startSize, around);
                this.dragged(before);
            },
            { signal, capture: true },
        );
    }

    /** 1 when the panel gets larger to the right or down. */
    private directionOf({ target, isColumn }: Surroundings): 1 | -1 {
        const own = this.root.getBoundingClientRect();
        const its = target.getBoundingClientRect();
        return (isColumn ? its.top < own.top : its.left < own.left) ? 1 : -1;
    }

    // Keyboard

    private onKeyDown(event: KeyboardEvent): void {
        if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
        const around = this.look();
        if (!around) return;
        const { target, isColumn } = around;
        const before = this.wanted;
        const steps = { [isColumn ? "ArrowUp" : "ArrowLeft"]: -1, [isColumn ? "ArrowDown" : "ArrowRight"]: 1 }[event.key];
        if (steps) this.choose(sizeOf(target, isColumn) + steps * STEP * this.directionOf(around), around);
        else if (event.key === "Home") this.choose(0, around);
        else if (event.key === "End") this.choose(Infinity, around);
        else if (event.key === "Enter") this.reset();
        else return;
        event.preventDefault();
        if (event.key !== "Enter") this.changed(before);
    }
}

/** A wrapper with `display: contents` has no box: what is in it lies in the container around it. */
function isWrapper(element: Element | null): boolean {
    return element !== null && getComputedStyle(element).display === "contents";
}

function boxAround(element: Element): HTMLElement | null {
    let around = element.parentElement;
    while (around && isWrapper(around)) around = around.parentElement;
    return around;
}

/** What lies beside it, also when one of the two is in a wrapper. */
function neighbourOf(element: Element, side: "before" | "after"): Element | null {
    const next = side === "before" ? "previousElementSibling" : "nextElementSibling";
    let start: Element = element;
    while (!start[next] && start.parentElement && isWrapper(start.parentElement)) start = start.parentElement;
    let found = start[next];
    while (found && isWrapper(found)) found = side === "before" ? found.lastElementChild : found.firstElementChild;
    return found;
}

function isSeen(element: HTMLElement): boolean {
    return element.getClientRects().length > 0;
}

function sizeOf(element: HTMLElement, isColumn: boolean): number {
    const { width, height } = element.getBoundingClientRect();
    return isColumn ? height : width;
}

/** Without the padding */
function contentSize(element: HTMLElement, isColumn: boolean): number {
    const style = getComputedStyle(element);
    return isColumn
        ? element.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
        : element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
}

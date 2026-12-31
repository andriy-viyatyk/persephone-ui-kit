import { addLayer, hasLayerAbove, isBehindLayers, isRestoringFocus, removeLayer, type Layer } from "../../floating/layers.js";
import { WINDOW_MARGIN, type Side } from "../../floating/place.js";
import { View } from "../../view.js";

export interface FlyoutProps {
    /** One element. It is never copied or moved, so what is typed, scrolled or focused in it stays. */
    content: HTMLElement;
    /** Where it grows. The opposite edge stays in its place, and with it what the mouse is on. */
    direction?: Side | undefined;
    /**
     * What is seen of it on the page, in pixels: the height for "bottom" and "top", otherwise the width. Without it the
     * first line, or the width that the container gives.
     */
    compactSize?: number | undefined;
    /** How long the mouse rests on it until it expands, in ms. */
    openDelay?: number | undefined;
    /** How long it stays after the mouse has left, in ms. */
    closeDelay?: number | undefined;
    /** The mark with the number of things that are out of sight. Only for "bottom" and "top". */
    showCount?: boolean | undefined;
    /** Doesn't get compact: all of the content is on the page, as if there were no flyout. */
    disabled?: boolean | undefined;
    onToggle?: ((isExpanded: boolean) => void) | undefined;
}

const OPEN_DELAY = 200;
const CLOSE_DELAY = 200;
/** So soon after one flyout the next one in the same line expands at once: the user is reading along the tabs. */
const READING_ALONG = 300;
/** A drag over something is reported every 50 ms, or a bit slower. */
const DRAG_PAUSE = 300;

/**
 * Shows a small part of its content on the page, and all of it above the page while the mouse is on it. The page is laid
 * out for the small part, so nothing on it moves.
 */
export class Flyout extends View<FlyoutProps> implements Layer {
    /** There is one at a time, except for one inside of another. */
    private static current: Flyout | undefined;
    /** What the user drags at the moment. */
    private static dragged: Flyout | undefined;
    private static last = { line: "", time: -Infinity };

    /** Holds the content; this is what is lifted above the page. */
    private readonly body = document.createElement("div");
    private readonly mark = document.createElement("span");
    private timer: number | undefined;
    private frame = 0;
    private measuring = 0;
    /** Since when nothing wants it expanded any more. */
    private leftAt: number | undefined;
    /** It was expanded by a touch or by the page, so it doesn't wait for a mouse. */
    private isHeld = false;
    /** Not :hover, which the browser forgets for a moment when the body is lifted above the page. */
    private isMouseOn = false;
    /** What the user has reached with a key, or an input that they clicked on; not a clicked button. */
    private reached: EventTarget | null = null;
    private isDragging = false;
    private draggedOver = -Infinity;
    /** From the edges of the root to those of the body: lines around it. */
    private edges = { left: 0, top: 0, right: 0, bottom: 0 };
    private placed = "";
    private readonly sizes = new ResizeObserver(() => this.measureSoon());
    private readonly changes = new MutationObserver(() => this.measureSoon());

    constructor(props: FlyoutProps) {
        super(document.createElement("div"), props);
    }

    get isExpanded(): boolean {
        return this.frame !== 0;
    }

    /** Stays until the mouse was on it and has left, or until a press somewhere else. */
    expand(): void {
        this.start(true);
        if (this.isExpanded) this.isHeld = true;
    }

    collapse(): void {
        clearTimeout(this.timer);
        if (!this.isExpanded) return;
        cancelAnimationFrame(this.frame);
        this.frame = 0;
        this.isHeld = false;
        this.leftAt = undefined;
        removeLayer(this);
        Flyout.last = { line: this.line, time: performance.now() };
        if (Flyout.current === this) Flyout.current = undefined;

        const { root, body } = this;
        if (body.matches(":popover-open")) body.hidePopover();
        body.removeAttribute("popover");
        body.removeAttribute("style");
        body.scrollTop = 0;
        root.style.minWidth = root.style.minHeight = "";
        root.removeAttribute("data-expanded");
        this.measureSoon();
        this.props.onToggle?.(false);
    }

    override dispose(): void {
        this.collapse();
        super.dispose();
    }

    holds(target: Node): boolean {
        return this.root.contains(target);
    }

    closeByPress(): void {
        this.collapse();
    }

    /** What a layer is closed with, for example by Escape. @internal */
    close(): void {
        this.collapse();
    }

    protected override onMount(): void {
        const { root, body, mark } = this;
        root.className = "pk-flyout";
        body.className = "pk-flyout-body";
        mark.className = "pk-flyout-count";
        mark.setAttribute("aria-hidden", "true"); // a screen reader reads all of the content anyway
        body.append(this.props.content);
        root.append(body, mark);

        this.listen(root, "pointerenter", (event) => this.onEnter(event));
        this.listen(mark, "pointerenter", (event) => this.onEnter(event));
        this.listen(root, "pointerleave", (event) => this.onLeave(event));
        this.listen(root, "pointermove", () => (this.isDragging = false)); // not reported while something is dragged
        this.listen(root, "pointerdown", () => clearTimeout(this.timer)); // the user has found what they want
        this.listen(mark, "click", () => this.expand());
        this.listen(root, "focusin", (event) => this.onFocus(event));
        this.listen(root, "dragstart", () => {
            this.isDragging = true;
            this.draggedOver = performance.now();
            Flyout.dragged = this;
        });
        this.listen(root, "dragend", () => (this.isDragging = false));
        for (const type of ["dragenter", "dragover"] as const) {
            this.listen(root, type, () => {
                // A tab that is moved to another place among its neighbours: they would only be in the way.
                if (Flyout.dragged?.isDragging && Flyout.dragged.line === this.line) return;
                this.draggedOver = performance.now();
                this.start(true);
            });
        }
        const onWheel = (event: WheelEvent) => this.onWheel(event);
        body.addEventListener("wheel", onWheel, { passive: true });
        this.own(() => body.removeEventListener("wheel", onWheel));

        this.sizes.observe(root);
        this.watchContent();
        this.own(() => this.sizes.disconnect());
        this.own(() => this.changes.disconnect());
        this.own(() => cancelAnimationFrame(this.measuring));
        this.showOptions();
    }

    protected override onUpdate(changes: Partial<FlyoutProps>): void {
        if (changes.content) {
            this.body.replaceChildren(changes.content);
            this.watchContent();
        }
        if ("disabled" in changes || "direction" in changes) this.collapse();
        this.showOptions();
    }

    private get direction(): Side {
        return this.props.direction ?? "bottom";
    }

    private get isVertical(): boolean {
        return this.direction === "bottom" || this.direction === "top";
    }

    private showOptions(): void {
        const { root } = this;
        const { compactSize, disabled = false } = this.props;
        root.dataset.direction = this.direction;
        root.toggleAttribute("data-disabled", disabled);
        if (compactSize === undefined) root.style.removeProperty("--_pk-compact");
        else root.style.setProperty("--_pk-compact", `${compactSize}px`);
        this.measureSoon();
    }

    // The first line, and what is out of sight

    private watchContent(): void {
        this.changes.disconnect();
        const { content } = this.props;
        this.sizes.disconnect();
        this.sizes.observe(this.root);
        this.sizes.observe(content);
        this.changes.observe(content, { childList: true, characterData: true, subtree: true, attributeFilter: ["hidden"] });
    }

    /** Not at once: it changes sizes, and that isn't allowed while the browser is reporting some. */
    private measureSoon(): void {
        cancelAnimationFrame(this.measuring);
        this.measuring = requestAnimationFrame(() => this.measure());
    }

    private measure(): void {
        const { root, mark } = this;
        const { compactSize, showCount = true, disabled } = this.props;
        root.removeAttribute("data-count");
        if (!this.isVertical || disabled || root.getClientRects().length === 0) return;
        if (compactSize === undefined) this.fitFirstLine();
        if (!showCount || this.countHidden() === 0) return;
        root.setAttribute("data-count", ""); // takes room, so that more may be out of sight now
        if (compactSize === undefined) this.fitFirstLine();
        mark.textContent = `+${this.countHidden()}`;
    }

    private fitFirstLine(): void {
        const whole = this.props.content.getBoundingClientRect();
        const rects = this.things().map((thing) => thing.getBoundingClientRect());
        const [first] = rects;
        if (!first) return;
        const line = rects.filter((rect) => rect.top < first.bottom && rect.bottom > first.top);
        const top = Math.min(...line.map((rect) => rect.top));
        const bottom = Math.max(...line.map((rect) => rect.bottom));
        // The same distance on both sides, also when there is no second line and it is higher than it has to be.
        const distance = this.direction === "bottom" ? top - whole.top : whole.bottom - bottom;
        const compact = line.length === rects.length ? whole.height : bottom - top + 2 * distance;
        this.root.style.setProperty("--_pk-compact", `${compact}px`);
    }

    /** What stands in the content, without lines and empty places between. */
    private things(): Element[] {
        return [...this.props.content.children].filter(
            (child) => !child.classList.contains("pk-separator") && child.getClientRects().length > 0,
        );
    }

    private countHidden(): number {
        return this.things().filter((thing) => !this.isSeenCompact(thing)).length;
    }

    /** It is seen without expanding. */
    private isSeenCompact(element: Element): boolean {
        const whole = this.props.content.getBoundingClientRect();
        const compact = parseFloat(this.root.style.getPropertyValue("--_pk-compact")) || 0;
        const { top, bottom } = element.getBoundingClientRect();
        return this.direction === "bottom" ? bottom <= whole.top + compact + 1 : top >= whole.bottom - compact - 1;
    }

    // What expands it

    private onEnter(event: PointerEvent): void {
        if (event.pointerType === "touch") return;
        this.isMouseOn = true;
        if (event.buttons !== 0 || this.isExpanded || this.props.disabled) return;
        clearTimeout(this.timer);
        const { last, current } = Flyout;
        const isReadingAlong =
            this.line === current?.line || (this.line === last.line && performance.now() - last.time < READING_ALONG);
        if (isReadingAlong) this.start(false);
        else this.timer = window.setTimeout(() => this.start(false), this.props.openDelay ?? OPEN_DELAY);
    }

    private onLeave(event: PointerEvent): void {
        clearTimeout(this.timer);
        this.isMouseOn = false;
        if (event.pointerType !== "touch") this.isHeld = false;
    }

    private onFocus({ target }: FocusEvent): void {
        // Back from a menu, it is as it was before.
        if (!isRestoringFocus()) this.reached = target instanceof Element && target.matches(":focus-visible") ? target : null;
        if (this.hasHiddenFocus()) this.start(true);
    }

    /** The edge that stays in its place. Tabs below each other have it in common. */
    private get line(): string {
        const { direction } = this;
        const opposite = ({ bottom: "top", top: "bottom", right: "left", left: "right" } as const)[direction];
        return `${direction} ${Math.round(this.root.getBoundingClientRect()[opposite])}`;
    }

    /** `isWished`: by a key, a touch or a drag, and not only because the mouse is here. */
    private start(isWished: boolean): void {
        clearTimeout(this.timer);
        const { root, body } = this;
        if (this.isExpanded || this.isDisposed || this.props.disabled || root.getClientRects().length === 0) return;
        const { current } = Flyout;
        if (current && !current.root.contains(root)) {
            if (!isWished && current.isInUse()) return;
            current.collapse();
        }
        if (isBehindLayers(root)) return;

        const outer = root.getBoundingClientRect();
        const inner = body.getBoundingClientRect();
        this.edges = {
            left: inner.left - outer.left,
            top: inner.top - outer.top,
            right: outer.right - inner.right,
            bottom: outer.bottom - inner.bottom,
        };
        // Without its content it would get smaller.
        root.style.minWidth = `${inner.width}px`;
        root.style.minHeight = `${inner.height}px`;
        root.setAttribute("data-expanded", "");
        this.placed = "";
        this.place();
        body.popover = "manual";
        body.showPopover();
        if (this.direction === "top") body.scrollTop = body.scrollHeight; // begins with the line that was seen
        addLayer(this);
        if (!current?.isExpanded) Flyout.current = this;
        this.frame = requestAnimationFrame(() => this.step());
        this.props.onToggle?.(true);
    }

    // While it is expanded

    /** Once per frame, because it may move for many reasons, and what keeps it expanded has no common event either. */
    private step(): void {
        if (this.root.getClientRects().length === 0) {
            this.collapse();
            return;
        }
        this.place();
        if ((this.isMouseOn && !this.isDragging) || this.isHeld || this.isInUse()) this.leftAt = undefined;
        else {
            this.leftAt ??= performance.now();
            if (performance.now() - this.leftAt >= (this.props.closeDelay ?? CLOSE_DELAY)) {
                this.collapse();
                return;
            }
        }
        this.frame = requestAnimationFrame(() => this.step());
    }

    /** Wherever the mouse is: a menu is open, something is dragged over it, or the user types in it. */
    private isInUse(): boolean {
        return hasLayerAbove(this) || performance.now() - this.draggedOver < DRAG_PAUSE || this.hasHiddenFocus();
    }

    /** The keyboard is in something that isn't seen, or not all of it, without expanding. */
    private hasHiddenFocus(): boolean {
        const { activeElement } = document;
        if (!activeElement || activeElement !== this.reached || !this.body.contains(activeElement)) return false;
        return !this.isVertical || !this.isSeenCompact(activeElement);
    }

    private place(): void {
        const { edges, direction, body } = this;
        const outer = this.root.getBoundingClientRect();
        const view = document.documentElement;
        const left = outer.left + edges.left;
        const top = outer.top + edges.top;
        const right = outer.right - edges.right;
        const bottom = outer.bottom - edges.bottom;
        const placed = [left, top, right, bottom, view.clientWidth, view.clientHeight].join();
        if (placed === this.placed) return;
        this.placed = placed;

        const { style } = body;
        style.left = direction === "left" ? "auto" : `${left}px`;
        style.right = direction === "left" ? `${view.clientWidth - right}px` : "auto";
        style.top = direction === "top" ? "auto" : `${top}px`;
        style.bottom = direction === "top" ? `${view.clientHeight - bottom}px` : "auto";
        style.width = this.isVertical ? `${right - left}px` : "max-content";
        style.minWidth = `${right - left}px`;
        style.minHeight = `${bottom - top}px`;
        const roomX = direction === "left" ? right : view.clientWidth - left;
        const roomY = direction === "top" ? bottom : view.clientHeight - top;
        style.maxWidth = `${Math.max(right - left, roomX - WINDOW_MARGIN)}px`;
        style.maxHeight = `${Math.max(bottom - top, roomY - WINDOW_MARGIN)}px`;
    }

    /** Above the page, it takes the wheel away from the list that it belongs to, for example a column of tabs. */
    private onWheel(event: WheelEvent): void {
        if (!this.isExpanded || event.deltaY === 0 || event.ctrlKey || !(event.target instanceof Element)) return;
        if (scrollerOf(event.target, event.deltaY, this.root)) return;
        const scroller = scrollerOf(this.root, event.deltaY);
        if (!scroller) return;
        this.collapse();
        Flyout.last.time = -Infinity; // the next one doesn't come at once while scrolling
        const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
        scroller.scrollBy({ top: event.deltaY * unit, behavior: "instant" });
    }
}

/** The nearest element that can scroll in this direction, starting with the element itself. */
function scrollerOf(start: Element, deltaY: number, end?: Element): Element | undefined {
    for (let element: Element | null = start; element && element !== end; element = element.parentElement) {
        const { scrollTop, scrollHeight, clientHeight } = element;
        if (scrollHeight <= clientHeight || !/auto|scroll/.test(getComputedStyle(element).overflowY)) continue;
        if (deltaY > 0 ? scrollTop + clientHeight < scrollHeight - 1 : scrollTop > 0) return element;
    }
    return undefined;
}

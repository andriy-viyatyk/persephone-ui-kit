import { Floating, type FloatingProps } from "../../floating/Floating.js";
import { isSameStop, tabStops } from "../../floating/tabStops.js";
import { elementOf } from "../../floating/follow.js";
import type { Placement } from "../../floating/place.js";
import { icon, fillIcons } from "../../icons/icon.js";

export interface PopoverProps extends FloatingProps {
    /** What is in it: an element, or the `content` of a <template>. */
    content: Node;
    /** Its name, when the text of the button doesn't say it. */
    label?: string | undefined;
    /** At least as wide as the button. */
    matchWidth?: boolean | undefined;
    /** Height at most, in pixels; more scrolls. It is never higher than the room there is. */
    maxHeight?: number | undefined;
    /**
     * Has a handle to make it larger. The next time it has its own size again. "limit": the height that the user drags is
     * the most it gets, so with less content it is lower; this one it remembers.
     */
    resizable?: boolean | "limit" | undefined;
    /** The user begins to drag the handle. */
    onResize?: (() => void) | undefined;
    /**
     * The user wants to close it: with Escape, its button, or a press somewhere else. It stays when this returns `false`,
     * for example because something in it isn't saved.
     */
    onCancel?: (() => unknown) | undefined;
    /** `false`: the focus stays where it is, for example in an input with suggestions below it. */
    takesFocus?: boolean | undefined;
}

/** The least height that the user can drag it to; the least width is in the CSS. */
const MIN_HEIGHT = 80;

let lastButtonId = 0;

/** A small panel beside a button, with anything in it. */
export class Popover extends Floating<PopoverProps> {
    protected override readonly kind = "dialog";
    private handle: HTMLElement | undefined;
    private placement: Placement = "bottom-start";

    constructor(props: PopoverProps) {
        super(document.createElement("div"), props);
        this.mount();
    }

    override cancel(): void {
        if (this.isOpen && this.props.onCancel?.() !== false) this.close();
    }

    override closeByPress(): void {
        if (this.props.onCancel?.() !== false) super.closeByPress();
    }

    protected override onMount(): void {
        super.onMount();
        const { root } = this;
        root.className = "pk-floating pk-popover";
        root.setAttribute("role", "dialog");
        root.tabIndex = -1; // has the focus until the user goes into the content
        this.listen(root, "keydown", (event) => this.leaveWithTab(event));
        this.showContent();
        this.showMaxHeight();
        this.showState();
    }

    protected override onUpdate(changes: Partial<PopoverProps>): void {
        super.onUpdate(changes);
        if ("content" in changes) this.showContent();
        if ("maxHeight" in changes) this.showMaxHeight();
        this.showState();
    }

    protected override beforeOpen(): void {
        const anchor = elementOf(this.anchor);
        const isWide = this.props.matchWidth && anchor instanceof HTMLElement;
        this.root.style.minWidth = isWide ? `${anchor.offsetWidth}px` : "";
        fillIcons(this.root);
    }

    protected override afterOpen(): void {
        // An element with autofocus has got it from the browser.
        if (this.props.takesFocus !== false && !this.root.contains(document.activeElement)) {
            this.root.focus({ preventScroll: true });
        }
    }

    protected override onPlace(placement: Placement): void {
        this.placement = placement;
        const { atTop, atLeft } = this.freeCorner();
        if (this.handle) this.handle.dataset.corner = `${atTop ? "top" : "bottom"}-${atLeft ? "left" : "right"}`;
    }

    protected override onClosed(): void {
        if (this.props.resizable === "limit") return;
        this.root.style.width = this.root.style.height = "";
        this.showMaxHeight();
    }

    private showMaxHeight(): void {
        const { maxHeight } = this.props;
        this.root.style.setProperty("--max-height", maxHeight === undefined ? null : `${maxHeight}px`);
    }

    private showContent(): void {
        this.root.replaceChildren(this.props.content);
        if (this.handle) this.root.append(this.handle);
        if (this.isOpen) fillIcons(this.root);
    }

    private showState(): void {
        const { label, button, resizable } = this.props;
        const { root } = this;
        if (label !== undefined) root.setAttribute("aria-label", label);
        else root.removeAttribute("aria-label");
        if (label === undefined && button) {
            button.id ||= `pk-popover-button-${++lastButtonId}`;
            root.setAttribute("aria-labelledby", button.id);
        } else root.removeAttribute("aria-labelledby");

        if (resizable && !this.handle) {
            this.handle = document.createElement("div");
            this.handle.className = "pk-popover-handle";
            this.handle.append(icon("resize-handle"));
            this.handle.addEventListener("pointerdown", (event) => this.resize(event));
            root.append(this.handle);
            this.onPlace(this.placement);
        } else if (!resizable) {
            this.handle?.remove();
            this.handle = undefined;
        }
    }

    /** In the page it stands at the end, but for the user it stands behind its button. So Tab goes on from there. */
    private leaveWithTab(event: KeyboardEvent): void {
        if (event.key !== "Tab" || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
        const active = document.activeElement;
        const stops = tabStops(this.root);
        const last = event.shiftKey ? stops[0] : stops.at(-1);
        const leaves = !last || isSameStop(active, last) || (event.shiftKey && active === this.root);
        if (!leaves) return;
        if (this.props.onCancel?.() === false) return;
        this.closeForTab();
        if (event.shiftKey) event.preventDefault(); // back is the button itself, which has the focus now
    }

    /** The corner that isn't held by the button, so it is the one that moves. */
    private freeCorner(): { atTop: boolean; atLeft: boolean; isCentred: boolean; isBeside: boolean } {
        const [side, edge] = this.placement.split("-");
        const isBeside = side === "left" || side === "right";
        return {
            atTop: isBeside ? edge === "end" : side === "top",
            atLeft: isBeside ? side === "left" : edge === "end",
            isCentred: edge === undefined,
            isBeside,
        };
    }

    private resize(start: PointerEvent): void {
        const { handle, root } = this;
        if (!handle || start.button !== 0) return;
        start.preventDefault(); // no selection of text
        handle.setPointerCapture(start.pointerId);
        const { atTop, atLeft, isCentred, isBeside } = this.freeCorner();
        const { offsetWidth, offsetHeight } = root;
        // Centred, it grows to both sides, and only half of it at the mouse.
        const perPixelX = (atLeft ? -1 : 1) * (isCentred && !isBeside ? 2 : 1);
        const perPixelY = (atTop ? -1 : 1) * (isCentred && isBeside ? 2 : 1);
        const isLimit = this.props.resizable === "limit";
        if (isLimit) root.style.setProperty("--max-height", `${offsetHeight}px`);
        else root.style.removeProperty("--max-height"); // it is for a size that the user hasn't chosen
        this.props.onResize?.();
        const ended = new AbortController();
        const { signal } = ended;
        handle.addEventListener(
            "pointermove",
            (event) => {
                root.style.width = `${offsetWidth + (event.clientX - start.clientX) * perPixelX}px`;
                const height = `${Math.max(MIN_HEIGHT, offsetHeight + (event.clientY - start.clientY) * perPixelY)}px`;
                if (isLimit) root.style.setProperty("--max-height", height);
                else root.style.height = height;
            },
            { signal },
        );
        handle.addEventListener("lostpointercapture", () => ended.abort(), { signal });
    }
}

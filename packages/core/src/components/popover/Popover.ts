import { Floating, type FloatingProps } from "../../floating/Floating.js";
import { isSameStop, tabStops } from "../../floating/tabStops.js";
import { elementOf } from "../../floating/follow.js";
import type { Placement } from "../../floating/place.js";
import { icon, fillIcons } from "../../icons/icon.js";

export interface PopoverProps extends FloatingProps {
    /**
     * What is in it: an element, or the `content` of a <template>. Or a function that makes it each time the popover opens, for example a list; it may
     * return a component too, which is disposed when the popover closes. Another function in `update` is for the next time.
     */
    content: Node | (() => Node | PopoverContent);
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

/** What a function for `content` may return: any component of the kit, or something of your own. */
export interface PopoverContent {
    /** What is put into the popover. */
    readonly root: Node;
    /** When `root` is in the page, so that it can be measured and get the focus. */
    mount(): unknown;
    /** When the popover has closed. */
    dispose(): void;
}

/** The least height that the user can drag it to; the least width is in the CSS. */
const MIN_HEIGHT = 80;

let lastButtonId = 0;

/** A small panel beside a button, with anything in it. */
export class Popover extends Floating<PopoverProps> {
    protected override readonly kind = "dialog";
    private handle: HTMLElement | undefined;
    private placement: Placement = "bottom-start";
    /** From the function of the page, while it is open. */
    private made: PopoverContent | undefined;

    constructor(props: PopoverProps) {
        super(document.createElement("div"), props);
        this.mount();
    }

    override cancel(): void {
        if (this.isOpen && this.props.onCancel?.() !== false) super.cancel();
    }

    override closeByPress(target?: Node): boolean {
        if (this.isOpen && this.props.onCancel?.() !== false) super.closeByPress(target);
        return !this.isOpen;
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

    protected override onShown(): void {
        if (typeof this.props.content === "function") this.makeContent(this.props.content);
    }

    protected override afterOpen(): void {
        // An element with autofocus has got it from the browser, unless it was made only now.
        if (this.props.takesFocus === false || this.root.contains(document.activeElement)) return;
        const wanted = this.made && this.root.querySelector<HTMLElement>("[autofocus]");
        (wanted ?? this.root).focus({ preventScroll: true });
    }

    protected override onPlace(placement: Placement): void {
        this.placement = placement;
        const { atTop, atLeft } = this.freeCorner();
        if (this.handle) this.handle.dataset.corner = `${atTop ? "top" : "bottom"}-${atLeft ? "left" : "right"}`;
    }

    protected override onClosed(): void {
        this.dropContent();
        if (this.props.resizable === "limit") return;
        this.root.style.width = this.root.style.height = "";
        this.showMaxHeight();
    }

    private showMaxHeight(): void {
        const { maxHeight } = this.props;
        this.root.style.setProperty("--_pk-max-height", maxHeight === undefined ? null : `${maxHeight}px`);
    }

    private showContent(): void {
        const { content } = this.props;
        if (typeof content === "function") {
            if (!this.isOpen) this.fill();
            return;
        }
        this.dropContent();
        this.fill(content);
        if (this.isOpen) fillIcons(this.root);
    }

    private makeContent(make: () => Node | PopoverContent): void {
        const content = make();
        const made: PopoverContent = content instanceof Node ? { root: content, mount: () => undefined, dispose: () => undefined } : content;
        if (!this.isOpen) {
            made.dispose(); // closed while it was made
            return;
        }
        this.made = made;
        this.fill(made.root);
        made.mount();
        fillIcons(this.root);
    }

    private dropContent(): void {
        const { made } = this;
        if (!made) return;
        this.made = undefined;
        this.fill();
        made.dispose();
    }

    private fill(...content: Node[]): void {
        this.root.replaceChildren(...content);
        if (this.handle) this.root.append(this.handle);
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
        handle.setAttribute("data-dragging", "");
        const { atTop, atLeft, isCentred, isBeside } = this.freeCorner();
        const { offsetWidth, offsetHeight } = root;
        // Centred, it grows to both sides, and only half of it at the mouse.
        const perPixelX = (atLeft ? -1 : 1) * (isCentred && !isBeside ? 2 : 1);
        const perPixelY = (atTop ? -1 : 1) * (isCentred && isBeside ? 2 : 1);
        const isLimit = this.props.resizable === "limit";
        if (isLimit) root.style.setProperty("--_pk-max-height", `${offsetHeight}px`);
        else root.style.removeProperty("--_pk-max-height"); // it is for a size that the user hasn't chosen
        this.props.onResize?.();
        const ended = new AbortController();
        const { signal } = ended;
        handle.addEventListener(
            "pointermove",
            (event) => {
                root.style.width = `${offsetWidth + (event.clientX - start.clientX) * perPixelX}px`;
                const height = `${Math.max(MIN_HEIGHT, offsetHeight + (event.clientY - start.clientY) * perPixelY)}px`;
                if (isLimit) root.style.setProperty("--_pk-max-height", height);
                else root.style.height = height;
            },
            { signal },
        );
        const stop = () => {
            handle.removeAttribute("data-dragging");
            ended.abort();
        };
        handle.addEventListener("lostpointercapture", stop, { signal });
    }
}

import { View } from "@persephone-ui/core";
import { ElementCopy } from "./ElementCopy.js";
import { placeMinimap, scrollTopAt, type MinimapPlace } from "./minimapPlace.js";

export interface MinimapProps {
    /** The element that is scrolled. Without it the page itself. */
    target?: HTMLElement | undefined;
    /** Attributes that the copy doesn't get, such as `data-testid`, so that who looks for one finds only the content. An `id` in an SVG stays. */
    leaveOut?: readonly string[] | undefined;
}

/** A small picture of all that is in a scrolled element, with a mark on what is in view. The user drags the mark, or presses a place. */
export class Minimap extends View<MinimapProps> {
    /** As large as the part of the content that is in view, and made smaller */
    private readonly frame = document.createElement("div");
    private readonly mark = document.createElement("div");
    private copy: ElementCopy | undefined;
    private stopFollowing: (() => void) | undefined;
    private stopDragging: (() => void) | undefined;
    private waiting: number | undefined;
    private place: MinimapPlace | undefined;

    constructor(props: MinimapProps = {}) {
        super(document.createElement("div"), props);
    }

    /** Copies everything anew. For what it can't notice: a stylesheet that has changed, or something drawn on a canvas. */
    refresh(): void {
        this.follow();
    }

    protected override onMount(): void {
        const { root, frame, mark } = this;
        root.className = "pk-minimap";
        // Only for the mouse; who uses the keyboard or a screen reader has the content itself.
        root.setAttribute("aria-hidden", "true");
        frame.className = "pk-minimap-copy";
        frame.inert = true;
        mark.className = "pk-minimap-mark";
        root.append(frame, mark);

        this.listen(root, "pointerdown", (event) => this.drag(event));
        this.listen(root, "mousedown", (event) => event.preventDefault()); // the focus stays where it is
        this.listen(root, "pointerenter", () => {
            this.copy?.paint();
            this.arrangeSoon();
        });
        const onWheel = (event: WheelEvent) => this.onWheel(event);
        root.addEventListener("wheel", onWheel, { passive: false });
        this.own(() => root.removeEventListener("wheel", onWheel));
        this.own(() => this.stopDragging?.());
        this.own(() => this.stopFollowing?.());
        this.own(() => this.waiting !== undefined && cancelAnimationFrame(this.waiting));
        this.follow();
    }

    protected override onUpdate(changes: Partial<MinimapProps>): void {
        if ("target" in changes || "leaveOut" in changes) this.follow();
    }

    /** What is scrolled */
    private get scroller(): Element {
        return this.props.target ?? document.scrollingElement ?? document.documentElement;
    }

    private follow(): void {
        this.stopDragging?.();
        this.stopFollowing?.();
        const { root, frame } = this;
        const { target, leaveOut = [] } = this.props;
        root.toggleAttribute("data-page", !target);

        const arrange = () => this.arrangeSoon();
        const copy = new ElementCopy(target ?? document.body, root, leaveOut, arrange);
        this.copy = copy;
        frame.replaceChildren(copy.root);

        const sizes = new ResizeObserver(arrange);
        sizes.observe(root);
        sizes.observe(target ?? document.body);
        // The scrolling of the page is only told to the document.
        const ended = new AbortController();
        const options = { capture: true, passive: true, signal: ended.signal };
        (target ?? document).addEventListener("scroll", arrange, options);
        // What makes the content higher without changing it: a picture has come, a part has opened slowly.
        for (const type of ["load", "transitionend"]) (target ?? document.body).addEventListener(type, arrange, options);
        window.addEventListener("resize", arrange, options);
        this.stopFollowing = () => {
            this.stopFollowing = undefined;
            ended.abort();
            sizes.disconnect();
            copy.stop();
        };
        this.arrange();
    }

    private arrangeSoon(): void {
        this.waiting ??= requestAnimationFrame(() => {
            this.waiting = undefined;
            this.arrange();
        });
    }

    private arrange(): void {
        const { root, frame, mark, scroller } = this;
        const { scrollHeight, clientHeight, scrollTop, clientWidth } = scroller;
        const { clientWidth: width, clientHeight: height } = root;
        const place = placeMinimap({ scrollHeight, clientHeight, scrollTop, clientWidth, width, height });
        this.place = place;
        frame.style.width = `${clientWidth}px`;
        frame.style.height = `${clientHeight}px`;
        frame.style.transform = `translateY(${-place.offset}px) scale(${place.scale})`;
        mark.hidden = place.scrollWay === 0;
        mark.style.height = `${place.markHeight}px`;
        mark.style.transform = `translateY(${place.markTop}px)`;
    }

    private scrollTo(top: number): void {
        this.scroller.scrollTo({ top, behavior: "instant" });
        this.arrange();
    }

    private onWheel(event: WheelEvent): void {
        if (event.ctrlKey) return; // the zoom of the page
        event.preventDefault();
        const { scroller } = this;
        const unit = [1, 40, scroller.clientHeight][event.deltaMode] ?? 1;
        this.scrollTo(scroller.scrollTop + event.deltaY * unit);
    }

    private drag(start: PointerEvent): void {
        if (start.button !== 0 || this.stopDragging) return;
        this.arrange();
        if (!this.place?.scrollWay) return;
        const { root, scroller } = this;
        if (start.target !== this.mark) {
            this.scrollTo(scrollTopAt(start.clientY - root.getBoundingClientRect().top, this.place, scroller.clientHeight));
        }
        const from = scroller.scrollTop;
        root.setPointerCapture(start.pointerId);
        root.setAttribute("data-dragging", "");
        const ended = new AbortController();
        this.stopDragging = () => {
            this.stopDragging = undefined;
            ended.abort();
            root.removeAttribute("data-dragging");
            if (root.hasPointerCapture(start.pointerId)) root.releasePointerCapture(start.pointerId);
        };
        root.addEventListener(
            "pointermove",
            (event) => {
                const { markWay, scrollWay } = this.place!;
                if (markWay > 0) this.scrollTo(from + ((event.clientY - start.clientY) / markWay) * scrollWay);
            },
            { signal: ended.signal },
        );
        root.addEventListener("lostpointercapture", () => this.stopDragging?.(), { signal: ended.signal });
    }
}

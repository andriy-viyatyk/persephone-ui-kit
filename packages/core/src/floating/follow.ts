import { place, type Placement, type Rect } from "./place.js";

export interface Point {
    x: number;
    y: number;
}

/**
 * What something is placed at: an element, or a point in the window, for example a mouse event. A function is for an
 * element that is made again or used for something else, as the cells of a grid are: it says which one it is now. While
 * there is none, everything stays where it is.
 */
export type Anchor = Element | Point | (() => Element | undefined);

export interface FollowOptions {
    anchor: Anchor;
    placement: Placement;
    gap: number;
    shift?: number;
    /** What it belongs to, for an anchor that doesn't tell when it is gone. */
    within?: Element | undefined;
    /** After every change of the place. */
    onPlace?: (placement: Placement) => void;
    /** The anchor, or what it belongs to, was removed from the page or hidden. */
    onLost: () => void;
}

/**
 * Keeps `root` beside its anchor until the returned function is called. It looks once per frame, because an anchor moves
 * for many reasons (scrolling, a splitter, content that loads above it) and no event tells all of them. That costs next
 * to nothing, as only a change is placed again.
 */
export function follow(root: HTMLElement, options: FollowOptions): () => void {
    const { anchor, gap, shift = 0, within } = options;
    let frame = 0;
    let around = "";
    let ownSize = "";
    let placement = options.placement;
    let maxHeight = Infinity;
    let fullHeight = 0;
    let rect = anchorRect(anchor);

    function look(): void {
        if (typeof anchor !== "function" || isShown(anchor())) rect = anchorRect(anchor);
        const view = { width: document.documentElement.clientWidth, height: window.innerHeight };
        const nowAround = [rect.left, rect.top, rect.right, rect.bottom, view.width, view.height].join();
        const nowOwnSize = `${root.offsetWidth},${root.offsetHeight}`;
        if (nowAround === around && nowOwnSize === ownSize) return;

        // Something that only changes its own size, such as a menu while one types in its search, stays on its side.
        if (nowAround !== around) placement = options.placement;
        // Cut to the room there is, it doesn't show how high it wants to be.
        const { offsetHeight } = root;
        fullHeight = offsetHeight < maxHeight ? offsetHeight : Math.max(fullHeight, offsetHeight);

        const found = place({ width: root.offsetWidth, height: fullHeight }, rect, { placement, gap, shift }, view);
        ({ placement, maxHeight } = found);
        root.style.left = `${found.left}px`;
        root.style.top = `${found.top}px`;
        root.style.setProperty("--_pk-room", `${maxHeight}px`);
        around = nowAround;
        ownSize = `${root.offsetWidth},${root.offsetHeight}`;
        options.onPlace?.(placement);
    }

    function step(): void {
        if ((anchor instanceof Element && !isShown(anchor)) || (within && !isShown(within))) {
            options.onLost();
            return;
        }
        look();
        frame = requestAnimationFrame(step);
    }

    root.style.removeProperty("--_pk-room");
    look();
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
}

/** The element of an anchor that has one. */
export function elementOf(anchor: Anchor | undefined): Element | undefined {
    if (typeof anchor === "function") return anchor();
    return anchor instanceof Element ? anchor : undefined;
}

function isShown(element: Element | undefined): boolean {
    return element !== undefined && element.getClientRects().length > 0;
}

export function anchorRect(anchor: Anchor): Rect {
    const element = elementOf(anchor);
    if (element) return element.getBoundingClientRect();
    const { x, y } = anchor as Point;
    return { left: x, top: y, right: x, bottom: y };
}

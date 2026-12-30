import { place, type Placement, type Rect } from "./place.js";

export interface Point {
    x: number;
    y: number;
}

/** What something is placed at: an element, or a point in the window, for example a mouse event. */
export type Anchor = Element | Point;

export interface FollowOptions {
    anchor: Anchor;
    placement: Placement;
    gap: number;
    shift?: number;
    /** After every change of the place. */
    onPlace?: (placement: Placement) => void;
    /** The anchor was removed from the page or hidden. */
    onLost: () => void;
}

/**
 * Keeps `root` beside its anchor until the returned function is called. It looks once per frame, because an anchor moves
 * for many reasons (scrolling, a splitter, content that loads above it) and no event tells all of them. That costs next
 * to nothing, as only a change is placed again.
 */
export function follow(root: HTMLElement, options: FollowOptions): () => void {
    const { anchor, gap, shift = 0 } = options;
    let frame = 0;
    let around = "";
    let ownSize = "";
    let placement = options.placement;
    let maxHeight = Infinity;
    let fullHeight = 0;

    function look(): void {
        const rect = anchorRect(anchor);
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
        root.style.setProperty("--room", `${maxHeight}px`);
        around = nowAround;
        ownSize = `${root.offsetWidth},${root.offsetHeight}`;
        options.onPlace?.(placement);
    }

    function step(): void {
        if (anchor instanceof Element && anchor.getClientRects().length === 0) {
            options.onLost();
            return;
        }
        look();
        frame = requestAnimationFrame(step);
    }

    root.style.removeProperty("--room");
    look();
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
}

export function anchorRect(anchor: Anchor): Rect {
    if (anchor instanceof Element) return anchor.getBoundingClientRect();
    return { left: anchor.x, top: anchor.y, right: anchor.x, bottom: anchor.y };
}

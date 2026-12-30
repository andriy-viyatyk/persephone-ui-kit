export type Side = "top" | "bottom" | "left" | "right";

/** The side of the anchor, and the edge that both have in common. Without an edge the two are centred. */
export type Placement = Side | `${Side}-start` | `${Side}-end`;

export interface Rect {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export interface Size {
    width: number;
    height: number;
}

export interface PlaceOptions {
    placement: Placement;
    /** Distance to the anchor. */
    gap: number;
    /** Moves it along the edge of the anchor. */
    shift: number;
}

export interface Place {
    left: number;
    top: number;
    /** What there is room for; more has to scroll. */
    maxHeight: number;
    /** Where it really is: on the other side, when the wanted one has too little room. */
    placement: Placement;
}

/** Distance to the edge of the window. */
export const WINDOW_MARGIN = 6;

const opposite: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" };

/** Finds the place for a thing of the given size beside its anchor, inside of the window. */
export function place(size: Size, anchor: Rect, options: PlaceOptions, view: Size): Place {
    const { gap, shift } = options;
    const [wanted, edge] = options.placement.split("-") as [Side, "start" | "end" | undefined];
    const room: Record<Side, number> = {
        top: anchor.top - gap - WINDOW_MARGIN,
        bottom: view.height - anchor.bottom - gap - WINDOW_MARGIN,
        left: anchor.left - gap - WINDOW_MARGIN,
        right: view.width - anchor.right - gap - WINDOW_MARGIN,
    };
    const isVertical = wanted === "top" || wanted === "bottom";
    const need = isVertical ? size.height : size.width;
    const side = need > room[wanted] && room[opposite[wanted]] > room[wanted] ? opposite[wanted] : wanted;

    const maxHeight = Math.max(0, isVertical ? room[side] : view.height - 2 * WINDOW_MARGIN);
    const height = Math.min(size.height, maxHeight);

    const along = (start: number, end: number, length: number): number => {
        if (edge === "start") return start + shift;
        if (edge === "end") return end - length - shift;
        return (start + end - length) / 2 + shift;
    };
    let left: number;
    let top: number;
    if (isVertical) {
        left = along(anchor.left, anchor.right, size.width);
        top = side === "bottom" ? anchor.bottom + gap : anchor.top - gap - height;
    } else {
        left = side === "right" ? anchor.right + gap : anchor.left - gap - size.width;
        top = along(anchor.top, anchor.bottom, height);
    }
    return {
        left: Math.round(inside(left, size.width, view.width)),
        top: Math.round(inside(top, height, view.height)),
        maxHeight: Math.floor(maxHeight),
        placement: edge ? `${side}-${edge}` : side,
    };
}

/** Moves a length back into the window. Too long for it, it starts at the start. */
function inside(start: number, length: number, view: number): number {
    return Math.max(WINDOW_MARGIN, Math.min(start, view - WINDOW_MARGIN - length));
}

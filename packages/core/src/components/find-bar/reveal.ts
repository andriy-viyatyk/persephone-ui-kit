/** So far from the edge of what is scrolled a place has to be, to be seen well: the find bar lies there. */
const MARGIN = 44;

/** Shows a place: opens every `<details>` around it, and scrolls all that has to be scrolled. What is seen already stays where it is. */
export function reveal(range: Range): void {
    const inner = range.startContainer.parentElement;
    const summary = inner?.closest("summary");
    for (let details = inner?.closest("details"); details; details = details.parentElement?.closest("details")) {
        if (summary?.parentElement !== details) details.open = true; // its summary is seen anyway
    }
    for (let element = inner; element; element = element.parentElement) {
        const isPage = element === document.scrollingElement;
        const { overflowX, overflowY } = getComputedStyle(element);
        const scrolls = (overflow: string) => isPage || overflow === "auto" || overflow === "scroll";
        const left = scrolls(overflowX) && element.scrollWidth > element.clientWidth;
        const top = scrolls(overflowY) && element.scrollHeight > element.clientHeight;
        if (!left && !top) continue;
        const place = range.getClientRects()[0];
        if (!place) return;
        const box = isPage ? { left: 0, top: 0 } : element.getBoundingClientRect();
        element.scrollBy({
            left: left ? wayTo(place.left, place.right, box.left + (isPage ? 0 : element.clientLeft), element.clientWidth) : 0,
            top: top ? wayTo(place.top, place.bottom, box.top + (isPage ? 0 : element.clientTop), element.clientHeight) : 0,
            behavior: "instant",
        });
    }
}

/** How far to scroll, to have a place in the middle; 0 when it is seen. */
function wayTo(start: number, end: number, boxStart: number, size: number): number {
    const margin = Math.min(MARGIN, size / 4);
    if (start >= boxStart + margin && end <= boxStart + size - margin) return 0;
    return (start + end) / 2 - (boxStart + size / 2);
}

/** The upper edge of what is seen of an element. */
export function visibleTop(element: Element): number {
    let top = 0;
    for (let outer: Element | null = element; outer; outer = outer.parentElement) {
        if (outer !== document.scrollingElement && getComputedStyle(outer).overflowY !== "visible") top = Math.max(top, outer.getBoundingClientRect().top);
    }
    return top;
}

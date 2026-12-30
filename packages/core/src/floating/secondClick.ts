/** The longest time between the two clicks of a double click. */
const DOUBLE_CLICK = 500;
/** The mouse may move a little between them. */
const NEAR = 8;
const EVENTS = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick"] as const;

/**
 * Something closes with a click. Many people double click there, and the second click would hit what was behind it. So it
 * is swallowed.
 */
export function swallowSecondClick(first: Event): void {
    if (!(first instanceof MouseEvent) || first.detail !== 1) return; // Enter and Space click too, but they count no clicks
    const ended = new AbortController();
    const timer = setTimeout(() => ended.abort(), DOUBLE_CLICK);
    const swallow = (event: MouseEvent): void => {
        const isNear = Math.hypot(event.clientX - first.clientX, event.clientY - first.clientY) <= NEAR;
        if (isNear) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }
        if (isNear && event.type !== "dblclick") return;
        clearTimeout(timer);
        ended.abort();
    };
    for (const type of EVENTS) window.addEventListener(type, swallow, { capture: true, signal: ended.signal });
}

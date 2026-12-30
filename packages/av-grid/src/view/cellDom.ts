/**
 * What every cell does to its element on every paint, besides the engine's `applyCellStyle`.
 *
 * Both functions exist to avoid an allocation. They look trivial; they are on the hottest path in
 * the library, called for each of the ~250 cells a full repaint touches.
 */

import { setTooltip } from "@persephone-ui/core";
import type { RenderCellParams } from "@persephone-ui/render-grid";
import type { ClassValue } from "../types.js";

/** Longer than this, a tooltip isn't a quick look any more: a cell may hold a whole file. */
const MAX_TOOLTIP = 2000;

/** The text of a cell or a header. A cell can't cut off its own text, see `DataCell`. */
const TEXT_SELECTOR = ".pk-grid-cell-text, .pk-grid-header-title";

/** The element to draw a cell in: the one that is there, one that was given back, or a new one. */
export function cellElement(p: RenderCellParams): HTMLElement {
    return p.previous ?? p.recycle?.() ?? newCell();
}

/** An element whose text is shown as a tooltip when it is cut off. */
export function newCell(): HTMLDivElement {
    const el = document.createElement("div");
    setTooltip(el, () => cutText(el));
    return el;
}

/** Is the text of this cell cut off? A cell without a text of the grid cuts nothing with an ellipsis. */
export function isTextCut(cell: HTMLElement): boolean {
    const text = cell.querySelector(TEXT_SELECTOR);
    return text !== null && text.scrollWidth > text.clientWidth;
}

function cutText(cell: HTMLElement): string | undefined {
    if (!isTextCut(cell)) return undefined;
    const text = cell.querySelector(TEXT_SELECTOR)?.textContent ?? "";
    return text.length > MAX_TOOLTIP ? `${text.slice(0, MAX_TOOLTIP)}…` : text;
}

/**
 * Append a class hook's return value to a class name being assembled.
 *
 * Returns the string it was given when the hook returned nothing, which is the common case for a
 * conditional hook — so a cell that does not match allocates no string at all. The whole class
 * name is assigned once, at the end, rather than through `classList` calls: see `DataCell`.
 */
export function appendClass(className: string, value: ClassValue): string {
    if (!value) return className;
    if (typeof value === "string") return `${className} ${value}`;
    let out = className;
    for (const part of value) if (part) out += ` ${part}`;
    return out;
}

/**
 * Set an element's text through its existing text node.
 *
 * `el.textContent = s` discards the child nodes and allocates a fresh text node — per cell,
 * per frame. Writing `nodeValue` on the node already there allocates nothing and does not
 * touch the child list at all.
 */
export function setText(el: HTMLElement, text: string): void {
    const first = el.firstChild;
    if (first && first.nodeType === 3 /* Node.TEXT_NODE */) {
        if (first.nodeValue !== text) first.nodeValue = text;
        // A previous custom renderer may have left siblings behind.
        while (first.nextSibling) el.removeChild(first.nextSibling);
    } else {
        el.textContent = "";
        el.appendChild(document.createTextNode(text));
    }
}

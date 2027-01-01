import { inOneLine } from "../../search.js";
import type { ListItem } from "../list/ListBase.js";

/**
 * An invisible row, as wide as the longest one. Above a list it makes a popover wide enough, because the list itself draws
 * only the rows in view.
 */
export function widestRow(items: ListItem[], hasCheckbox = false): HTMLElement {
    const textOf = ({ label, trailing }: ListItem) => [inOneLine(label), typeof trailing === "string" ? trailing : ""] as const;
    let longest: readonly [string, string] = ["", ""];
    let hasIcon = false;
    for (const item of items) {
        const text = textOf(item);
        if (text[0].length + text[1].length > longest[0].length + longest[1].length) longest = text;
        hasIcon ||= item.icon !== undefined;
    }
    const element = document.createElement("div");
    element.className = "pk-select-widest";
    element.setAttribute("aria-hidden", "true");
    const row = document.createElement("div");
    row.className = "pk-list-item";
    const add = (className: string, text = "") => {
        const part = document.createElement("span");
        part.className = className;
        part.textContent = text;
        row.append(part);
    };
    if (hasCheckbox) add("pk-list-icon"); // as wide as a checkbox
    if (hasIcon) add("pk-list-icon");
    add("pk-list-label", longest[0]);
    if (longest[1]) add("pk-list-trailing", longest[1]);
    element.append(row);
    return element;
}

import { icon, type IconName } from "../../icons/icon.js";

/**
 * The arrow in front of what a row shows. "nothing" is its empty place, so that the labels of the rows are below each
 * other; without `shows` there is none.
 */
export function showArrow(row: HTMLElement, shows: IconName | "spinner" | "nothing" | undefined): void {
    let arrow = row.querySelector<HTMLElement>(":scope > .pk-list-arrow");
    if (!shows) {
        arrow?.remove();
        return;
    }
    if (!arrow) {
        arrow = document.createElement("span");
        arrow.className = "pk-list-arrow";
    }
    if (row.firstChild !== arrow) row.prepend(arrow);
    if (arrow.dataset.shows === shows) return;
    arrow.dataset.shows = shows;
    if (shows === "nothing") arrow.replaceChildren();
    else if (shows === "spinner") {
        const spinner = document.createElement("span");
        spinner.className = "pk-spinner";
        arrow.replaceChildren(spinner);
    } else arrow.replaceChildren(icon(shows));
}

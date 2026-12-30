import { icon, type IconName } from "@persephone-ui/core";

const made = new Map<IconName, string>();

/** An icon of the kit as markup. Cells are drawn often, and comparing texts is cheaper than making elements. */
export function iconHtml(name: IconName): string {
    let html = made.get(name);
    if (html === undefined) made.set(name, (html = icon(name).outerHTML));
    return html;
}

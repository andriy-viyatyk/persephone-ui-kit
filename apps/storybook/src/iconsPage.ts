import { icon, iconNames } from "@persephone-ui/core";
import { copyText, el } from "./dom.js";

export function iconsPage(): HTMLElement {
    const tiles = iconNames.map((name) => {
        const tile = el("button", { className: "sb-icon", type: "button", title: `Copy “${name}”` }, icon(name), el("span", "", name));
        tile.onclick = () => copyText(name, tile);
        return tile;
    });
    const count = el("span", "sb-note", `${iconNames.length} icons`);
    const search = el("input", { type: "search", placeholder: "Find an icon" });
    search.setAttribute("aria-label", "Find an icon");
    search.oninput = () => {
        const text = search.value.trim().toLowerCase();
        tiles.forEach((tile, index) => (tile.hidden = !iconNames[index]!.includes(text)));
        count.textContent = `${tiles.filter((tile) => !tile.hidden).length} icons`;
    };

    return el(
        "div",
        "sb-page",
        el(
            "div",
            "sb-intro",
            el("h1", "", "Icons"),
            el("p", "", "Persephone's own icons. Click one to copy its name; in HTML write <svg data-icon=\"name\"></svg>."),
        ),
        el(
            "section",
            "pk-panel",
            el("header", "pk-panel-header", el("label", "pk-input sb-find", icon("search"), search), count),
            el("div", "pk-panel-body sb-icons", ...tiles),
        ),
    );
}

import { iconData } from "./iconData.js";

export type IconName = keyof typeof iconData;

export const iconNames = Object.keys(iconData) as IconName[];

/** Makes an icon: `button.prepend(icon("save"))`. It has the colour of the text around it. */
export function icon(name: IconName): SVGSVGElement {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("pk-icon");
    draw(svg, name);
    return svg;
}

/** For an option that is the name of an icon or an element. */
export function iconElement(from: IconName | Element): Element {
    return typeof from === "string" ? icon(from) : from;
}

/** Draws the icons that were written in HTML as `<svg data-icon="save"></svg>`. Call it again after adding HTML. */
export function fillIcons(root: ParentNode = document): void {
    for (const svg of root.querySelectorAll<SVGSVGElement>("svg[data-icon]")) {
        if (!svg.firstChild) draw(svg, svg.dataset.icon ?? "");
    }
}

function draw(svg: SVGSVGElement, name: string): void {
    if (!Object.hasOwn(iconData, name)) {
        throw new Error(`There is no icon "${name}". iconNames has all names.`);
    }
    const [viewBox, content] = iconData[name as IconName];
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("fill", "none");
    // The text next to an icon, or the aria-label of its button, says what it means.
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = content;
}

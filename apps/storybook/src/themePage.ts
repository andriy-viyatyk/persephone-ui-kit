import themeCss from "../../../packages/core/src/theme/theme.css?raw";
import { el, panel } from "./dom.js";

interface Variable {
    name: string;
    description: string;
}

/** The --pk-* variables with the comments behind them, in the groups of the stylesheet. */
function readVariables(): { group: string; variables: Variable[] }[] {
    const groups: { group: string; variables: Variable[] }[] = [];
    const own = themeCss.slice(themeCss.lastIndexOf(":root {"));
    for (const line of own.split("\n")) {
        const variable = line.match(/^\s*(--pk-[\w-]+):[^;]*;\s*(?:\/\*\s*(.*?)\s*\*\/)?/);
        const heading = line.match(/^ {4}\/\* (.*?)\.? \*\/$/);
        if (variable) groups.at(-1)?.variables.push({ name: variable[1]!, description: variable[2] ?? "" });
        else if (heading) groups.push({ group: heading[1]!.split(". ")[0]!, variables: [] });
    }
    return groups;
}

export function themePage(): HTMLElement {
    const style = getComputedStyle(document.documentElement);
    return el(
        "div",
        "sb-page",
        el(
            "div",
            "sb-intro",
            el("h1", "", "Theme"),
            el("p", "", "The variables that components are drawn with. All colours come from the theme of Persephone; choose another one above to see it."),
        ),
        ...readVariables().map(({ group, variables }) =>
            panel(
                group,
                el(
                    "div",
                    "sb-variables",
                    ...variables.flatMap(({ name, description }) => [
                        swatch(name),
                        el("code", "", name),
                        el("span", "sb-value", valueOf(style, name)),
                        el("span", "sb-value", description),
                    ]),
                ),
            ),
        ),
    );
}

function swatch(name: string): HTMLElement {
    const element = el("span", "sb-swatch");
    if (/radius/.test(name)) element.style.cssText = `border-radius: var(${name}); background: var(--pk-control-active)`;
    else if (/height|icon|gap|padding/.test(name)) element.style.cssText = `width: 4px; height: var(${name}); background: var(--pk-accent)`;
    else if (/shadow/.test(name)) element.style.cssText = `background: var(--pk-surface-raised); box-shadow: var(${name})`;
    else if (/font|transition/.test(name)) element.style.cssText = "box-shadow: none";
    else element.style.background = `var(${name})`;
    return element;
}

function valueOf(style: CSSStyleDeclaration, name: string): string {
    const value = style.getPropertyValue(name).trim();
    if (/^(color-mix|oklab)/.test(value)) return "made from others";
    return name === "--pk-font" ? value.split(",")[0]! : value;
}

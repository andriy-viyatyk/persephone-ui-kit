import { gridTexts } from "../texts.js";

/** What stands in a filter popover: the built-in filter, or one of the page's own. */
export interface FilterContent {
    readonly element: HTMLElement;
    focus(): void;
    dispose(): void;
}

/** Around every filter: its content, and below it "Clear" and "Apply". */
export function filterFrame(content: readonly Node[], actions: { apply(): void; clear(): void }): { element: HTMLElement; applyButton: HTMLButtonElement } {
    const element = document.createElement("div");
    element.className = "pk-grid-filter";
    const buttons = document.createElement("div");
    buttons.className = "pk-grid-filter-buttons";
    const add = (text: string, name: "clear" | "apply") => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pk-button";
        button.dataset.name = `filter-${name}`;
        button.textContent = text;
        button.addEventListener("click", () => actions[name]());
        buttons.append(button);
        return button;
    };
    add(gridTexts.clearFilter, "clear");
    const applyButton = add(gridTexts.applyFilter, "apply");
    applyButton.dataset.variant = "primary";
    element.append(...content, buttons);
    return { element, applyButton };
}

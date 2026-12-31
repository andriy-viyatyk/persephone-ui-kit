import { icon, Menu, setAttribute, texts } from "@persephone-ui/core";

export interface PresetButton {
    label: string;
    name: string | undefined;
    disabled: boolean;
    /** Switched on or off. Without it, it is a plain button. */
    selected: boolean | undefined;
}

/** The buttons below the days, in one line. Those that have no room are in the menu of the last button, "…". */
export class PresetRow {
    readonly root = document.createElement("div");
    private readonly more = document.createElement("button");
    private readonly menu: Menu;
    private presets: PresetButton[] = [];
    private buttons: HTMLButtonElement[] = [];
    /** So many of them are in the line. */
    private shownCount = 0;
    private readonly sizes = new ResizeObserver(() => this.fit());

    /** `onChoose` gets the place of the preset, and the click, unless it was chosen in the menu. */
    constructor(private readonly onChoose: (index: number, event: Event | undefined) => void) {
        const { root, more, sizes } = this;
        root.className = "pk-calendar-presets";
        more.type = "button";
        more.className = "pk-icon-button";
        more.dataset.size = "small";
        more.title = texts.more;
        more.setAttribute("aria-label", texts.more);
        more.append(icon("more-horiz"));
        more.hidden = true;
        root.append(more);
        this.menu = new Menu({ button: more, items: () => this.menuItems() });
        sizes.observe(root);
    }

    dispose(): void {
        this.sizes.disconnect();
        this.menu.dispose();
    }

    show(presets: PresetButton[]): void {
        const { buttons, more } = this;
        this.presets = presets;
        while (buttons.length > presets.length) buttons.pop()!.remove();
        while (buttons.length < presets.length) {
            const button = this.newButton(buttons.length);
            buttons.push(button);
            more.before(button);
        }
        presets.forEach(({ label, name, disabled, selected }, index) => {
            const button = buttons[index]!;
            button.textContent = label;
            setAttribute(button, "data-name", name);
            button.disabled = disabled;
            setAttribute(button, "aria-pressed", selected === undefined ? undefined : String(selected));
        });
        this.fit();
    }

    private newButton(index: number): HTMLButtonElement {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pk-button";
        button.dataset.size = "small";
        button.addEventListener("click", (event) => this.onChoose(index, event));
        return button;
    }

    private menuItems() {
        return this.presets.slice(this.shownCount).map(({ label, name, disabled, selected }, index) => ({
            label,
            name,
            disabled,
            selected,
            onClick: () => this.onChoose(this.shownCount + index, undefined),
        }));
    }

    private fit(): void {
        const { root, more, buttons, presets, menu } = this;
        this.shownCount = buttons.length;
        if (root.isConnected && root.offsetParent !== null) {
            for (const button of [...buttons, more]) button.hidden = false;
            root.toggleAttribute("data-measuring", true);
            const gap = parseFloat(getComputedStyle(root).columnGap) || 0;
            const widths = buttons.map(widthOf);
            const widthOfMore = widthOf(more);
            root.removeAttribute("data-measuring");

            const room = widthOf(root) + 0.5;
            let needed = widths.reduce((sum, width) => sum + width + gap, -gap);
            if (needed > room) {
                needed += gap + widthOfMore;
                // The first one is always there; alone it is cut off.
                while (this.shownCount > 1 && needed > room) needed -= widths[--this.shownCount]! + gap;
            }
        }
        const { shownCount } = this;
        buttons.forEach((button, index) => (button.hidden = index >= shownCount));
        more.hidden = shownCount === buttons.length;
        // One sees that the chosen one is in there.
        more.toggleAttribute("data-selected", presets.some(({ selected }, index) => selected && index >= shownCount));
        if (more.hidden) menu.close();
    }
}

/** With parts of a pixel, and without the scale of an animation. */
function widthOf(element: HTMLElement): number {
    return parseFloat(getComputedStyle(element).width) || 0;
}

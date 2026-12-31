import { icon } from "../../icons/icon.js";
import { setAttribute, showLabel } from "../../label.js";
import { texts } from "../../texts.js";
import { View } from "../../view.js";
import { Menu } from "../menu/Menu.js";
import { setTooltip } from "../tooltip/tooltip.js";

export interface BreadcrumbProps {
    /** The path of the place where the user is. */
    value?: string | undefined;
    /** The first part. It stands for the empty path. Without it the path begins with its own first part. */
    rootLabel?: string | undefined;
    /** The user has gone to another place. */
    onChange?: ((value: string) => void) | undefined;
    /** What divides the parts of the path, one or several. Without it "/" and "\". */
    separator?: string | string[] | undefined;
    /** A path that is chosen ends with its separator, as a category of a category list does. */
    keepSeparator?: boolean | undefined;
    size?: "small" | undefined;
    disabled?: boolean | undefined;
    /** The element with the label, or the name for a screen reader. */
    label?: HTMLElement | string | undefined;
}

interface Part {
    label: string;
    value: string;
}

/** Where the user is, and the way back to every place above it. */
export class Breadcrumb extends View<BreadcrumbProps> {
    private parts: Part[] = [];
    private places: HTMLElement[] = [];
    /** So many of the first parts have no room; they are in the menu. */
    private hiddenCount = 0;
    private readonly more = document.createElement("span");
    private menu: Menu | undefined;
    private releaseLabel: (() => void) | undefined;
    private readonly sizes = new ResizeObserver(() => this.fit());

    constructor(props: BreadcrumbProps = {}) {
        super(document.createElement("nav"), props);
    }

    /** The path of the place where the user is. */
    get value(): string {
        return this.props.value ?? "";
    }

    /** Goes to the place where the user is, the last part. Shift+Tab leads from there to the parts above it. */
    focus(): void {
        this.root.querySelector<HTMLElement>("[aria-current]")?.focus({ preventScroll: true });
    }

    protected override onMount(): void {
        this.root.className = "pk-breadcrumb";
        const button = partButton(icon("more-horiz"));
        this.more.className = "pk-breadcrumb-place";
        this.more.append(button, icon("chevron-right"));
        this.menu = new Menu({
            button,
            items: () => this.parts.slice(0, this.hiddenCount).map((part) => ({ label: part.label, onClick: () => this.go(part) })),
        });
        this.own(() => this.menu?.dispose());
        this.own(() => this.sizes.disconnect());
        this.own(() => this.releaseLabel?.());
        this.show();
        this.showName();
    }

    protected override onUpdate(changes: Partial<BreadcrumbProps>): void {
        this.show();
        if ("label" in changes) this.showName();
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.root, this.props.label, () => {});
    }

    private show(): void {
        const { rootLabel, separator, keepSeparator, size, disabled } = this.props;
        const { root, more } = this;
        const hadFocus = root.contains(document.activeElement);
        setAttribute(root, "data-size", size);
        setAttribute(root, "aria-disabled", disabled ? "true" : undefined);

        this.parts = pathParts(this.value, separator, keepSeparator ?? false);
        if (rootLabel !== undefined) this.parts.unshift({ label: rootLabel, value: "" });
        this.places = this.parts.map((part, index) => this.placeOf(part, index === this.parts.length - 1));
        const button = more.querySelector("button")!;
        button.title = texts.more;
        button.setAttribute("aria-label", texts.more);
        root.replaceChildren(more, ...this.places);
        for (const part of root.querySelectorAll("button")) part.disabled = disabled ?? false;

        // The part that was clicked isn't a button any more. Tab goes on from here.
        const current = root.querySelector<HTMLElement>("[aria-current]");
        if (hadFocus) current?.focus({ preventScroll: true });

        // Another size of the text changes the last part, another room the whole.
        this.sizes.disconnect();
        this.sizes.observe(root);
        if (current) this.sizes.observe(current);
        this.fit();
    }

    private placeOf(part: Part, isLast: boolean): HTMLElement {
        const place = document.createElement("span");
        place.className = "pk-breadcrumb-place";
        if (!isLast) {
            const button = partButton(part.label);
            button.addEventListener("click", () => this.go(part));
            place.append(button, icon("chevron-right"));
            return place;
        }
        const current = document.createElement("span");
        current.className = "pk-breadcrumb-part";
        current.textContent = part.label;
        current.tabIndex = -1;
        current.setAttribute("aria-current", "location");
        setTooltip(current, () => (current.scrollWidth > current.clientWidth ? part.label : undefined));
        place.append(current);
        return place;
    }

    private go(part: Part): void {
        this.props.value = part.value;
        this.show();
        this.props.onChange?.(part.value);
    }

    /** Hides the first parts until the others have room. The last one is always there; alone it is cut off. */
    private fit(): void {
        const { root, more, places } = this;
        if (!root.isConnected || root.offsetParent === null) return;
        for (const place of [more, ...places]) place.hidden = false;
        root.toggleAttribute("data-measuring", true);
        const widths = places.map(widthOf);
        const widthOfMore = widthOf(more);
        root.removeAttribute("data-measuring");

        let needed = widths.reduce((sum, width) => sum + width, 0);
        root.style.setProperty("--_pk-full", `${Math.ceil(needed)}px`);
        const room = widthOf(root);
        let hidden = 0;
        if (needed > room + 0.5) {
            needed += widthOfMore;
            while (hidden < places.length - 1 && needed > room) needed -= widths[hidden++]!;
        }
        this.hiddenCount = hidden;
        more.hidden = hidden === 0;
        places.forEach((place, index) => (place.hidden = index < hidden));
        if (hidden === 0) this.menu?.close();
    }
}

/** With parts of a pixel, and without the scale of an animation. */
function widthOf(element: HTMLElement): number {
    return parseFloat(getComputedStyle(element).width) || 0;
}

function partButton(content: string | Element): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pk-breadcrumb-part";
    button.append(content);
    return button;
}

/** Every part has the beginning of the path as its value, exactly as it was written. */
function pathParts(path: string, separator: string | string[] | undefined, keepSeparator: boolean): Part[] {
    const separators = separator?.length ? [separator].flat() : ["/", "\\"];
    const parts: Part[] = [];
    let start = 0;
    let at = 0;
    while (at <= path.length) {
        const found = at === path.length ? "" : separators.find((one) => path.startsWith(one, at));
        if (found === undefined) {
            at++;
            continue;
        }
        const after = at + found.length;
        if (at > start) {
            const label = path.slice(start, at);
            // "C:" alone isn't the drive, but the folder that a program is in at the moment.
            const isDrive = !separator?.length && start === 0 && /^[a-z]:$/i.test(label);
            parts.push({ label, value: path.slice(0, keepSeparator || isDrive ? after : at) });
        }
        if (at === path.length) break;
        start = at = after;
    }
    return parts;
}

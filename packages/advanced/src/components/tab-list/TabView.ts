import { Flyout, icon, type IconName, type ItemTooltip, setAttribute, setTooltip, texts, type Tone, tooltipOf } from "@persephone-ui/core";

export interface TabItem {
    /** What tells it from the others. */
    value: string | number;
    label: string;
    /** Written as `data-name`, for tests and agents. */
    name?: string | undefined;
    /** The name of an icon, or an element. */
    icon?: IconName | Element | undefined;
    /** The address of a picture, such as the icon of a web page. Until it is there, or when it fails, `icon` is shown. */
    image?: string | undefined;
    /** Shows a spinner instead of the icon. */
    loading?: boolean | undefined;
    /** A dot at the corner of the icon, also seen in a narrow list. */
    dot?: Tone | undefined;
    /** What the dot means, for a screen reader. */
    dotLabel?: string | undefined;
    /** Between the label and the x, for example the one that turns the sound off. */
    buttons?: TabButton[] | undefined;
    /** Tabs that belong together have the same one; a line joins them. */
    group?: string | number | undefined;
    /** `false`: has no x. */
    closable?: boolean | undefined;
    /** More than the label says, or a function that makes it when it is shown. A label that is cut off is shown as a tooltip anyway. */
    tooltip?: ItemTooltip | undefined;
}

export interface TabButton {
    /** The name of an icon, or an element. */
    icon: IconName | Element;
    /** What a click does. */
    label: string;
    /** Written as `data-name`, for tests and agents. */
    name?: string | undefined;
    onClick: (item: TabItem) => void;
}

/** What a tab shows of the tabs around it. */
export interface TabState {
    isSelected: boolean;
    /** Tab, the key, gets to it. */
    isReachable: boolean;
    isClosable: boolean;
    /** 0 or 1, so that two groups beside each other differ. */
    groupTone: 0 | 1 | undefined;
    /** The tab before it, or after it, is of the same group. */
    isJoinedBefore: boolean;
    isJoinedAfter: boolean;
}

/** After the mouse has left a narrow tab, in ms. */
const CLOSE_DELAY = 100;

/** One tab and the place around it. They stay the same when its item changes. */
export class TabRow {
    readonly tab = document.createElement("div");
    /** Has the icon and the label; the other buttons stand beside it, because a button can't be in another one. */
    readonly name = document.createElement("button");
    /** In a list: the tab grows out of it, above the page. */
    readonly flyout: Flyout | undefined;
    /** What stands in the list or bar. */
    readonly root: HTMLElement;
    protected readonly iconPlace = document.createElement("span");
    protected readonly label = document.createElement("span");

    constructor(hasFlyout: boolean) {
        const { tab, name, iconPlace, label } = this;
        tab.className = "pk-tab";
        name.className = "pk-button pk-tab-name";
        name.type = "button";
        iconPlace.className = "pk-tab-icon";
        label.className = "pk-tab-label";
        name.append(iconPlace, label);
        tab.append(name);
        if (hasFlyout) {
            this.flyout = new Flyout({ content: tab, disabled: true, closeDelay: CLOSE_DELAY });
            this.root = this.flyout.mount();
        } else {
            this.root = document.createElement("div");
            this.root.append(tab);
        }
        this.root.classList.add("pk-tab-row");
    }

    remove(): void {
        this.flyout?.dispose();
        this.root.remove();
    }

    protected get isLabelCutOff(): boolean {
        return !this.root.hasAttribute("data-expanded") && this.label.scrollWidth > this.label.clientWidth;
    }
}

export class TabView extends TabRow {
    private readonly image = document.createElement("img");
    private readonly spinner = document.createElement("span");
    private readonly dot = document.createElement("span");
    private readonly buttons: { element: HTMLButtonElement; icon?: TabButton["icon"] }[] = [];
    private readonly close = iconButton();
    private shownIcon: Element | undefined;
    private iconName: TabItem["icon"];

    constructor(
        public item: TabItem,
        onClose: (item: TabItem) => void,
        hasFlyout: boolean,
    ) {
        super(hasFlyout);
        const { name, image, spinner, dot, close } = this;
        name.setAttribute("role", "tab");
        spinner.className = "pk-spinner";
        dot.className = "pk-dot";
        image.alt = "";
        image.draggable = false; // the tab is what is dragged
        image.referrerPolicy = "no-referrer";
        image.hidden = true;
        image.onload = () => this.showPicture();
        image.onerror = () => this.showPicture();
        close.classList.add("pk-tab-close");
        close.dataset.name = "close-tab";
        close.append(icon("close"));
        close.onclick = () => onClose(this.item);
        setTooltip(name, () => tooltipOf(this.item.tooltip) ?? (this.isLabelCutOff ? this.item.label : undefined));
    }

    show(item: TabItem, state: TabState): void {
        this.item = item;
        const { root, tab, name, label, close } = this;
        if (label.textContent !== item.label) label.textContent = item.label;
        name.setAttribute("aria-selected", String(state.isSelected));
        setAttribute(name, "data-name", item.name);
        name.tabIndex = state.isReachable ? 0 : -1;
        tab.toggleAttribute("data-selected", state.isSelected);

        this.showIcon();
        this.showButtons(item.buttons ?? []);
        if (state.isClosable) {
            close.title = texts.close;
            close.setAttribute("aria-label", `${texts.close}: ${item.label}`);
            if (!close.isConnected) tab.append(close);
        } else close.remove();
        // With Tab, the key, one gets to the buttons of the tab where the keyboard is, and not through those of all.
        for (const button of tab.querySelectorAll<HTMLElement>(".pk-icon-button")) button.tabIndex = name.tabIndex;

        setAttribute(root, "data-group", state.groupTone === undefined ? undefined : String(state.groupTone));
        root.toggleAttribute("data-joined-before", state.isJoinedBefore);
        root.toggleAttribute("data-joined-after", state.isJoinedAfter);
    }

    private showIcon(): void {
        const { item, image, dot, iconPlace } = this;
        if (item.icon !== this.iconName) {
            this.iconName = item.icon;
            this.shownIcon = typeof item.icon === "string" ? icon(item.icon) : item.icon;
        }
        const address = item.image ?? "";
        if ((image.getAttribute("src") ?? "") !== address) {
            if (address) image.src = address;
            else image.removeAttribute("src");
        }
        if (item.dot) dot.dataset.tone = item.dot;
        if (item.dotLabel) dot.setAttribute("role", "img");
        else dot.removeAttribute("role");
        setAttribute(dot, "aria-label", item.dotLabel);
        iconPlace.toggleAttribute("data-dot", item.dot !== undefined);
        this.showPicture();
    }

    private showPicture(): void {
        const { item, image, iconPlace } = this;
        const hasImage = image.hasAttribute("src") && image.complete && image.naturalWidth > 0;
        image.hidden = !hasImage;
        const picture = item.loading ? this.spinner : hasImage ? image : this.shownIcon;
        const parts = [picture, item.dot && this.dot].filter((part) => part instanceof Element);
        const isShown = parts.length === iconPlace.childNodes.length && parts.every((part, i) => part === iconPlace.childNodes[i]);
        if (!isShown) iconPlace.replaceChildren(...parts);
    }

    private showButtons(wanted: TabButton[]): void {
        const { buttons, tab } = this;
        while (buttons.length > wanted.length) buttons.pop()?.element.remove();
        wanted.forEach((button, index) => {
            let shown = buttons[index];
            if (!shown) {
                shown = { element: iconButton() };
                shown.element.onclick = () => this.item.buttons?.[index]?.onClick(this.item);
                buttons.push(shown);
                tab.insertBefore(shown.element, this.close.isConnected ? this.close : null);
            }
            const { element } = shown;
            if (shown.icon !== button.icon) {
                shown.icon = button.icon;
                element.replaceChildren(typeof button.icon === "string" ? icon(button.icon) : button.icon);
            }
            element.title = button.label;
            element.setAttribute("aria-label", button.label);
            setAttribute(element, "data-name", button.name);
        });
    }
}

/** Below the tabs of a list: opens a new one. */
export class AddRow extends TabRow {
    /** Opens the menu with other kinds of tabs. */
    readonly more = iconButton();

    constructor() {
        super(true);
        const { tab, name, iconPlace, more } = this;
        tab.classList.add("pk-tab-add");
        name.dataset.name = "add-tab";
        more.dataset.name = "add-tab-more";
        iconPlace.append(icon("plus"));
        more.append(icon("chevron-down"));
    }

    show(label: string, hasMore: boolean): void {
        this.label.textContent = label;
        this.more.setAttribute("aria-label", texts.more);
        this.more.title = texts.more;
        if (hasMore) this.tab.append(this.more);
        else this.more.remove();
    }
}

export function iconButton(): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pk-icon-button";
    return button;
}

import { icon } from "../../icons/icon.js";
import { setAttribute } from "../../label.js";
import { texts } from "../../texts.js";
import { View } from "../../view.js";
import type { ListBase, ListBaseProps, ListItem } from "../list/ListBase.js";
import { Popover } from "../popover/Popover.js";

export interface SelectBaseProps<Item extends ListItem> {
    /**
     * As for a list. A function is called when the items are needed for the first time: when the list opens, or at once,
     * when there is a value whose label isn't known.
     */
    items?: Item[] | (() => Item[] | Promise<Item[]>) | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
    /** Stands in the field while nothing is selected. */
    placeholder?: string | undefined;
    /** Height of the list at most, in rows. */
    maxRows?: number | undefined;
    size?: "small" | undefined;
    disabled?: boolean | undefined;
    readOnly?: boolean | undefined;
    invalid?: boolean | undefined;
    /** The user can empty the field: with an x while the mouse is on it, or with the Delete key. */
    clearable?: boolean | undefined;
    /** What stands in the list when there are no items. */
    empty?: string | Element | undefined;
}

const MAX_ROWS = 10;

/** What the selects have in common: the items, which may come later, and the list that opens below the field. */
export abstract class SelectBase<Item extends ListItem, Props extends SelectBaseProps<Item>> extends View<Props> {
    protected items: Item[] = [];
    /** Made when it is needed, from `items`. */
    private byValue: Map<Item["value"], Item> | undefined;
    private itemsState: "none" | "loading" | "ready" | "failed" = "none";
    /** Tells items that come late whether they are still wanted. */
    private loadCount = 0;

    protected readonly popover: Popover;
    /** Not a button: the field of a multi-select is one, and with the keyboard there is the Delete key. */
    protected readonly clearButton = document.createElement("span");
    /** The user has chosen a height for the list, so maxRows is no longer the limit. */
    private isResized = false;
    /** Made when it opens, and gone when it closes. */
    protected list: ListBase<Item, ListBaseProps<Item>> | undefined;

    constructor(root: HTMLElement, props: Props) {
        super(root, props);
        this.popover = new Popover({
            content: document.createDocumentFragment(),
            matchWidth: true,
            takesFocus: false,
            onClose: () => this.onClosed(),
            onResize: () => {
                this.isResized = true;
                this.list?.update(this.listProps());
            },
        });
        this.popover.root.classList.add("pk-select-list");
    }

    abstract focus(): void;

    /** A new list, with `listProps` and the value. */
    protected abstract makeList(): ListBase<Item, ListBaseProps<Item>>;

    /** It has opened, or its items have come: while they are loading, there is nothing that could have the focus. */
    protected focusList(): void {}

    /** The value in the field. */
    protected abstract showValue(): void;

    /** There is something that the user can take away. */
    protected abstract get canClear(): boolean;

    protected abstract clear(): void;

    /** There is a value without an item. */
    protected abstract hasUnknownValue(): boolean;

    get isOpen(): boolean {
        return this.popover.isOpen;
    }

    open(): void {
        if (this.isOpen || this.props.disabled) return;
        this.focus(); // it gets the focus back when the list closes
        if (this.itemsState === "none" || this.itemsState === "failed") void this.load();
        this.list = this.makeList();
        this.showContent();
        this.popover.open(this.root);
        this.showOpen();
        this.focusList();
    }

    close(): void {
        this.popover.close();
    }

    protected override onMount(): void {
        this.root.classList.add("pk-input", "pk-select");
        this.clearButton.className = "pk-icon-button pk-select-clear";
        this.clearButton.setAttribute("aria-hidden", "true");
        this.clearButton.append(icon("close"));
        // Nothing for the field around it, which would open, and the focus stays where it is.
        this.listen(this.clearButton, "mousedown", (event) => {
            event.preventDefault();
            event.stopPropagation();
        });
        this.listen(this.clearButton, "click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (!this.isOpen) this.focus();
            if (event.button === 0) this.clear();
        });
        this.listen(this.root, "keydown", (event) => {
            if (event.key !== "Delete" || this.isOpen || event.defaultPrevented || !this.showsClear) return;
            event.preventDefault();
            this.clear();
        });
        this.root.append(icon("chevron-down"));
        this.own(() => this.popover.dispose());
        this.own(() => this.loadCount++);
        this.takeItems();
        this.showState();
        this.showOpen();
    }

    protected override onUpdate(changes: Partial<Props>): void {
        if (this.props.disabled) this.close();
        this.showState();
        if ("items" in changes) this.takeItems();
        else {
            this.list?.update(this.listProps());
            this.showValue();
        }
    }

    protected showState(): void {
        const { size, readOnly } = this.props;
        setAttribute(this.root, "data-size", size);
        this.root.toggleAttribute("data-readonly", readOnly ?? false);
    }

    private get showsClear(): boolean {
        return !this.props.disabled && !this.props.readOnly && this.canClear;
    }

    /** With every change of the value. The CSS shows it only while the mouse is on the field. */
    protected showClear(): void {
        if (this.showsClear) this.root.lastElementChild!.before(this.clearButton);
        else this.clearButton.remove();
    }

    /** On the element that has the focus and the name. */
    protected abstract readonly control: HTMLElement;

    protected showOpen(): void {
        this.root.toggleAttribute("data-open", this.isOpen);
        this.control.setAttribute("aria-expanded", String(this.isOpen));
        this.showValue();
    }

    protected get maxRows(): number {
        return this.props.maxRows ?? MAX_ROWS;
    }

    protected listProps(): ListBaseProps<Item> {
        const { label, size, empty } = this.props;
        return {
            items: this.items,
            loading: this.itemsState === "loading",
            empty: this.itemsState === "failed" ? texts.notLoaded : empty,
            // It is on the page only for a moment, and one should see that there is more.
            scrollbar: "always",
            maxRows: this.isResized ? Math.max(1, this.items.length) : this.maxRows,
            size,
            label,
        };
    }

    /** For a value without an item: nothing while the items are on their way, and then the value itself. */
    protected labelOf(value: Item["value"]): string {
        const item = this.itemOf(value);
        return item?.label ?? (this.itemsState === "loading" ? "" : String(value));
    }

    protected itemOf(value: Item["value"]): Item | undefined {
        this.byValue ??= new Map(this.items.filter((item) => !item.section).map((item) => [item.value, item]));
        return this.byValue.get(value);
    }

    private onClosed(): void {
        this.list?.dispose();
        this.list = undefined;
        this.showOpen();
    }

    // Items

    private takeItems(): void {
        const { items = [] } = this.props;
        this.loadCount++;
        this.items = Array.isArray(items) ? items : [];
        this.itemsState = Array.isArray(items) ? "ready" : "none";
        if (this.itemsState === "none" && (this.isOpen || this.hasUnknownValue())) void this.load();
        else this.showItems();
    }

    private async load(): Promise<void> {
        const source = this.props.items as () => Item[] | Promise<Item[]>;
        const count = ++this.loadCount;
        this.itemsState = "loading";
        this.showItems();
        try {
            const items = await source();
            if (count !== this.loadCount) return;
            this.items = items;
            this.itemsState = "ready";
        } catch (error) {
            if (count !== this.loadCount) return;
            this.itemsState = "failed"; // the next time it opens, it tries again
            reportError(error);
        }
        this.showItems();
    }

    private showItems(): void {
        this.byValue = undefined;
        this.list?.update(this.listProps());
        if (this.isOpen) {
            this.showContent();
            this.focusList();
        }
        this.showValue();
    }

    private showContent(): void {
        const { list } = this;
        if (!list) return;
        const widest = widestRow(this.items, this.hasCheckboxes);
        const { popover } = this;
        if (popover.root.contains(list.root)) popover.root.firstElementChild!.replaceWith(widest); // the list keeps the focus
        else {
            const content = document.createDocumentFragment();
            content.append(widest, list.mount());
            popover.update({ content });
        }
        popover.update({ resizable: this.items.length > this.maxRows ? "limit" : undefined });
    }

    protected abstract readonly hasCheckboxes: boolean;
}

/** An invisible row, as wide as the longest one. */
function widestRow(items: ListItem[], hasCheckbox: boolean): HTMLElement {
    const textOf = ({ label, trailing }: ListItem) => [label, typeof trailing === "string" ? trailing : ""] as const;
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

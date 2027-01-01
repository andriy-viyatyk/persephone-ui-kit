import { isCtrlKey, setAttribute, Tree, type TreeItem, type TreeProps } from "@persephone-ui/core";

export interface MultiTreeProps<Item extends TreeItem> extends TreeProps<Item> {
    /** The values of the selected items. `value` is the one of them that the user went to last, and what the page shows. */
    selected?: Item["value"][] | undefined;
    /** The user has selected or cleared something. Both are in the order of the rows. */
    onSelectedChange?: ((selected: Item["value"][], items: Item[]) => void) | undefined;
}

/** These move the keyboard to another row, and with Shift they select up to there. */
const MOVING = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"]);

/**
 * A tree in which several items can be selected, with Ctrl and Shift, and dragged together, as in a file manager. A click without them goes to
 * an item, as in a `Tree`, and selects only that.
 */
export class MultiTree<Item extends TreeItem = TreeItem, Props extends MultiTreeProps<Item> = MultiTreeProps<Item>> extends Tree<Item, Props> {
    private marked = new Set<Item["value"]>();
    /** Where a selection with Shift begins. */
    private rangeStart: Item["value"] | null = null;

    constructor(props: MultiTreeProps<Item> = {}) {
        super(props);
        this.readSelected();
    }

    /** The values of the selected items, also of those that a search hides. */
    get selected(): Item["value"][] {
        return [...this.marked];
    }

    /** The selected items that the user sees: what a menu is for. */
    get selectedItems(): Item[] {
        return this.shown.filter((item) => !item.section && this.marked.has(item.value));
    }

    /**
     * What a key of the page is for, such as Delete: the selected items that the user sees, or, when the arrow keys have gone to another one, which has
     * the outline then, only that.
     */
    get keyItems(): Item[] {
        const { keyItem } = this;
        return keyItem && !this.marked.has(keyItem.value) ? [keyItem] : this.selectedItems;
    }

    /** Selects all that can be seen. */
    selectAll(): void {
        this.selectOnly(this.usableBetween(0, this.shown.length - 1));
    }

    protected override onMount(): void {
        this.readSelected();
        super.onMount();
        const { root } = this;
        root.querySelector("[role=tree]")!.setAttribute("aria-multiselectable", "true");
        this.listen(root, "keydown", (event) => {
            // In a search field it is for the text.
            if (!isCtrlKey(event, "a") || event.defaultPrevented || event.target instanceof HTMLInputElement) return;
            event.preventDefault();
            this.selectAll();
        });
        // Before the menu asks for its items: it is for the row under the mouse, or, on a selected one, for all selected.
        const beforeMenu = (event: Event) => {
            const item = this.itemOf(event);
            if (!item || item.section || item.disabled || this.marked.has(item.value)) return;
            this.activate(this.indexOf(item.value));
            this.goTo(item);
        };
        root.addEventListener("contextmenu", beforeMenu, true);
        this.own(() => root.removeEventListener("contextmenu", beforeMenu, true));
    }

    /** Before it is mounted, the page may change its options. */
    private readSelected(): void {
        const { value, selected } = this.props;
        this.marked = new Set(selected ?? (value == null ? [] : [value]));
        this.rangeStart = value ?? null;
    }

    protected override onUpdate(changes: Partial<Props>): void {
        if (changes.selected) this.marked = new Set(changes.selected);
        // The page has gone to another item.
        else if (!(this.isGiven("selected") && this.props.selected) && "value" in changes && !(changes.value != null && this.marked.has(changes.value))) {
            this.marked = new Set(changes.value == null ? [] : [changes.value]);
            this.props.selected = this.selected;
        }
        if (changes.value != null) this.rangeStart = changes.value;
        super.onUpdate(changes);
    }

    protected override showItem(row: HTMLElement, item: Item): void {
        super.showItem(row, item);
        setAttribute(row, "aria-selected", item.section ? undefined : String(this.marked.has(item.value)));
    }

    // Selecting

    protected override isSelectedAt(index: number): boolean {
        const item = this.shown[index];
        return item !== undefined && this.marked.has(item.value);
    }

    protected override pick(index: number, event: MouseEvent | KeyboardEvent): void {
        const item = this.shown[index]!;
        if (event.shiftKey) this.selectUpTo(index);
        // The arrows only move, so Space is the key that adds a row.
        else if (event.ctrlKey || event.metaKey || event instanceof KeyboardEvent) {
            this.rangeStart = item.value;
            const marked = new Set(this.marked);
            if (!marked.delete(item.value)) marked.add(item.value);
            this.setMarked(marked);
        } else {
            this.goTo(item);
            super.pick(index, event);
        }
    }

    protected override enter(index: number, event: MouseEvent | KeyboardEvent): void {
        this.goTo(this.shown[index]!);
        super.enter(index, event);
    }

    protected override handleKey(event: KeyboardEvent): boolean {
        const before = this.active;
        const isKnown = super.handleKey(event);
        const item = this.shown[this.active];
        if (this.active === before || !item) return isKnown;
        if (!event.shiftKey || !MOVING.has(event.key)) this.rangeStart = item.value;
        else {
            if (this.indexOf(this.rangeStart) < 0) this.rangeStart = this.shown[before]?.value ?? item.value;
            this.selectUpTo(this.active);
        }
        return isKnown;
    }

    /** Only this one is selected. */
    protected goTo(item: Item): void {
        this.rangeStart = item.value;
        this.selectOnly([item]);
    }

    /** From where the user was last to this row. */
    protected selectUpTo(index: number): void {
        const start = this.indexOf(this.rangeStart);
        const from = start < 0 ? index : start;
        this.selectOnly(this.usableBetween(Math.min(from, index), Math.max(from, index)));
    }

    private usableBetween(first: number, last: number): Item[] {
        return this.shown.filter((_, index) => index >= first && index <= last && this.isUsable(index));
    }

    private selectOnly(items: Item[]): void {
        this.setMarked(new Set(items.map(({ value }) => value)));
    }

    private setMarked(marked: Set<Item["value"]>): void {
        if (marked.size === this.marked.size && [...marked].every((value) => this.marked.has(value))) return;
        const items = this.shown.filter((item) => !item.section && marked.has(item.value));
        const seen = new Set(items.map(({ value }) => value));
        this.marked = new Set([...[...marked].filter((value) => !seen.has(value)), ...seen]);
        this.props.selected = this.selected;
        this.redraw();
        this.props.onSelectedChange?.(this.selected, items);
    }

    /** What lies in a closed branch isn't selected: nobody would see that it is deleted or moved too. */
    protected override expandedChanged(): void {
        super.expandedChanged();
        if (this.words.length > 0) return;
        const seen = new Set(this.shown.map(({ value }) => value));
        this.setMarked(new Set(this.selected.filter((value) => seen.has(value) || !this.itemWith(value))));
    }

    // Dragging

    /** All selected ones when it is one of them. An item in a branch that is dragged goes along anyway. */
    protected override draggedWith(item: Item): Item[] {
        if (!this.marked.has(item.value)) return [item];
        const { draggable } = this.props;
        const all = this.selectedItems.filter((one) => !one.disabled && (typeof draggable !== "function" || draggable(one)));
        return all.filter((one) => !all.some((branch) => branch !== one && this.isIn(one, branch)));
    }
}

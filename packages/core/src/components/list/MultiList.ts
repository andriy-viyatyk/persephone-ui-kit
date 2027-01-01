import { texts } from "../../texts.js";
import { ListBase, type ListBaseProps, type ListItem } from "./ListBase.js";

export interface MultiListItem extends ListItem {
    /** Its checkbox can't be changed. The item isn't pale, and can be dragged. */
    locked?: boolean | undefined;
}

export interface MultiListProps<Item extends MultiListItem> extends ListBaseProps<Item> {
    /** The values of the selected items. */
    value?: Item["value"][] | undefined;
    /** The user has selected or cleared something. Both are in the order of the items. */
    onChange?: ((value: Item["value"][], items: Item[]) => void) | undefined;
    /** Has a checkbox for all items above the rows, or, while searching, for all that are found. */
    selectAll?: boolean | undefined;
    /** The user sees what is selected, but can't change it. */
    readOnly?: boolean | undefined;
}

/** Items below each other with a checkbox each. */
export class MultiList<Item extends MultiListItem = MultiListItem> extends ListBase<Item, MultiListProps<Item>> {
    private selected = new Set(this.props.value);
    /** The last one that was clicked: a click with Shift goes from there. */
    private rangeStart: Item["value"] | null = null;
    private readonly all = document.createElement("label");
    private readonly allBox = checkbox();
    private readonly allText = document.createElement("span");
    private readonly count = document.createElement("span");

    constructor(props: MultiListProps<Item> = {}) {
        super(props);
    }

    /** The values of the selected items. */
    get value(): Item["value"][] {
        return [...(this.props.value ?? [])];
    }

    protected override onMount(): void {
        const { all, allBox, allText, count } = this;
        this.selected = new Set(this.props.value);
        all.className = "pk-list-all";
        allText.className = "pk-list-label";
        count.className = "pk-list-trailing";
        all.append(allBox, allText, count);
        super.onMount();
        this.root.querySelector("[role=listbox]")!.setAttribute("aria-multiselectable", "true");
        this.listen(allBox, "change", () => {
            for (let index = 0; index < this.shown.length; index++) this.set(index, allBox.checked);
            this.changed();
        });
    }

    protected override onUpdate(changes: Partial<MultiListProps<Item>>): void {
        if ("value" in changes) this.selected = new Set(this.props.value);
        super.onUpdate(changes);
    }

    protected override showState(): void {
        super.showState();
        this.root.toggleAttribute("data-readonly", this.props.readOnly ?? false);
        this.showAll();
    }

    protected override showItem(row: HTMLElement, item: Item): void {
        let box = row.querySelector<HTMLInputElement>(":scope > .pk-checkbox");
        if (item.section) {
            box?.remove();
            row.removeAttribute("aria-checked");
            return;
        }
        if (!box) {
            // Only a picture: the row is what one clicks, and what a screen reader reads.
            box = checkbox();
            box.tabIndex = -1;
            box.setAttribute("aria-hidden", "true");
        }
        if (row.firstChild !== box) row.prepend(box);
        box.checked = this.selected.has(item.value);
        box.disabled = item.locked ?? false;
        row.setAttribute("aria-checked", String(box.checked));
    }

    protected override isSelectedAt(index: number): boolean {
        const item = this.shown[index];
        return item !== undefined && this.selected.has(item.value);
    }

    protected override pick(index: number, { shiftKey }: MouseEvent | KeyboardEvent): void {
        if (this.props.readOnly) return;
        const { value, locked } = this.shown[index]!;
        if (locked) return;
        const isOn = !this.selected.has(value);
        const start = shiftKey ? this.indexOf(this.rangeStart) : -1;
        const from = start < 0 ? index : start;
        for (let at = Math.min(from, index); at <= Math.max(from, index); at++) this.set(at, isOn);
        this.rangeStart = value;
        this.changed();
    }

    private set(index: number, isOn: boolean): void {
        if (!this.isUsable(index)) return;
        const { value, locked } = this.shown[index]!;
        if (locked) return;
        if (isOn) this.selected.add(value);
        else this.selected.delete(value);
    }

    private changed(): void {
        const items = (this.props.items ?? []).filter((item) => !item.section && this.selected.has(item.value));
        // A value without an item stays: maybe the items are only a part of all.
        const known = new Set(items.map((item) => item.value));
        const value = [...[...this.selected].filter((other) => !known.has(other)), ...known];
        this.props.value = value;
        this.redraw();
        this.showAll();
        this.props.onChange?.([...value], items);
    }

    private showAll(): void {
        const { selectAll, readOnly, loading, items = [] } = this.props;
        if (!selectAll) {
            this.all.remove();
            return;
        }
        this.head.append(this.all);
        const usable = this.shown.filter((_, index) => this.isUsable(index));
        const onCount = usable.filter((item) => this.selected.has(item.value)).length;
        this.allBox.checked = onCount > 0 && onCount === usable.length;
        this.allBox.indeterminate = onCount > 0 && onCount < usable.length;
        this.allBox.disabled = readOnly || loading || usable.length === 0;
        this.allText.textContent = this.words.length > 0 ? texts.selectFound : texts.selectAll;

        const all = items.filter((item) => !item.section);
        const selected = all.filter((item) => this.selected.has(item.value)).length;
        this.count.textContent =
            selected > 0 ? texts.countOfAll.replace("{count}", String(selected)).replace("{all}", String(all.length)) : "";
    }
}

function checkbox(): HTMLInputElement {
    const box = document.createElement("input");
    box.type = "checkbox";
    box.className = "pk-checkbox";
    return box;
}

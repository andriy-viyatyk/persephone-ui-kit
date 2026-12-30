import { setAttribute } from "../../label.js";
import { ListBase, type ListBaseProps, type ListItem } from "./ListBase.js";

export interface ListProps<Item extends ListItem> extends ListBaseProps<Item> {
    /** The value of the selected item. */
    value?: Item["value"] | null | undefined;
    /** The user has selected another item. */
    onChange?: ((value: Item["value"], item: Item) => void) | undefined;
    /** A double click, or Enter. */
    onOpen?: ((item: Item) => void) | undefined;
    /** `false`: the user can't select, and one click opens. */
    selectable?: boolean | undefined;
}

/** Items below each other, of which one can be selected. */
export class List<Item extends ListItem = ListItem> extends ListBase<Item, ListProps<Item>> {
    constructor(props: ListProps<Item> = {}) {
        super(props);
    }

    /** The value of the selected item, or `null`. */
    get value(): Item["value"] | null {
        return this.props.value ?? null;
    }

    protected override onMount(): void {
        super.onMount();
        this.listen(this.root, "dblclick", (event) => {
            const item = this.itemAt(event);
            if (item && this.props.selectable !== false) this.props.onOpen?.(item);
        });
    }

    protected override showChoice(row: HTMLElement, item: Item): void {
        setAttribute(row, "aria-selected", item.section ? undefined : String(item.value === this.value));
    }

    /** The keyboard goes on from the selected item. */
    protected override startIndex(): number {
        return this.indexOf(this.value);
    }

    protected override pick(index: number): void {
        if (this.props.selectable === false) this.props.onOpen?.(this.shown[index]!);
        else this.select(index);
    }

    protected override enter(index: number): void {
        const item = this.shown[index]!;
        this.select(index);
        this.props.onOpen?.(item);
    }

    private select(index: number): void {
        const item = this.shown[index]!;
        if (this.props.selectable === false || item.value === this.value) return;
        const before = this.indexOf(this.value);
        this.props.value = item.value;
        this.redraw({ rows: [before, index].filter((row) => row >= 0) });
        this.props.onChange?.(item.value, item);
    }
}

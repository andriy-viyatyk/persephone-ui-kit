import { setAttribute } from "../../label.js";
import { ListBase, type ListBaseProps, type ListItem } from "./ListBase.js";

export interface ListProps<Item extends ListItem> extends ListBaseProps<Item> {
    /** The value of the selected item. */
    value?: Item["value"] | null | undefined;
    /** The user has selected another item. */
    onChange?: ((value: Item["value"], item: Item) => void) | undefined;
    /** A double click, or Enter. */
    onOpenItem?: ((item: Item) => void) | undefined;
    /** `false`: the user can't select, and one click opens. */
    selectable?: boolean | undefined;
}

/** Items below each other, of which one can be selected. */
export class List<Item extends ListItem = ListItem, Props extends ListProps<Item> = ListProps<Item>> extends ListBase<
    Item,
    Props
> {
    /** The value belongs to no row yet, for example because its items are still being loaded. */
    protected isAwaited = false;

    constructor(props: ListProps<Item> = {}) {
        super(props as Props);
    }

    /** The value of the selected item, or `null`. */
    get value(): Item["value"] | null {
        return this.props.value ?? null;
    }

    protected override onMount(): void {
        super.onMount();
        this.listen(this.root, "dblclick", (event) => {
            const item = this.itemAt(event);
            if (item && this.props.selectable !== false) this.openItem(item);
        });
        // Who scrolls or presses something is somewhere else by now, and isn't taken away from there.
        const stay = () => (this.isAwaited = false);
        for (const type of ["wheel", "pointerdown"]) {
            this.root.addEventListener(type, stay, { passive: true });
            this.own(() => this.root.removeEventListener(type, stay));
        }
    }

    protected override onUpdate(changes: Partial<Props>): void {
        const goes = this.goesToValue(changes);
        super.onUpdate(changes);
        if (goes) this.goToStart();
    }

    /** Another value, or its row may have come. */
    protected goesToValue(changes: Partial<Props>): boolean {
        return "value" in changes || this.isAwaited;
    }

    protected override goToStart(): void {
        super.goToStart();
        this.isAwaited = this.value !== null && this.startIndex() < 0;
    }

    protected override activate(index: number): void {
        this.isAwaited = false;
        super.activate(index);
    }

    /** Its row has come because the user searches or opens something: they see it, or are somewhere else. */
    protected override showRows(): void {
        super.showRows();
        if (this.isAwaited && this.startIndex() >= 0) this.isAwaited = false;
    }

    protected override showItem(row: HTMLElement, item: Item): void {
        setAttribute(row, "aria-selected", item.section ? undefined : String(item.value === this.value));
    }

    protected override isSelectedAt(index: number): boolean {
        return this.shown[index]?.value === this.value;
    }

    /** The keyboard goes on from the selected item. */
    protected override startIndex(): number {
        return this.indexOf(this.value);
    }

    protected override pick(index: number, _event?: MouseEvent | KeyboardEvent): void {
        if (this.props.selectable === false) this.openItem(this.shown[index]!);
        else this.select(index);
    }

    protected override enter(index: number, _event?: MouseEvent | KeyboardEvent): void {
        const item = this.shown[index]!;
        this.select(index);
        this.openItem(item);
    }

    protected openItem(item: Item): void {
        this.props.onOpenItem?.(item);
    }

    protected select(index: number): void {
        const item = this.shown[index]!;
        if (this.props.selectable === false || item.value === this.value) return;
        const before = this.indexOf(this.value);
        this.props.value = item.value;
        this.redraw({ rows: [before, index].filter((row) => row >= 0) });
        this.props.onChange?.(item.value, item);
    }
}

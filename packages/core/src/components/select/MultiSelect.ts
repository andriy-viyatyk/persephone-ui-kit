import { setAttribute, showLabel } from "../../label.js";
import type { ListBase, ListBaseProps, ListItem } from "../list/ListBase.js";
import { MultiList } from "../list/MultiList.js";
import { setTooltip } from "../tooltip/tooltip.js";
import { SelectBase, type SelectBaseProps } from "./SelectBase.js";

export interface MultiSelectProps<Item extends ListItem> extends SelectBaseProps<Item> {
    /** The values of the selected items. */
    value?: Item["value"][] | undefined;
    /** After every change, while the list is open. Both are in the order of the items. */
    onChange?: ((value: Item["value"][], items: Item[]) => void) | undefined;
    /** Has a checkbox for all items above the list. */
    selectAll?: boolean | undefined;
    /** The text in the field. Without it these are the labels. */
    format?: ((items: Item[]) => string) | undefined;
}

/** More labels don't fit into any field. */
const MAX_LABELS = 50;

let lastId = 0;

/** A field with a list below it, in which every item has a checkbox. */
export class MultiSelect<Item extends ListItem = ListItem> extends SelectBase<Item, MultiSelectProps<Item>> {
    protected override readonly control: HTMLButtonElement;
    protected override readonly hasCheckboxes = true;
    private readonly text = document.createElement("span");
    private readonly count = document.createElement("span");
    private releaseLabel: (() => void) | undefined;

    constructor(props: MultiSelectProps<Item> = {}) {
        const button = document.createElement("button");
        super(button, props);
        this.control = button;
    }

    /** The values of the selected items. */
    get value(): Item["value"][] {
        return [...(this.props.value ?? [])];
    }

    focus(): void {
        this.control.focus({ preventScroll: true });
    }

    protected override focusList(): void {
        if (document.activeElement === this.control) this.list?.focus();
    }

    protected override onMount(): void {
        const { root, control: button, text, count } = this;
        button.type = "button";
        button.setAttribute("aria-haspopup", "dialog");
        text.className = "pk-select-text";
        text.id = `pk-select-text-${++lastId}`;
        button.setAttribute("aria-describedby", text.id); // the name is the label
        count.className = "pk-tag";
        root.append(text);
        this.listen(button, "click", () => {
            if (this.isOpen) this.close();
            else this.open();
        });
        this.listen(button, "keydown", (event) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            this.open();
        });
        this.own(() => this.releaseLabel?.());
        setTooltip(root, () => (text.scrollWidth > text.clientWidth ? text.textContent : undefined));
        super.onMount();
        this.showName();
    }

    protected override onUpdate(changes: Partial<MultiSelectProps<Item>>): void {
        super.onUpdate(changes);
        if ("label" in changes) this.showName();
    }

    protected override makeList(): ListBase<Item, ListBaseProps<Item>> {
        return new MultiList<Item>({
            ...this.listProps(),
            onChange: (value, items) => {
                this.props.value = value;
                this.showValue();
                this.props.onChange?.(value, items);
            },
        });
    }

    protected override listProps(): ListBaseProps<Item> {
        const base = super.listProps();
        const { selectAll, readOnly } = this.props;
        const props = { ...base, value: this.value, selectAll, readOnly, search: this.items.length > this.maxRows };
        return props;
    }

    /** Disabled items stay as they are, as with "Select all". */
    private get lockedItems(): Item[] {
        return this.value.map((value) => this.itemOf(value)).filter((item) => item?.disabled === true) as Item[];
    }

    protected override get canClear(): boolean {
        return this.props.clearable !== false && this.value.length > this.lockedItems.length;
    }

    protected override clear(): void {
        const items = this.lockedItems;
        const value = items.map((item) => item.value);
        this.props.value = value;
        this.list?.update(this.listProps());
        this.showValue();
        this.props.onChange?.([...value], items);
    }

    protected override hasUnknownValue(): boolean {
        return this.value.some((value) => !this.itemOf(value));
    }

    protected override showState(): void {
        super.showState();
        const { disabled, invalid } = this.props;
        this.control.disabled = disabled ?? false;
        setAttribute(this.control, "aria-invalid", invalid ? "true" : undefined);
    }

    protected override showValue(): void {
        const { value, text, count } = this;
        const { format, placeholder = "" } = this.props;
        let shown = "";
        if (value.length > 0) {
            shown = format
                ? format(value.map((one) => this.itemOf(one)).filter((item) => item !== undefined))
                : value.slice(0, MAX_LABELS).map((one) => this.labelOf(one)).filter(Boolean).join(", ");
        }
        text.textContent = shown || placeholder;
        text.toggleAttribute("data-empty", shown === "");
        count.textContent = String(value.length);
        if (value.length > 1 && !format) text.after(count);
        else count.remove();
        this.showClear();
    }

    private showName(): void {
        const { label } = this.props;
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.control, label, () => this.focus());
        this.popover.update({ label: label instanceof HTMLElement ? (label.textContent ?? "") : label });
    }
}

import { icon } from "../../icons/icon.js";
import { setAttribute, showLabel } from "../../label.js";
import { List } from "../list/List.js";
import type { ListBase, ListBaseProps, ListItem } from "../list/ListBase.js";
import { setTooltip } from "../tooltip/tooltip.js";
import { SelectBase, type SelectBaseProps } from "./SelectBase.js";

export interface SelectProps<Item extends ListItem> extends SelectBaseProps<Item> {
    /** The value of the selected item. */
    value?: Item["value"] | null | undefined;
    /** The user has selected another item, or, with `clearable`, none: `null` and `undefined`. */
    onChange?: ((value: Item["value"] | null, item: Item | undefined) => void) | undefined;
}

/** A field with a list below it, of which one item is selected. Typing in the field searches in the list. */
export class Select<Item extends ListItem = ListItem> extends SelectBase<Item, SelectProps<Item>> {
    protected override readonly control = document.createElement("input");
    protected override readonly hasCheckboxes = false;
    private readonly iconPlace = document.createElement("span");
    private releaseLabel: (() => void) | undefined;

    constructor(props: SelectProps<Item> = {}) {
        super(document.createElement("div"), props);
    }

    /** The value of the selected item, or `null`. */
    get value(): Item["value"] | null {
        return this.props.value ?? null;
    }

    focus(): void {
        this.control.focus({ preventScroll: true });
    }

    protected override onMount(): void {
        const { root, control: input, iconPlace, popover } = this;
        iconPlace.className = "pk-select-icon";
        input.type = "text";
        input.autocomplete = "off";
        input.spellcheck = false;
        input.setAttribute("role", "combobox");
        input.setAttribute("aria-autocomplete", "list");
        input.setAttribute("aria-haspopup", "listbox");
        root.append(input);
        popover.root.removeAttribute("role"); // the list in it has one

        this.listen(root, "mousedown", (event) => this.onPress(event));
        this.listen(input, "keydown", (event) => this.onKeyDown(event));
        this.listen(input, "input", (event) => this.onInput(event));
        this.listen(input, "blur", () => {
            // Not when the whole window has lost the focus.
            if (document.activeElement !== input) popover.closeByPress();
        });
        // A press in the list leaves the focus in the field, so that one can go on typing.
        this.listen(popover.root, "mousedown", (event) => event.preventDefault());
        this.own(() => this.releaseLabel?.());
        setTooltip(root, () => {
            const item = this.value === null ? undefined : this.itemOf(this.value);
            const tooltip = typeof item?.tooltip === "function" ? item.tooltip() : item?.tooltip;
            return tooltip ?? (input.scrollWidth > input.clientWidth ? input.value : undefined);
        });
        super.onMount();
        this.showName();
    }

    protected override onUpdate(changes: Partial<SelectProps<Item>>): void {
        super.onUpdate(changes);
        if ("label" in changes) this.showName();
    }

    override open(): void {
        if (!this.props.readOnly) super.open();
    }

    protected override makeList(): ListBase<Item, ListBaseProps<Item>> {
        this.control.value = ""; // now it is for the search
        return new List<Item>({
            ...this.listProps(),
            search: this.control,
            selectable: false,
            onOpen: (item) => this.choose(item),
        });
    }

    protected override listProps(): ListBaseProps<Item> {
        const props: ListBaseProps<Item> & { value: Item["value"] | null } = { ...super.listProps(), value: this.value };
        return props;
    }

    protected override get canClear(): boolean {
        return this.props.clearable === true && this.value !== null;
    }

    protected override clear(): void {
        this.close();
        this.props.value = null;
        this.showValue();
        this.props.onChange?.(null, undefined);
    }

    protected override hasUnknownValue(): boolean {
        return this.value !== null && !this.itemOf(this.value);
    }

    protected override showState(): void {
        super.showState();
        const { disabled, readOnly, invalid } = this.props;
        this.control.disabled = disabled ?? false;
        this.control.readOnly = readOnly ?? false;
        setAttribute(this.control, "aria-invalid", invalid ? "true" : undefined);
    }

    /** While the list is open, the field is for the search, and the selected label is the placeholder. */
    protected override showValue(): void {
        const { control: input, value, isOpen } = this;
        const label = value === null ? "" : this.labelOf(value);
        const placeholder = this.props.placeholder ?? "";
        if (!isOpen) input.value = label;
        input.placeholder = isOpen ? label || placeholder : placeholder;

        const own = value === null ? undefined : this.itemOf(value)?.icon;
        const shown = own && isOpen ? "search" : own;
        if (shown) {
            this.iconPlace.replaceChildren(typeof shown === "string" ? icon(shown) : shown);
            input.before(this.iconPlace);
        } else this.iconPlace.remove();
        this.showClear();
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.control, this.props.label, () => this.focus());
    }

    private choose(item: Item): void {
        this.close();
        if (item.value === this.value) return;
        this.props.value = item.value;
        this.showValue();
        this.props.onChange?.(item.value, item);
    }

    /** As a native select it opens when the button goes down. A click on the label only gives it the focus. */
    private onPress(event: MouseEvent): void {
        const { control: input } = this;
        if (event.button !== 0 || this.props.disabled) return;
        const isInText = event.target === input;
        if (!isInText) event.preventDefault(); // the focus stays in the input
        if (!this.isOpen) {
            this.focus();
            this.open();
        } else if (!isInText || input.value === "") this.close();
    }

    /** While it is open, the list listens to the field. */
    private onKeyDown(event: KeyboardEvent): void {
        if (this.isOpen || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey) return;
        if (this.props.readOnly || !["ArrowDown", "ArrowUp", " "].includes(event.key)) return;
        event.preventDefault();
        this.open();
    }

    /** Typed or pasted while closed: it opens, with the search for that instead of the label. */
    private onInput(event: Event): void {
        if (this.isOpen) return;
        const typed = event instanceof InputEvent ? (event.data ?? "") : "";
        this.open();
        this.control.value = typed;
        this.control.dispatchEvent(new Event("input")); // for the list, which wasn't there yet
    }
}

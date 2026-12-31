import { icon, type IconName } from "../../icons/icon.js";
import { setAttribute, showLabel } from "../../label.js";
import { View } from "../../view.js";

export interface Segment<Value extends string = string> {
    /** What tells it from the others. */
    value: Value;
    /** Without it only the icon is shown, and `tooltip` says what it means. */
    label?: string | undefined;
    /** The name of an icon, or an element. */
    icon?: IconName | Element | undefined;
    tooltip?: string | undefined;
    disabled?: boolean | undefined;
}

export interface SegmentedControlProps<Value extends string = string> {
    items?: Segment<Value>[] | undefined;
    value?: Value | null | undefined;
    /** The user has chosen another one. */
    onChange?: ((value: Value, event: Event) => void) | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
    size?: "small" | undefined;
    disabled?: boolean | undefined;
}

let lastId = 0;

/** The same as the HTML with `pk-segments`, made by script: the radio buttons get a name that no others on the page have. */
export class SegmentedControl<Value extends string = string> extends View<SegmentedControlProps<Value>> {
    private readonly name = `pk-segments-${++lastId}`;
    private radios: HTMLInputElement[] = [];
    private releaseLabel: (() => void) | undefined;

    constructor(props: SegmentedControlProps<Value> = {}) {
        super(document.createElement("div"), props);
    }

    /** The chosen one, or `null`. */
    get value(): Value | null {
        return this.props.value ?? null;
    }

    /** Goes to the chosen one, or to the first. */
    focus(): void {
        const usable = this.radios.filter((radio) => !radio.disabled);
        (usable.find((radio) => radio.checked) ?? usable[0])?.focus({ preventScroll: true });
    }

    protected override onMount(): void {
        const { root } = this;
        root.className = "pk-segments";
        root.setAttribute("role", "radiogroup");
        this.own(() => this.releaseLabel?.());
        this.onUpdate(this.props);
    }

    protected override onUpdate(changes: Partial<SegmentedControlProps<Value>>): void {
        const { root, props } = this;
        setAttribute(root, "data-size", props.size);
        if ("label" in changes) {
            this.releaseLabel?.();
            this.releaseLabel = showLabel(root, props.label, () => this.focus());
        }
        const hadFocus = root.contains(document.activeElement);
        if ("items" in changes) this.draw();
        this.showState();
        if (hadFocus && !root.contains(document.activeElement)) this.focus();
    }

    private draw(): void {
        const { root, props, name } = this;
        this.radios = [];
        root.replaceChildren(
            ...(props.items ?? []).map((item) => {
                const segment = document.createElement("label");
                const radio = document.createElement("input");
                radio.type = "radio";
                radio.name = name;
                radio.value = item.value;
                radio.addEventListener("change", (event) => {
                    this.props.value = item.value;
                    this.props.onChange?.(item.value, event);
                });
                this.radios.push(radio);
                segment.append(radio);
                if (item.icon) segment.append(typeof item.icon === "string" ? icon(item.icon) : item.icon);
                if (item.label) segment.append(item.label);
                else setAttribute(radio, "aria-label", item.tooltip);
                if (item.tooltip) segment.title = item.tooltip;
                return segment;
            }),
        );
    }

    private showState(): void {
        const { items = [], disabled } = this.props;
        this.radios.forEach((radio, index) => {
            radio.checked = radio.value === this.value;
            radio.disabled = Boolean(disabled || items[index]?.disabled);
        });
    }
}

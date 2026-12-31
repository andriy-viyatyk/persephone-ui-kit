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

interface Drawn<Value extends string> {
    element: HTMLElement;
    radio: HTMLInputElement;
    item: Segment<Value>;
}

let lastId = 0;

/** The same as the HTML with `pk-segments`, made by script: the radio buttons get a name that no others on the page have. */
export class SegmentedControl<Value extends string = string> extends View<SegmentedControlProps<Value>> {
    private readonly name = `pk-segments-${++lastId}`;
    /** In the order of the items. */
    private drawn: Drawn<Value>[] = [];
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
        const usable = this.drawn.map(({ radio }) => radio).filter((radio) => !radio.disabled);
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
        // The arrow keys go on from the chosen one. Without another value it stays: the mouse may just be pressing a segment.
        const isElsewhere = "value" in changes && this.value !== null;
        if (hadFocus && (isElsewhere || !root.contains(document.activeElement))) this.focus();
    }

    /** Segments that are still there stay the same elements: one that the mouse is just pressing would lose the click. */
    private draw(): void {
        const { root } = this;
        const old = [...this.drawn];
        this.drawn = (this.props.items ?? []).map((item) => {
            const at = old.findIndex((drawn) => drawn.item.value === item.value);
            const [known] = at < 0 ? [] : old.splice(at, 1);
            const drawn = known ?? this.newSegment(item);
            if (!known || !looksSame(known.item, item)) showSegment(drawn, item);
            drawn.item = item;
            return drawn;
        });
        for (const { element } of old) element.remove();
        let next = root.firstElementChild;
        for (const { element } of this.drawn) {
            if (element === next) next = next.nextElementSibling;
            else root.insertBefore(element, next);
        }
    }

    private newSegment(item: Segment<Value>): Drawn<Value> {
        const element = document.createElement("label");
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = this.name;
        radio.value = item.value;
        radio.addEventListener("change", (event) => {
            this.props.value = item.value;
            this.props.onChange?.(item.value, event);
        });
        element.append(radio);
        return { element, radio, item };
    }

    private showState(): void {
        const { disabled } = this.props;
        for (const { radio, item } of this.drawn) {
            radio.checked = item.value === this.value;
            radio.disabled = Boolean(disabled || item.disabled);
        }
    }
}

function looksSame(a: Segment, b: Segment): boolean {
    return a.label === b.label && a.icon === b.icon && a.tooltip === b.tooltip;
}

function showSegment({ element, radio }: Drawn<string>, { label, icon: own, tooltip }: Segment): void {
    while (radio.nextSibling) radio.nextSibling.remove();
    if (own) element.append(typeof own === "string" ? icon(own) : own);
    if (label) element.append(label);
    setAttribute(radio, "aria-label", label ? undefined : tooltip);
    setAttribute(element, "title", tooltip || undefined);
}

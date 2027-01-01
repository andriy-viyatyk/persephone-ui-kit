import { icon, type IconName } from "../../icons/icon.js";
import { setAttribute } from "../../label.js";
import { View } from "../../view.js";
import { setTooltip, tooltipOf, type ItemTooltip } from "../tooltip/tooltip.js";

export interface StackPanel {
    /** What tells it from the others. */
    value: string;
    /** Its title. */
    label: string;
    /** Written as `data-name`, for tests and agents. */
    name?: string | undefined;
    /** The name of an icon, or an element. */
    icon?: IconName | Element | undefined;
    /** More than the title says, or a function that makes it when it is shown. */
    tooltip?: ItemTooltip | undefined;
    /** Buttons, a tag and the like, at the right end of the header. */
    actions?: Element | Element[] | undefined;
    /** An element, or a function that makes it when the panel is opened for the first time. */
    content: Element | (() => Element);
    /** Keeps the content away from the edges, for a text or a form. A list reaches them. */
    padding?: boolean | undefined;
}

export interface PanelStackProps {
    /** The panels, from top to bottom. */
    items?: StackPanel[] | undefined;
    /** The value of the open panel. Without it the first one is open. */
    value?: string | null | undefined;
    /** The user has opened another panel. */
    onChange?: ((value: string, panel: StackPanel) => void) | undefined;
}

interface Drawn {
    element: HTMLDetailsElement;
    header: HTMLElement;
    iconPlace: HTMLElement;
    title: HTMLElement;
    actions: HTMLElement;
    body: HTMLElement;
    panel: StackPanel;
}

/** Panels below each other. One is always open and has all the room; the others are only their headers. */
export class PanelStack extends View<PanelStackProps> {
    private readonly drawn = new Map<string, Drawn>();
    private current: string | null = null;
    private previous: string | null = null;

    constructor(props: PanelStackProps = {}) {
        super(document.createElement("div"), props);
    }

    /** The value of the open panel, or `null` when there are no panels. */
    get value(): string | null {
        return this.current ?? this.props.value ?? null;
    }

    /** Goes to the header of the open panel. */
    focus(): void {
        this.drawnOf(this.value)?.header.focus({ preventScroll: true });
    }

    protected override onMount(): void {
        this.root.className = "pk-panel-stack";
        this.listen(this.root, "click", (event) => this.onClick(event));
        this.show();
    }

    protected override onUpdate(): void {
        this.show();
    }

    private show(): void {
        const { items: panels = [], value } = this.props;
        for (const [key, { element }] of this.drawn) {
            if (panels.some((panel) => panel.value === key)) continue;
            element.remove();
            this.drawn.delete(key);
        }
        let next = this.root.firstElementChild;
        for (const panel of panels) {
            const drawn = this.drawn.get(panel.value) ?? this.draw(panel);
            this.showPanel(drawn, panel);
            // Moved only when it has to be: a list in it would lose its place.
            if (drawn.element === next) next = next.nextElementSibling;
            else this.root.insertBefore(drawn.element, next);
        }
        const wanted = [value, this.current, this.previous].find((key) => this.drawnOf(key));
        // Its panel may come later. But one that was open and is taken out isn't waited for.
        const isAwaited = value != null && value !== this.current && !this.drawnOf(value);
        this.open(wanted ?? panels[0]?.value ?? null);
        if (isAwaited) this.props.value = value;
    }

    private drawnOf(value: string | null | undefined): Drawn | undefined {
        return value == null ? undefined : this.drawn.get(value);
    }

    private open(value: string | null): void {
        if (value !== this.current) {
            this.previous = this.current;
            this.current = value;
        }
        this.props.value = value;
        for (const [key, { element, body, panel }] of this.drawn) {
            const isOpen = key === value;
            if (isOpen && !body.firstChild) body.append(typeof panel.content === "function" ? panel.content() : panel.content);
            if (element.open !== isOpen) element.open = isOpen;
        }
    }

    private choose(value: string): void {
        this.open(value);
        this.props.onChange?.(value, this.drawn.get(value)!.panel);
    }

    /** On the open one: it closes, and the one that was open before it opens. */
    private onClick(event: MouseEvent): void {
        const { target } = event;
        if (!(target instanceof Element) || event.defaultPrevented) return;
        const header = target.closest("summary");
        const drawn = [...this.drawn].find(([, { element }]) => element === header?.parentElement);
        if (!drawn || target.closest("button, a, input, label")) return;
        event.preventDefault();
        const [value] = drawn;
        const others = [...this.drawn.keys()].filter((key) => key !== value);
        const next = value !== this.current ? value : others.find((key) => key === this.previous) ?? others[0];
        if (next !== undefined) this.choose(next);
    }

    private draw(panel: StackPanel): Drawn {
        const element = document.createElement("details");
        element.className = "pk-panel";
        const header = document.createElement("summary");
        header.className = "pk-panel-header";
        const title = document.createElement("span");
        title.className = "pk-panel-title";
        const iconPlace = document.createElement("span");
        const actions = document.createElement("span");
        iconPlace.className = "pk-panel-stack-icon";
        actions.className = "pk-panel-stack-actions";
        const push = document.createElement("span");
        push.className = "pk-push";
        const body = document.createElement("div");
        body.className = "pk-panel-body";
        header.append(iconPlace, title, push, actions);
        element.append(header, body);
        const drawn: Drawn = { element, header, iconPlace, title, actions, body, panel };
        this.drawn.set(panel.value, drawn);
        // The browser opens one by itself, when a search in the page has found something in it.
        element.addEventListener("toggle", () => {
            const isOpened = element.open && panel.value !== this.current && this.drawn.get(panel.value) === drawn;
            if (isOpened) this.choose(panel.value);
        });
        setTooltip(title, () => tooltipOf(drawn.panel.tooltip) ?? (title.scrollWidth > title.clientWidth ? drawn.panel.label : undefined));
        return drawn;
    }

    private showPanel(drawn: Drawn, panel: StackPanel): void {
        const { element, iconPlace, title, actions, body, panel: before } = drawn;
        drawn.panel = panel;
        setAttribute(element, "data-name", panel.name);
        title.textContent = panel.label;
        if (!iconPlace.firstChild || before.icon !== panel.icon) {
            iconPlace.replaceChildren(...(panel.icon ? [typeof panel.icon === "string" ? icon(panel.icon) : panel.icon] : []));
        }
        const wanted = panel.actions === undefined ? [] : [panel.actions].flat();
        const isSame = wanted.length === actions.children.length && wanted.every((element, index) => element === actions.children[index]);
        if (!isSame) actions.replaceChildren(...wanted);
        setAttribute(body, "data-flush", panel.padding ? undefined : "");
        const isOther = body.firstChild && typeof panel.content !== "function" && panel.content !== body.firstChild;
        if (isOther) body.replaceChildren(panel.content as Element);
    }
}

import { applyCellStyle, RenderGrid, type RenderCellParams, type RerenderInfo, type RowAlign } from "av-render-grid";
import { icon, type IconName } from "../../icons/icon.js";
import { setAttribute, showLabel } from "../../label.js";
import { hasWords, searchWords, showMatches } from "../../search.js";
import { texts } from "../../texts.js";
import { TypeAhead } from "../../typeAhead.js";
import { View } from "../../view.js";
import { Menu, type MenuItem } from "../menu/Menu.js";
import { setTooltip } from "../tooltip/tooltip.js";

export interface ListItem {
    /** What tells it from the others. */
    value: string | number;
    label: string;
    /** The name of an icon, or an element. */
    icon?: IconName | Element | undefined;
    /** Stands at the right end: a text, an element, or, in a long list, a function that makes it when the row is drawn. */
    trailing?: string | Element | (() => string | Element) | undefined;
    /** "hover": only while the mouse is on the row. For buttons. */
    trailingVisibility?: "always" | "hover" | undefined;
    /** More than the label says. A label that is cut off is shown as a tooltip anyway. */
    tooltip?: string | undefined;
    disabled?: boolean | undefined;
    /** A heading above the items that follow. It can't be chosen. */
    section?: boolean | undefined;
}

export interface ListProps<Item extends ListItem> {
    items?: Item[] | undefined;
    /** The value of the selected item. */
    value?: Item["value"] | null | undefined;
    /** The user has selected another item. */
    onChange?: ((value: Item["value"], item: Item) => void) | undefined;
    /** A double click, or Enter. */
    onOpen?: ((item: Item) => void) | undefined;
    /** `false`: nothing stays selected, and one click opens. */
    selectable?: boolean | undefined;
    /** Its context menu. `undefined` stands for the empty place below the rows. */
    menu?: ((item: Item | undefined) => MenuItem[]) | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
    /** An input of the page. What is typed there filters the list, and its arrow keys and Enter work in the list. */
    search?: HTMLInputElement | undefined;
    /** As high as its rows, up to this number. Without it the list is as high as its container. */
    maxRows?: number | undefined;
    size?: "small" | undefined;
    /** In pixels, when rows of the normal height don't fit. */
    rowHeight?: number | undefined;
    /** Shows a spinner instead of the rows. */
    loading?: boolean | undefined;
    /** What stands there when there are no items. */
    empty?: string | Element | undefined;
}

/** Room below the last row, as much as above the first one. */
const ROOM = 4;
/** Rows drawn ahead while scrolling. */
const OVERSCAN = 4;

let lastId = 0;

/** The parts of a drawn row. The engine uses it again for another item, so only what differs is written. */
interface Row {
    index: number;
    item?: ListItem;
    icon?: ListItem["icon"];
    trailing?: ListItem["trailing"];
    content: HTMLElement;
    iconPlace: HTMLElement;
    label: HTMLElement;
    trailingPlace: HTMLElement;
}

/** Items below each other, of which one can be selected. It draws only the rows in view, so it may have 100,000 of them. */
export class List<Item extends ListItem = ListItem> extends View<ListProps<Item>> {
    private readonly id = `pk-list-${++lastId}`;
    private readonly message = document.createElement("div");
    private readonly rows = new WeakMap<Element, Row>();
    private readonly typeAhead = new TypeAhead();
    private engine!: RenderGrid;

    /** The items that the search has found, with the headings above them. */
    private shown: Item[] = [];
    private words: string[] = [];
    /** Where the keyboard is, in `shown`. */
    private active = -1;
    private rowHeight = 26;
    /** Of what scrolls, before it changed its size. */
    private lastHeight = 0;

    private contextMenu: Menu | undefined;
    /** The row that the open context menu belongs to. */
    private menuRow = -1;
    private releaseLabel: (() => void) | undefined;
    private releaseSearch: (() => void) | undefined;

    constructor(props: ListProps<Item> = {}) {
        super(document.createElement("div"), props);
    }

    /** The value of the selected item, or `null`. */
    get value(): Item["value"] | null {
        return this.props.value ?? null;
    }

    focus(): void {
        this.box?.focus({ preventScroll: true });
    }

    /** Brings an item into view. */
    scrollTo(value: Item["value"], align: RowAlign = "nearest"): void {
        const index = this.indexOf(value);
        if (index >= 0) this.engine?.model.scrollToRowAfterPaint(index, align);
    }

    /** What scrolls. It has the focus, so that the element which a screen reader reads is the one that a click focuses. */
    private get box(): HTMLElement {
        return this.engine?.container;
    }

    protected override onMount(): void {
        const { root, message } = this;
        root.className = "pk-list";
        message.className = "pk-list-message";
        message.setAttribute("role", "status");
        this.filter();
        this.engine = new RenderGrid(root, {
            className: "pk-list-rows",
            rowCount: () => this.shown.length,
            columnCount: 1,
            columnWidth: () => "100%",
            fitToWidth: true,
            rowHeight: this.rowHeight,
            whiteSpaceY: ROOM,
            overscanRow: OVERSCAN,
            renderCell: (cell) => this.drawRow(cell),
            ...this.engineHeight(),
        });
        this.own(() => this.engine.destroy());
        root.append(message);
        this.box.tabIndex = 0;
        this.box.id = this.id;
        this.box.setAttribute("role", "listbox");

        this.listen(root, "click", (event) => this.onClick(event));
        this.listen(root, "dblclick", (event) => {
            const item = this.itemAt(event);
            if (item && this.props.selectable !== false) this.props.onOpen?.(item);
        });
        this.listen(root, "contextmenu", (event) => this.onContextMenu(event));
        this.listen(root, "pointerdown", () => root.removeAttribute("data-keys"));
        this.listen(this.box, "keydown", (event) => {
            if (event.target === this.box) this.onKeyDown(event);
        });
        this.listen(this.box, "focus", () => this.onFocus());

        // Its row height is a variable of the theme, which has a value only in the page.
        const sizes = new ResizeObserver(() => {
            this.readRowHeight();
            this.keepInView();
        });
        sizes.observe(root);
        this.own(() => sizes.disconnect());
        this.own(() => this.contextMenu?.dispose());
        this.own(() => this.releaseLabel?.());
        this.own(() => this.releaseSearch?.());

        this.showState();
        this.showName();
        this.connectSearch();
        this.showSelected();
    }

    protected override onUpdate(changes: Partial<ListProps<Item>>): void {
        if ("search" in changes) this.connectSearch();
        if ("items" in changes || "search" in changes) this.filter();
        if ("label" in changes) this.showName();
        this.showState();
        this.engine.setOptions(this.engineHeight());
        this.readRowHeight();
        this.fitScrollbar();
        this.redraw();
        if ("value" in changes) this.showSelected();
    }

    // What is shown

    private filter(): void {
        const { items = [], search } = this.props;
        const activeValue = this.shown[this.active]?.value;
        this.words = searchWords(search?.value ?? "");
        if (this.words.length === 0) this.shown = items;
        else {
            this.shown = [];
            let heading: Item | undefined;
            for (const item of items) {
                if (item.section) heading = item;
                else if (hasWords(item.label, this.words)) {
                    if (heading) this.shown.push(heading);
                    heading = undefined;
                    this.shown.push(item);
                }
            }
        }
        this.active = activeValue === undefined ? -1 : this.indexOf(activeValue);
        this.menuRow = -1;
    }

    private showState(): void {
        const { size, loading, empty, maxRows, items = [] } = this.props;
        setAttribute(this.root, "data-size", size);
        this.root.toggleAttribute("data-grows", maxRows !== undefined);
        const hasMessage = loading || this.shown.length === 0;
        this.root.toggleAttribute("data-message", hasMessage);
        this.message.hidden = !hasMessage;
        setAttribute(this.box, "aria-busy", loading ? "true" : undefined);
        if (loading) {
            const spinner = document.createElement("span");
            spinner.className = "pk-spinner";
            spinner.setAttribute("role", "img");
            spinner.setAttribute("aria-label", texts.loading);
            this.message.replaceChildren(spinner);
        } else if (hasMessage) {
            this.message.replaceChildren(items.length > 0 ? texts.nothingFound : (empty ?? texts.noItems));
        } else this.message.replaceChildren();
        this.showActive();
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.box, this.props.label, () => this.focus());
    }

    private engineHeight(): { height: string | undefined; growToHeight: string | undefined } {
        const { maxRows } = this.props;
        if (maxRows === undefined) return { height: "100%", growToHeight: undefined };
        return { height: undefined, growToHeight: `${maxRows * this.rowHeight + ROOM}px` };
    }

    private readRowHeight(): void {
        const fromTheme = parseFloat(getComputedStyle(this.root).getPropertyValue("--pk-height"));
        const height = this.props.rowHeight ?? (fromTheme || this.rowHeight);
        if (height === this.rowHeight) return;
        this.rowHeight = height;
        this.engine.setOptions({ rowHeight: height, ...this.engineHeight() });
        this.redraw();
    }

    /** A list that gets lower, by a splitter or with the window, still shows the item where the keyboard is. */
    private keepInView(): void {
        const height = this.root.clientHeight;
        const top = this.active * this.rowHeight - this.box.scrollTop;
        const wasInView = top >= 0 && top + this.rowHeight <= this.lastHeight;
        if (height < this.lastHeight && this.active >= 0 && wasInView) {
            this.engine.model.scrollToRowAfterPaint(this.active, "nearest");
        }
        this.lastHeight = height;
    }

    private redraw(what: RerenderInfo = { all: true }): void {
        this.engine.model.update(what);
    }

    /**
     * Before fewer rows are drawn. Otherwise the browser moves the scrollbar of the engine to the new end, the engine
     * takes that for a drag by the user, and what should be in view then isn't.
     */
    private fitScrollbar(): void {
        const bar = this.engine.root.querySelector<HTMLElement>(".avg-scrollbar-y")!;
        const end = Math.max(0, this.shown.length * this.rowHeight + ROOM - this.box.clientHeight);
        if (bar.scrollTop > end) bar.scrollTop = end;
    }

    // Rows

    private drawRow(cell: RenderCellParams): HTMLElement {
        const element = cell.previous ?? cell.recycle?.() ?? this.newRow();
        applyCellStyle(element, cell.style);
        const row = this.rows.get(element)!;
        const item = this.shown[cell.row]!;
        const index = cell.row;
        const { content, label, iconPlace, trailingPlace } = row;
        const isSection = item.section ?? false;
        row.index = index;
        row.item = item;
        content.className = isSection ? "pk-list-section" : "pk-list-item";
        content.id = `${this.id}-${index}`;
        setAttribute(content, "role", isSection ? "presentation" : "option");
        setAttribute(content, "aria-posinset", isSection ? undefined : String(index + 1));
        setAttribute(content, "aria-setsize", isSection ? undefined : String(this.shown.length));
        setAttribute(content, "aria-selected", isSection ? undefined : String(item.value === this.value));
        setAttribute(content, "aria-disabled", item.disabled ? "true" : undefined);
        setAttribute(content, "data-trailing", item.trailingVisibility === "hover" ? "hover" : undefined);
        content.toggleAttribute("data-active", index === this.active);
        content.toggleAttribute("data-menu", index === this.menuRow);
        showMatches(label, item.label, isSection ? [] : this.words);

        // An element of the page can be in one row only. When another row has taken it, it comes back here.
        const iconIsHere = !(item.icon instanceof Element) || item.icon.parentNode === iconPlace;
        if (item.icon !== row.icon || !iconIsHere) {
            row.icon = item.icon;
            iconPlace.replaceChildren(...(item.icon ? [typeof item.icon === "string" ? icon(item.icon) : item.icon] : []));
        }
        if (iconPlace.firstChild) label.before(iconPlace);
        else iconPlace.remove();

        const trailingIsHere = !(item.trailing instanceof Element) || item.trailing.parentNode === trailingPlace;
        if (item.trailing !== row.trailing || !trailingIsHere) {
            row.trailing = item.trailing;
            const trailing = typeof item.trailing === "function" ? item.trailing() : item.trailing;
            trailingPlace.replaceChildren(...(trailing ? [trailing] : []));
            // Tab would go through the buttons of all rows in view. With the keyboard there is the context menu.
            for (const button of trailingPlace.querySelectorAll<HTMLElement>("button, a[href]")) button.tabIndex = -1;
        }
        if (trailingPlace.firstChild) label.after(trailingPlace);
        else trailingPlace.remove();
        return element;
    }

    private newRow(): HTMLElement {
        const element = document.createElement("div");
        element.className = "pk-list-row";
        const row: Row = {
            index: -1,
            content: document.createElement("div"),
            iconPlace: span("pk-list-icon"),
            label: span("pk-list-label"),
            trailingPlace: span("pk-list-trailing"),
        };
        row.content.append(row.label);
        element.append(row.content);
        this.rows.set(element, row);
        setTooltip(row.content, () => {
            const isCutOff = row.label.scrollWidth > row.label.clientWidth;
            return row.item?.tooltip ?? (isCutOff ? row.item?.label : undefined);
        });
        return element;
    }

    private indexOf(value: Item["value"] | null): number {
        return value === null ? -1 : this.shown.findIndex((item) => item.value === value && !item.section);
    }

    private rowOf(target: EventTarget | null): number {
        const element = target instanceof Element ? target.closest(".pk-list-row") : null;
        return element ? (this.rows.get(element)?.index ?? -1) : -1;
    }

    /** The item that a click means: not a heading, not a disabled one, and not a button in the row. */
    private itemAt(event: Event): Item | undefined {
        const index = this.rowOf(event.target);
        const isOnControl = event.target instanceof Element && event.target.closest("button, a, input, label") !== null;
        return !isOnControl && this.isUsable(index) ? this.shown[index] : undefined;
    }

    private isUsable(index: number): boolean {
        const item = this.shown[index];
        return item !== undefined && !item.disabled && !item.section;
    }

    /** From `index` on to the first one that can be chosen, or -1. */
    private usableFrom(index: number, step: 1 | -1): number {
        for (let at = index; at >= 0 && at < this.shown.length; at += step) {
            if (this.isUsable(at)) return at;
        }
        return -1;
    }

    // Selecting

    private select(index: number): void {
        const item = this.shown[index];
        if (!item || this.props.selectable === false || item.value === this.value) return;
        const before = this.indexOf(this.value);
        this.props.value = item.value;
        this.redraw({ rows: [before, index].filter((row) => row >= 0) });
        this.props.onChange?.(item.value, item);
    }

    /** The keyboard goes on from the selected item, and that is in view. */
    private showSelected(): void {
        const index = this.indexOf(this.value);
        if (index < 0) return;
        this.activate(index);
        this.engine.model.scrollToRowAfterPaint(index, "nearest");
    }

    private activate(index: number): void {
        const before = this.active;
        this.active = index;
        if (before !== index) this.redraw({ rows: [before, index].filter((row) => row >= 0) });
        this.showActive();
    }

    /** For a screen reader: the focus is on the list, and this says on which row. */
    private showActive(): void {
        const id = this.active >= 0 ? `${this.id}-${this.active}` : undefined;
        setAttribute(this.box, "aria-activedescendant", id);
        if (this.props.search) setAttribute(this.props.search, "aria-activedescendant", id);
    }

    private moveTo(index: number): void {
        if (index < 0) return;
        this.activate(index);
        void this.engine.model.scrollToRow(index);
    }

    // Mouse

    private onClick(event: MouseEvent): void {
        const item = this.itemAt(event);
        if (!item) return;
        const index = this.rowOf(event.target);
        this.activate(index);
        if (this.props.selectable === false) this.props.onOpen?.(item);
        else this.select(index);
    }

    private onContextMenu(event: MouseEvent): void {
        if (!this.props.menu || event.defaultPrevented) return;
        const clicked = this.rowOf(event.target);
        // With a key it is for the row where the keyboard is, whatever the mouse is on.
        const isByKeyboard = clicked < 0 && event.button !== 2;
        const index = isByKeyboard ? this.active : clicked;
        const item = this.shown[index]?.section ? undefined : this.shown[index];
        const items = this.props.menu(item);
        event.preventDefault();
        if (items.length === 0) return;
        this.contextMenu ??= new Menu({ items: [], onClose: () => this.markMenuRow(-1) });
        this.contextMenu.close();
        this.contextMenu.update({ items, label: item?.label });
        this.markMenuRow(item ? index : -1);
        const row = isByKeyboard ? this.root.querySelector(".pk-list-item[data-active]") : null;
        this.contextMenu.open(row ?? event);
    }

    private markMenuRow(index: number): void {
        const before = this.menuRow;
        this.menuRow = index;
        this.redraw({ rows: [before, index].filter((row) => row >= 0) });
    }

    // Keyboard

    private onFocus(): void {
        if (!this.box.matches(":focus-visible")) return;
        this.root.setAttribute("data-keys", "");
        if (this.active < 0) this.moveTo(this.usableFrom(Math.max(0, this.indexOf(this.value)), 1));
    }

    private onKeyDown(event: KeyboardEvent): void {
        if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
        if (this.props.loading || !this.handleKey(event)) return;
        event.preventDefault();
        this.root.setAttribute("data-keys", "");
    }

    private handleKey({ key, repeat, target }: KeyboardEvent): boolean {
        const { active } = this;
        const last = this.shown.length - 1;
        const page = Math.max(1, this.engine.model.visibleRowCount - 1);
        switch (key) {
            case "ArrowDown":
                this.moveTo(this.usableFrom(active + 1, 1));
                return true;
            case "ArrowUp":
                this.moveTo(this.usableFrom(active < 0 ? last : active - 1, -1));
                return true;
            case "PageDown":
                this.movePage(Math.min(last, Math.max(0, active) + page), -1);
                return true;
            case "PageUp":
                this.movePage(Math.max(0, active - page), 1);
                return true;
            case "Enter":
                if (this.isUsable(active) && !repeat) this.open(active);
                return true;
        }
        if (target === this.props.search) return false;
        if (key === "Home" || key === "End") {
            this.moveTo(key === "Home" ? this.usableFrom(0, 1) : this.usableFrom(last, -1));
            return true;
        }
        if (key.length !== 1) return false;
        if (key === " " && !this.typeAhead.isTyping) {
            if (this.isUsable(active)) {
                if (this.props.selectable === false) this.open(active);
                else this.select(active);
            }
            return true;
        }
        const labelOf = (index: number) => (this.isUsable(index) ? this.shown[index]!.label : undefined);
        this.moveTo(this.typeAhead.find(key, this.shown.length, active, labelOf));
        return true;
    }

    /** At the edge of the list there may be a heading; then it is the item next to it. */
    private movePage(index: number, inwards: 1 | -1): void {
        const found = this.usableFrom(index, inwards);
        this.moveTo(found >= 0 ? found : this.usableFrom(index, inwards === 1 ? -1 : 1));
    }

    private open(index: number): void {
        const item = this.shown[index]!;
        this.select(index);
        this.props.onOpen?.(item);
    }

    // Search

    private connectSearch(): void {
        this.releaseSearch?.();
        this.releaseSearch = undefined;
        const { search } = this.props;
        if (!search) return;
        search.setAttribute("aria-controls", this.id);
        const stopTyping = this.listen(search, "input", () => this.onSearch());
        const stopKeys = this.listen(search, "keydown", (event) => this.onKeyDown(event));
        this.releaseSearch = () => {
            stopTyping();
            stopKeys();
            search.removeAttribute("aria-controls");
            search.removeAttribute("aria-activedescendant");
        };
    }

    /** Enter chooses the first one that is found, or the selected one, when that is among them. */
    private onSearch(): void {
        this.filter();
        const selected = this.indexOf(this.value);
        const isSearching = this.words.length > 0;
        this.active = selected >= 0 ? selected : isSearching ? this.usableFrom(0, 1) : -1;
        this.root.toggleAttribute("data-keys", isSearching);
        this.showState();
        this.fitScrollbar();
        this.redraw();
        this.engine.model.scrollToRowAfterPaint(Math.max(0, this.active), "nearest");
    }
}

function span(className: string): HTMLElement {
    const element = document.createElement("span");
    element.className = className;
    return element;
}

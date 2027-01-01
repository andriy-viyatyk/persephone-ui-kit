import { applyCellStyle, RenderGrid, type RenderCellParams, type RerenderInfo, type RowAlign } from "@persephone-ui/render-grid";
import { icon, type IconName } from "../../icons/icon.js";
import { setAttribute, showLabel } from "../../label.js";
import { hasWords, inOneLine, searchWords, showMatches } from "../../search.js";
import { texts } from "../../texts.js";
import { TypeAhead } from "../../typeAhead.js";
import { View } from "../../view.js";
import { Menu, type MenuItem } from "../menu/Menu.js";
import { setTooltip, tooltipOf, type ItemTooltip } from "../tooltip/tooltip.js";
import { RowDrag, type Drop, type DropSpot, type RowDragProps } from "./rowDrag.js";

export interface ListItem {
    /** What tells it from the others. */
    value: string | number;
    label: string;
    /** Written as `data-name`, for tests and agents. */
    name?: string | undefined;
    /** The name of an icon, or an element. */
    icon?: IconName | Element | undefined;
    /** Stands at the right end: a text, an element, or, in a long list, a function that makes it when the row is drawn. */
    trailing?: string | Element | (() => string | Element) | undefined;
    /** "hover": only while the mouse is on the row. For buttons. */
    trailingVisibility?: "always" | "hover" | undefined;
    /** More than the label says, or a function that makes it when it is shown. A label that is cut off is shown as a tooltip anyway. */
    tooltip?: ItemTooltip | undefined;
    disabled?: boolean | undefined;
    /** A heading above the items that follow. It can't be chosen. */
    section?: boolean | undefined;
}

export interface ListBaseProps<Item extends ListItem> extends RowDragProps<Item> {
    items?: Item[] | undefined;
    /** Its context menu. `undefined` stands for the empty place below the rows. */
    menu?: ((item: Item | undefined) => MenuItem[]) | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
    /**
     * An input of the page. What is typed there filters the list, and its arrow keys and Enter work in the list.
     * `true`: the list has an input of its own, above the rows.
     */
    search?: HTMLInputElement | boolean | undefined;
    /** As high as its rows, up to this number, or, with `Infinity`, whatever there are. Without it the list is as high as its container. */
    maxRows?: number | undefined;
    size?: "small" | undefined;
    /** Lower rows with the same text, to see more of them. */
    compact?: boolean | undefined;
    /** "hover", the default: it is seen only while the mouse is on the list. */
    scrollbar?: "hover" | "always" | undefined;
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
    /** What `trailing` is, or what it has returned, when that is an element. */
    trailingElement?: Element | undefined;
    /** It is something to read, and has no buttons. */
    trailingSays?: boolean;
    content: HTMLElement;
    iconPlace: HTMLElement;
    label: HTMLElement;
    trailingPlace: HTMLElement;
}

/** One of these rows, which may be gone by now. */
interface LastPlace<Item> {
    rows: Item[];
    index: number;
}

/**
 * What the lists have in common: rows, keyboard, search, context menu. It draws only the rows in view, so it may have
 * 100,000 of them. How items are chosen is up to the subclass.
 */
export abstract class ListBase<Item extends ListItem, Props extends ListBaseProps<Item>> extends View<Props> {
    private readonly id = `pk-list-${++lastId}`;
    /** Above the rows, and always in view. */
    protected readonly head = document.createElement("div");
    private ownSearch: HTMLInputElement | undefined;
    private readonly message = document.createElement("div");
    private readonly rows = new WeakMap<Element, Row>();
    private readonly typeAhead = new TypeAhead();
    private engine!: RenderGrid;
    private readonly drag = new RowDrag<Item>(this, {
        props: () => this.props,
        rowAt: (target) => (target instanceof Node && this.head.contains(target) ? undefined : this.rowOf(target)),
        rowElement: (target) => target.closest(".pk-list-row")!,
        itemAt: (index) => this.shown[index],
        lastRow: () => this.shown.length - 1,
        spotAt: (index, place, x) => this.spotAt(index, place, x),
        accepts: (drop) => this.accepts(drop),
        holds: (item, other) => this.holds(item, other),
        draggedWith: (item) => this.draggedWith(item),
        dragOver: (index) => this.dragOver(index),
        redraw: () => this.redraw(),
    });

    /** The items that the search has found, with the headings above them. */
    protected shown: Item[] = [];
    protected words: string[] = [];
    /** Where the keyboard is, in `shown`. */
    protected active = -1;
    /** A click has brought the keyboard there, and no key. */
    private isAtClick = false;
    /** Where the keyboard was in the last rows, while there are none. */
    private lastPlace: LastPlace<Item> | undefined;
    private rowHeight = 26;
    /** Of what scrolls, before it changed its size. */
    private lastHeight = 0;

    private contextMenu: Menu | undefined;
    /** The row that the open context menu belongs to. */
    private menuRow = -1;
    private releaseLabel: (() => void) | undefined;
    private releaseSearch: (() => void) | undefined;

    constructor(props: Props) {
        super(document.createElement("div"), props);
    }

    /** Whether this row is selected. */
    protected isSelectedAt(_index: number): boolean {
        return false;
    }

    /** What a screen reader calls the list and its rows. */
    protected get roles(): { box: string; row: string } {
        return { box: "listbox", row: "option" };
    }

    /** In a row that is drawn: whether the item is chosen, which a heading can't be, and what else the subclass shows. */
    protected abstract showItem(row: HTMLElement, item: Item): void;

    /** A click or Space on an item that can be chosen. The event says whether Ctrl or Shift was held. */
    protected abstract pick(index: number, event: MouseEvent | KeyboardEvent): void;

    /** Enter. */
    protected enter(index: number, event: MouseEvent | KeyboardEvent): void {
        this.pick(index, event);
    }

    /** Where the keyboard begins, or -1. */
    protected startIndex(): number {
        return -1;
    }

    protected iconOf(item: Item): ListItem["icon"] {
        return item.icon;
    }

    /** What to look for, when this text is in the search. */
    protected wordsOf(text: string): string[] {
        return searchWords(text);
    }

    /** The rows to show for a search; without words, for none. */
    protected find(words: string[]): Item[] {
        const { items = [] } = this.props;
        if (words.length === 0) return items;
        const found: Item[] = [];
        let heading: Item | undefined;
        for (const item of items) {
            if (item.section) heading = item;
            else if (hasWords(item.label, words)) {
                if (heading) found.push(heading);
                heading = undefined;
                found.push(item);
            }
        }
        return found;
    }

    /** Whether there would be something to show without a search. */
    protected get hasItems(): boolean {
        return (this.props.items ?? []).length > 0;
    }

    /** So many rows at the top stay in view while the others scroll. */
    protected get fixedRows(): number {
        return 0;
    }

    /** Where the keyboard goes when a search has found something. */
    protected firstFound(): number {
        return this.usableFrom(0, 1);
    }

    /** Whether the search has found this row itself. It may also be shown only for what is in it. */
    protected isMatch(_index: number): boolean {
        return true;
    }

    /** A key that only the subclass knows, pressed in the list and not in its search. Returns whether it was one. */
    protected pressed(_key: string): boolean {
        return false;
    }

    /** What a drop at this edge, or in the middle, of a row means. `x` is where the mouse is. */
    protected spotAt(index: number, place: Drop<Item>["place"], _x: number): DropSpot<Item> {
        return { target: this.shown[index], place, level: 0 };
    }

    /** What may be dropped where, when the page doesn't say it. */
    protected accepts({ source, place }: Drop<Item>): boolean {
        return source === this && place !== "inside";
    }

    /** Whether it is the same item, or a part of it: an item can't be dropped into itself. */
    protected holds(item: Item, other: Item): boolean {
        return item.value === other.value;
    }

    /** What is dragged when the user drags this item, itself among them, in the order of the rows. */
    protected draggedWith(item: Item): Item[] {
        return [item];
    }

    /** While dragging, the mouse is in the middle of this row, or, with -1, not any more. */
    protected dragOver(_index: number): void {}

    focus(): void {
        (this.ownSearch ?? this.box)?.focus({ preventScroll: true });
    }

    /**
     * Reads the items again and shows the rows as they are now, for a change that no option tells: the items were changed in place, or a class that
     * extends the list finds others.
     */
    refresh(): void {
        if (!this.isMounted) return;
        this.filter();
        this.showRows();
    }

    /** Brings an item into view. */
    scrollTo(value: Item["value"], align: RowAlign = "nearest"): void {
        const index = this.indexOf(value);
        if (index >= 0) this.engine?.model.scrollToRowAfterPaint(index, align);
    }

    /**
     * The item that an event in the list is about, for what the list doesn't do itself: that of the row under the mouse, or, when a context
     * menu is asked for with a key, that where the keyboard is. `undefined` for the place below the rows.
     */
    itemOf(event: Event): Item | undefined {
        return this.shown[this.rowFor(event)];
    }

    /**
     * The item where the keyboard is, while the list shows it there with an outline: after an arrow key or a letter, and not after a click. For a key
     * that the list doesn't know, such as Delete: it is for this item, or, when there is none, for what is selected.
     */
    get keyItem(): Item | undefined {
        return this.root.hasAttribute("data-keys") ? this.shown[this.active] : undefined;
    }

    /** What scrolls. It has the focus, so that the element which a screen reader reads is the one that a click focuses. */
    private get box(): HTMLElement {
        return this.engine?.container;
    }

    protected override onMount(): void {
        const { root, head, message } = this;
        root.className = "pk-list";
        head.className = "pk-list-head";
        root.append(head);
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
            ...this.engineOptions(),
        });
        this.own(() => this.engine.dispose());
        root.append(message);
        this.box.id = this.id;
        this.box.setAttribute("role", this.roles.box);

        this.listen(root, "click", (event) => this.onClick(event));
        this.listen(root, "contextmenu", (event) => this.onContextMenu(event));
        this.listen(root, "pointerdown", () => root.removeAttribute("data-keys"));
        this.listen(this.box, "keydown", (event) => {
            if (event.target === this.box) this.onKeyDown(event);
        });
        this.listen(this.box, "focus", () => this.onFocus());
        this.listen(root, "focusin", (event) => this.onFocusIn(event));
        this.own(this.drag.start());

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

        this.connectSearch();
        this.showState();
        this.showName();
        this.goToStart();
    }

    protected override onUpdate(changes: Partial<Props>): void {
        if ("search" in changes) this.connectSearch();
        if ("label" in changes) this.showName();
        this.filter();
        this.showState();
        this.engine.update(this.engineOptions());
        this.readRowHeight();
        this.redraw();
        // Typed before the items were there
        if (this.active < 0 && this.words.length > 0) this.activate(this.firstFound());
    }

    // What is shown

    protected filter(): void {
        if (this.active >= 0) this.lastPlace = { rows: this.shown, index: this.active };
        const menuValue = this.shown[this.menuRow]?.value;
        this.words = this.wordsOf(this.searchInput?.value ?? "");
        this.shown = this.find(this.words);
        this.active = this.lastPlace ? this.findPlace(this.lastPlace) : -1;
        // Enter is for another item now. One has to see for which.
        const before = this.lastPlace?.rows[this.lastPlace.index];
        if (before && this.active >= 0 && this.isGone(before)) {
            this.isAtClick = false;
            if (this.hasFocus) this.root.setAttribute("data-keys", "");
        }
        // A list that is empty for a moment, because its items are read again, goes on from there.
        if (this.shown.length > 0) this.lastPlace = undefined;
        this.menuRow = menuValue === undefined ? -1 : this.indexOf(menuValue);
    }

    /** Of an item that was shown: it isn't there any more. For a list that also hides items, when the user closes or goes into something. */
    protected isGone(item: Item): boolean {
        return this.indexOf(item.value) < 0;
    }

    /** Its keys work: the focus is in the list or in its search. */
    private get hasFocus(): boolean {
        const { activeElement } = document;
        return activeElement !== null && (activeElement === this.box || activeElement === this.searchInput);
    }

    /**
     * Where the keyboard goes on: at the same item, or, when that is gone, at the one that has its place now. When none of the rows is
     * left, the list shows something else, and the keyboard begins anew: -1.
     */
    protected findPlace({ rows, index }: LastPlace<Item>): number {
        const item = rows[index];
        const same = item ? this.indexOf(item.value) : -1;
        if (same >= 0) return same;
        const places = new Map(this.shown.map(({ value }, at) => [value, at]));
        let start: number | undefined;
        for (let at = index - 1; at >= 0 && start === undefined; at--) {
            const row = rows[at];
            const before = row && places.get(row.value);
            if (before !== undefined) start = before + 1;
        }
        for (let at = index + 1; at < rows.length && start === undefined; at++) {
            const after = places.get(rows[at]!.value);
            if (after !== undefined) start = Math.max(0, after - 1);
        }
        if (start === undefined) return -1;
        const next = this.usableFrom(start, 1);
        return next >= 0 ? next : this.usableFrom(start - 1, -1);
    }

    /** After `filter`. */
    protected showRows(): void {
        this.showState();
        this.engine.update(this.engineOptions());
        this.redraw();
    }

    protected showState(): void {
        const { size, compact, scrollbar, loading, empty, maxRows } = this.props;
        setAttribute(this.root, "data-size", size);
        this.root.toggleAttribute("data-compact", compact ?? false);
        setAttribute(this.root, "data-scrollbar", scrollbar === "always" ? "always" : undefined);
        this.root.toggleAttribute("data-grows", maxRows !== undefined);
        const hasMessage = loading || this.shown.length === 0;
        this.root.toggleAttribute("data-message", hasMessage);
        this.message.hidden = !hasMessage;
        // Without rows it is no stop for Tab, but it keeps the focus that it has.
        this.box.tabIndex = hasMessage ? -1 : 0;
        setAttribute(this.box, "aria-busy", loading ? "true" : undefined);
        if (loading) {
            const spinner = document.createElement("span");
            spinner.className = "pk-spinner";
            spinner.setAttribute("role", "img");
            spinner.setAttribute("aria-label", texts.loading);
            this.message.replaceChildren(spinner);
        } else if (hasMessage) {
            this.message.replaceChildren(this.hasItems ? texts.nothingFound : (empty ?? texts.noItems));
        } else this.message.replaceChildren();
        this.showActive();
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.box, this.props.label, () => this.focus());
    }

    private engineOptions(): { height: string | undefined; growToHeight: string | undefined; stickyTop: number } {
        const { maxRows } = this.props;
        const stickyTop = this.fixedRows;
        if (maxRows === undefined) return { height: "100%", growToHeight: undefined, stickyTop };
        return { height: undefined, growToHeight: maxRows === Infinity ? "none" : `${maxRows * this.rowHeight + ROOM}px`, stickyTop };
    }

    private readRowHeight(): void {
        const fromTheme = parseFloat(getComputedStyle(this.engine.root).getPropertyValue("--pk-height"));
        const height = this.props.rowHeight ?? (fromTheme || this.rowHeight);
        if (height === this.rowHeight) return;
        this.rowHeight = height;
        this.engine.update({ rowHeight: height, ...this.engineOptions() });
        this.redraw();
    }

    /** A list that gets lower, by a splitter or with the window, still shows the item where the keyboard is. */
    private keepInView(): void {
        const height = this.box.clientHeight;
        const top = this.active * this.rowHeight - this.box.scrollTop;
        const wasInView = top >= 0 && top + this.rowHeight <= this.lastHeight;
        if (height < this.lastHeight && this.active >= 0 && wasInView) {
            this.engine.model.scrollToRowAfterPaint(this.active, "nearest");
        }
        this.lastHeight = height;
    }

    protected redraw(what: RerenderInfo = { all: true }): void {
        this.engine.model.update(what);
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
        setAttribute(content, "data-name", item.name);
        setAttribute(content, "role", isSection ? "presentation" : this.roles.row);
        setAttribute(content, "aria-posinset", isSection ? undefined : String(index + 1));
        setAttribute(content, "aria-setsize", isSection ? undefined : String(this.shown.length));
        setAttribute(content, "aria-disabled", item.disabled ? "true" : undefined);
        setAttribute(content, "data-trailing", item.trailingVisibility === "hover" ? "hover" : undefined);
        content.toggleAttribute("data-active", index === this.active);
        content.toggleAttribute("data-menu", index === this.menuRow);
        this.drag.showRow(content, item, index);
        showMatches(label, inOneLine(item.label), isSection ? [] : this.words);
        // Without it the name would be all that stands in the row, also its buttons and what the page has added.
        label.id = `${content.id}-label`;
        setAttribute(content, "aria-labelledby", isSection ? undefined : label.id);

        // An element of the page can be in one row only. When another row has taken it, it comes back here.
        const itemIcon = this.iconOf(item);
        const iconIsHere = !(itemIcon instanceof Element) || itemIcon.parentNode === iconPlace;
        if (itemIcon !== row.icon || !iconIsHere) {
            row.icon = itemIcon;
            iconPlace.replaceChildren(...(itemIcon ? [typeof itemIcon === "string" ? icon(itemIcon) : itemIcon] : []));
        }
        if (iconPlace.firstChild) label.before(iconPlace);
        else iconPlace.remove();

        // A function may return the same element each time, so the same holds for it.
        const trailingIsHere = !row.trailingElement || row.trailingElement.parentNode === trailingPlace;
        if (item.trailing !== row.trailing || !trailingIsHere) {
            row.trailing = item.trailing;
            const trailing = typeof item.trailing === "function" ? item.trailing() : item.trailing;
            row.trailingElement = trailing instanceof Element ? trailing : undefined;
            trailingPlace.replaceChildren(...(trailing ? [trailing] : []));
            // Tab would go through the buttons of all rows in view. With the keyboard there is the context menu.
            const buttons = trailingPlace.querySelectorAll<HTMLElement>("button, a[href]");
            for (const button of buttons) button.tabIndex = -1;
            row.trailingSays = buttons.length === 0;
        }
        // A count or a day is read after the name; the buttons can't be reached there.
        trailingPlace.id = `${content.id}-trailing`;
        const says = !isSection && row.trailingSays && trailingPlace.firstChild !== null;
        setAttribute(content, "aria-describedby", says ? trailingPlace.id : undefined);
        if (trailingPlace.firstChild) label.after(trailingPlace);
        else trailingPlace.remove();
        this.showItem(content, item);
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
            return tooltipOf(row.item?.tooltip) ?? (isCutOff ? row.item?.label : undefined);
        });
        return element;
    }

    protected indexOf(value: Item["value"] | null): number {
        return value === null ? -1 : this.shown.findIndex((item) => item.value === value && !item.section);
    }

    protected rowOf(target: EventTarget | null): number {
        const element = target instanceof Element ? target.closest(".pk-list-row") : null;
        return element ? (this.rows.get(element)?.index ?? -1) : -1;
    }

    /** The item that a click means: not a heading, not a disabled one, and not a button in the row. */
    protected itemAt(event: Event): Item | undefined {
        const index = this.rowOf(event.target);
        const isOnControl = event.target instanceof Element && event.target.closest("button, a, input, label") !== null;
        return !isOnControl && this.isUsable(index) ? this.shown[index] : undefined;
    }

    protected isUsable(index: number): boolean {
        const item = this.shown[index];
        return item !== undefined && !item.disabled && !item.section;
    }

    /** From `index` on to the first one that can be chosen, or -1. */
    protected usableFrom(index: number, step: 1 | -1): number {
        for (let at = index; at >= 0 && at < this.shown.length; at += step) {
            if (this.isUsable(at)) return at;
        }
        return -1;
    }

    // Where the keyboard is

    /** The keyboard goes to the row where it begins, when that is there, and the row comes into view. */
    protected goToStart(): void {
        const index = this.startIndex();
        if (index < 0) return;
        this.activate(index);
        this.engine.model.scrollToRowAfterPaint(index, "nearest");
    }

    protected activate(index: number): void {
        const before = this.active;
        this.active = index;
        this.isAtClick = false;
        if (before !== index) this.redraw({ rows: [before, index].filter((row) => row >= 0) });
        this.showActive();
    }

    /** For a screen reader: the focus is on the list, and this says on which row. */
    private showActive(): void {
        const id = this.active >= 0 ? `${this.id}-${this.active}` : undefined;
        setAttribute(this.box, "aria-activedescendant", id);
        if (this.searchInput) setAttribute(this.searchInput, "aria-activedescendant", id);
    }

    protected moveTo(index: number): void {
        if (index < 0) return;
        this.activate(index);
        void this.engine.model.scrollToRow(index);
    }

    // Mouse

    private onClick(event: MouseEvent): void {
        if (!this.itemAt(event)) return;
        const index = this.rowOf(event.target);
        this.activate(index);
        this.isAtClick = true;
        this.pick(index, event);
    }

    private onContextMenu(event: MouseEvent): void {
        if (!this.props.menu || event.defaultPrevented || this.head.contains(event.target as Node)) return;
        const isByKeyboard = this.isByKeyboard(event);
        const found = this.itemOf(event);
        const item = found?.section ? undefined : found;
        const items = this.props.menu(item);
        event.preventDefault();
        if (items.length === 0) return;
        this.contextMenu ??= new Menu({ items: [], within: this.root, onClose: () => this.markMenuRow(-1) });
        this.contextMenu.close();
        this.contextMenu.update({ items, label: item?.label });
        this.markMenuRow(item ? this.shown.indexOf(item) : -1);
        const row = isByKeyboard ? this.root.querySelector(".pk-list-item[data-active]") : null;
        this.contextMenu.open(row ?? event);
    }

    /** A context menu that was asked for with a key: it is for the row where the keyboard is, whatever the mouse is on. */
    private isByKeyboard(event: Event): boolean {
        return event.type === "contextmenu" && (event as MouseEvent).button !== 2 && this.rowOf(event.target) < 0;
    }

    private rowFor(event: Event): number {
        return this.isByKeyboard(event) ? this.active : this.rowOf(event.target);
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
        if (this.active < 0) this.moveTo(this.usableFrom(Math.max(0, this.startIndex()), 1));
        // A click with Ctrl has just taken this one out of the selection. Delete, after a menu for example, would be for it, and not for what is selected.
        else if (this.isAtClick && !this.isSelectedAt(this.active)) this.moveTo(this.nearestSelected());
    }

    /** -1 when nothing is selected. */
    private nearestSelected(): number {
        for (let step = 1; step < this.shown.length; step++) {
            for (const index of [this.active + step, this.active - step]) if (this.isUsable(index) && this.isSelectedAt(index)) return index;
        }
        return -1;
    }

    /**
     * A click on a button in a row leaves the keyboard where it was in the list, or brings it there: a key on the button does nothing in the
     * list, and with the button the focus would be lost as soon as the row is drawn for another item.
     */
    private onFocusIn({ target, relatedTarget }: FocusEvent): void {
        if (!(target instanceof HTMLElement) || !target.matches("button, a[href]") || this.rowOf(target) < 0) return;
        const isInSearch = relatedTarget instanceof HTMLElement && relatedTarget === this.searchInput;
        (isInSearch ? relatedTarget : this.box).focus({ preventScroll: true });
    }

    private onKeyDown(event: KeyboardEvent): void {
        if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || this.props.loading) return;
        if (!(event.altKey ? this.moveByKey(event) : this.handleKey(event))) return;
        event.preventDefault();
        this.root.setAttribute("data-keys", "");
    }

    /** Whether Alt with an arrow up or down moves the item, where the user may drag it. */
    protected get movesWithKeys(): boolean {
        return true;
    }

    /** What dragging does, for who works with the keyboard. */
    private moveByKey(event: KeyboardEvent): boolean {
        const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
        const item = this.shown[this.active];
        if (!step || !item || !this.movesWithKeys || !this.props.onDrop || !this.drag.isDraggable(item)) return false;
        const target = this.shown[this.active + step];
        const drop: Drop<Item> = { item, items: [item], source: this, target, place: step < 0 ? "before" : "after", event };
        if (target && this.drag.accepts(drop)) {
            this.props.onDrop(drop);
            if (this.active >= 0) this.engine.model.scrollToRowAfterPaint(this.active, "nearest");
        }
        return true;
    }

    /** Does what a key means in a list. Returns whether it means something. */
    protected handleKey(event: KeyboardEvent): boolean {
        const { key, repeat, target } = event;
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
                if (this.isUsable(active) && !repeat) this.enter(active, event);
                return true;
        }
        if (target === this.searchInput) return false;
        if (this.pressed(key)) return true;
        if (key === "Home" || key === "End") {
            this.moveTo(key === "Home" ? this.usableFrom(0, 1) : this.usableFrom(last, -1));
            return true;
        }
        if (key.length !== 1) return false;
        if (key === " " && !this.typeAhead.isTyping) {
            if (this.isUsable(active)) this.pick(active, event);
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

    // Search

    private get searchInput(): HTMLInputElement | undefined {
        const { search } = this.props;
        return typeof search === "object" ? search : this.ownSearch;
    }

    private showOwnSearch(): void {
        if ((this.props.search === true) === (this.ownSearch !== undefined)) return;
        if (this.ownSearch) {
            this.ownSearch.parentElement?.remove();
            this.ownSearch = undefined;
            return;
        }
        const field = document.createElement("label");
        const input = (this.ownSearch = document.createElement("input"));
        field.className = "pk-input pk-list-search";
        input.type = "search";
        input.spellcheck = false;
        input.placeholder = texts.search;
        input.setAttribute("aria-label", texts.search);
        field.append(icon("search"), input);
        this.head.prepend(field);
    }

    private connectSearch(): void {
        this.releaseSearch?.();
        this.releaseSearch = undefined;
        this.showOwnSearch();
        const search = this.searchInput;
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

    /** Enter chooses the first one that is found, or the selected one, when that is found too. */
    private onSearch(): void {
        this.active = -1; // it doesn't go on from where it was
        this.lastPlace = undefined;
        this.filter();
        const start = this.startIndex();
        const isSearching = this.words.length > 0;
        if (isSearching) this.active = start >= 0 && this.isMatch(start) ? start : this.firstFound();
        else this.active = start;
        this.root.toggleAttribute("data-keys", isSearching);
        this.showRows();
        this.engine.model.scrollToRowAfterPaint(Math.max(0, this.active), "nearest");
    }
}

function span(className: string): HTMLElement {
    const element = document.createElement("span");
    element.className = className;
    return element;
}

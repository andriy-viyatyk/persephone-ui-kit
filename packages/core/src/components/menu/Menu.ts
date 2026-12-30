import { Floating, type FloatingProps } from "../../floating/Floating.js";
import { icon, type IconName } from "../../icons/icon.js";

export interface MenuItem {
    label: string;
    onClick?: () => void;
    /** The name of an icon, or an element. */
    icon?: IconName | Element | undefined;
    /** The key that does the same. The menu only shows it. */
    hotKey?: string | undefined;
    disabled?: boolean | undefined;
    /** Deletes something. */
    danger?: boolean | undefined;
    /** `true` has a check mark. `false` is for items that could have one. */
    selected?: boolean | undefined;
    /** There is a line above it. */
    startGroup?: boolean | undefined;
    /** Left out, for a list with items that aren't always there. */
    invisible?: boolean | undefined;
    /** Opens a menu beside it. */
    items?: MenuItem[] | undefined;
}

export interface MenuProps extends FloatingProps {
    /** A function is asked every time the menu opens. */
    items: MenuItem[] | (() => MenuItem[]);
    /** Its name, when the text of the button doesn't say it. */
    label?: string | undefined;
    /** The text in an empty search field. With it a menu of more than 20 items has such a field. */
    search?: string | undefined;
}

/** From this number of items on one searches faster than one reads. */
const SEARCH_FROM = 21;
/** How long the mouse rests on an item until its menu opens, or another one closes. So it can go there across others. */
const SUBMENU_DELAY = 300;
/** Letters typed faster than this are one word. */
const TYPING_PAUSE = 600;

interface Row {
    item: MenuItem;
    element: HTMLElement;
}

let lastId = 0;

/** A list of actions, beside a button, or at the mouse as a context menu. */
export class Menu extends Floating<MenuProps> {
    protected override readonly kind = "menu";
    private readonly list = document.createElement("div");
    private readonly searchField = document.createElement("label");
    private readonly searchInput = document.createElement("input");

    private items: MenuItem[] = [];
    private rows: Row[] = [];
    private active: Row | undefined;
    private typed = "";
    private typedAt = 0;

    private parent: Menu | undefined;
    private submenu: { menu: Menu; row: Row } | undefined;
    private submenuTimer: number | undefined;

    constructor(props: MenuProps) {
        super(document.createElement("div"), props);
        this.mount();
    }

    protected override onMount(): void {
        super.onMount();
        const { root, list, searchField, searchInput } = this;
        root.className = "pk-floating pk-menu";
        list.className = "pk-menu-list";
        list.id = `pk-menu-${++lastId}`;
        list.setAttribute("role", "menu");
        list.tabIndex = -1;
        searchField.className = "pk-input pk-menu-search";
        searchInput.type = "text";
        searchInput.spellcheck = false;
        searchInput.setAttribute("aria-controls", list.id);
        searchField.append(icon("search"), searchInput);
        root.append(list);

        this.listen(root, "keydown", (event) => this.onKeyDown(event));
        this.listen(root, "contextmenu", (event) => event.preventDefault());
        // The focus stays where the keys are handled.
        this.listen(root, "mousedown", (event) => {
            if (event.target !== searchInput) event.preventDefault();
        });
        // pointermove, and not pointerenter: when the list scrolls below a mouse at rest, the keyboard has moved it.
        this.listen(list, "pointermove", (event) => this.onPointerMove(event));
        this.listen(root, "pointerleave", () => this.onPointerLeave());
        this.listen(list, "click", (event) => {
            const row = this.rowOf(event.target);
            if (row) this.choose(row, false);
        });
        this.listen(searchInput, "input", () => {
            this.showRows();
            this.activate(searchInput.value ? this.rows.find(isUsable) : undefined);
        });
        this.showLabel();
    }

    protected override onUpdate(changes: Partial<MenuProps>): void {
        super.onUpdate(changes);
        this.showLabel();
        if (this.isOpen && "items" in changes) this.readItems();
    }

    protected override beforeOpen(): void {
        this.searchInput.value = "";
        this.readItems();
        this.activate(this.rows.find((row) => row.item.selected && isUsable(row)));
    }

    protected override afterOpen(byKeyboard: boolean): void {
        this.list.scrollTop = 0;
        if (byKeyboard && !this.active) this.activate(this.rows.find(isUsable));
        this.active?.element.scrollIntoView({ block: "center" });
        // Fewer items while searching don't make it narrower.
        if (this.searchField.isConnected) this.root.style.minWidth = `${this.root.offsetWidth}px`;
        // A submenu that the mouse opened gets the keyboard when the mouse gets there.
        if (!this.parent || byKeyboard) this.takeFocus();
        window.addEventListener("blur", this.onWindowBlur);
    }

    protected override onClosed(): void {
        window.removeEventListener("blur", this.onWindowBlur);
        clearTimeout(this.submenuTimer);
        this.submenu = undefined;
        this.rows = [];
        this.list.replaceChildren();
        this.root.style.minWidth = "";
    }

    /** As the menus of a desktop program. A board in a frame has no other way to know of a click outside of it. */
    private readonly onWindowBlur = (): void => this.close();

    private takeFocus(): void {
        const target = this.searchField.isConnected ? this.searchInput : this.list;
        if (document.activeElement !== target) target.focus({ preventScroll: true });
    }

    // Rows

    private readItems(): void {
        const { items, search } = this.props;
        this.items = typeof items === "function" ? items() : items;
        const hasSearch = search !== undefined && this.items.filter((item) => !item.invisible).length >= SEARCH_FROM;
        if (hasSearch && !this.searchField.isConnected) this.root.prepend(this.searchField);
        else if (!hasSearch) this.searchField.remove();
        this.searchInput.placeholder = search ?? "";
        this.searchInput.setAttribute("aria-label", search ?? "");
        this.showRows();
    }

    private showRows(): void {
        this.closeSubmenu();
        const words = this.searchInput.value.trim().toLocaleLowerCase();
        const { scrollTop } = this.list;
        const activeLabel = this.active?.item.label;
        const hasIcons = this.items.some((item) => item.icon && !item.invisible);
        const elements: HTMLElement[] = [];
        this.rows = [];
        let isNewGroup = false;
        for (const item of this.items) {
            // The first of a group may be left out; the line is there all the same.
            isNewGroup ||= item.startGroup ?? false;
            if (item.invisible || !item.label.toLocaleLowerCase().includes(words)) continue;
            if (isNewGroup && this.rows.length > 0) elements.push(separator());
            isNewGroup = false;
            const element = rowElement(item, hasIcons);
            element.id = `${this.list.id}-${this.rows.length}`;
            elements.push(element);
            this.rows.push({ item, element });
        }
        this.list.replaceChildren(...elements);
        this.list.scrollTop = scrollTop;
        this.activate(this.rows.find((row) => row.item.label === activeLabel && isUsable(row)));
    }

    private showLabel(): void {
        const { label, button } = this.props;
        const name = label ?? button?.getAttribute("aria-label") ?? button?.textContent?.trim();
        if (name) this.list.setAttribute("aria-label", name);
        else this.list.removeAttribute("aria-label");
    }

    private rowOf(target: EventTarget | null): Row | undefined {
        const element = target instanceof Element ? target.closest(".pk-menu-item") : null;
        return this.rows.find((row) => row.element === element);
    }

    /** The highlighted row: the one that Enter chooses. */
    private activate(row: Row | undefined): void {
        this.active?.element.removeAttribute("data-active");
        this.active = row;
        row?.element.setAttribute("data-active", "");
        for (const holder of [this.list, this.searchInput]) {
            if (row) holder.setAttribute("aria-activedescendant", row.element.id);
            else holder.removeAttribute("aria-activedescendant");
        }
    }

    private choose(row: Row, byKeyboard: boolean): void {
        const { item } = row;
        if (item.disabled) return;
        if (item.items) {
            this.openSubmenu(row, byKeyboard);
            return;
        }
        // First closed: the focus is back when the action opens something of its own.
        let menu: Menu = this;
        while (menu.parent) menu = menu.parent;
        menu.close();
        item.onClick?.();
    }

    // Submenu

    private openSubmenu(row: Row, byKeyboard: boolean): void {
        clearTimeout(this.submenuTimer);
        if (this.submenu?.row !== row) {
            this.closeSubmenu();
            const menu = new Menu({
                items: row.item.items ?? [],
                label: row.item.label,
                search: this.props.search,
                placement: "right-start",
                onClose: () => {
                    row.element.setAttribute("aria-expanded", "false");
                    if (this.submenu?.menu === menu) this.submenu = undefined;
                },
            });
            menu.parent = this;
            menu.gap = 2;
            menu.shift = -5; // its first row is level with this one
            this.submenu = { menu, row };
            row.element.setAttribute("aria-expanded", "true");
            this.activate(row);
            menu.openWith(row.element, byKeyboard);
        } else if (byKeyboard) {
            const { menu } = this.submenu;
            if (!menu.active) menu.activate(menu.rows.find(isUsable));
            menu.takeFocus();
        }
    }

    private closeSubmenu(): void {
        clearTimeout(this.submenuTimer);
        this.submenu?.menu.close();
    }

    // Mouse

    private onPointerMove(event: PointerEvent): void {
        this.parent?.keepSubmenu();
        this.takeFocus();
        const row = this.rowOf(event.target);
        if (!row || row === this.active) return;
        this.activate(isUsable(row) ? row : undefined);
        clearTimeout(this.submenuTimer);
        if (row === this.submenu?.row) return;
        this.submenuTimer = window.setTimeout(() => {
            this.closeSubmenu();
            if (row.item.items && isUsable(row)) this.openSubmenu(row, false);
        }, SUBMENU_DELAY);
    }

    private onPointerLeave(): void {
        clearTimeout(this.submenuTimer);
        this.activate(this.submenu?.row);
    }

    /** The mouse is in it. */
    private keepSubmenu(): void {
        clearTimeout(this.submenuTimer);
        if (this.submenu && this.active !== this.submenu.row) this.activate(this.submenu.row);
    }

    // Keyboard. Escape is handled for everything that is open, in layers.ts.

    private onKeyDown(event: KeyboardEvent): void {
        if (event.defaultPrevented || event.isComposing) return;
        if (event.key === "Tab") {
            // Not prevented: the focus is on the button again, and Tab goes on from there.
            let menu: Menu = this;
            while (menu.parent) menu = menu.parent;
            menu.close();
            return;
        }
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        if (this.handleKey(event.key)) event.preventDefault();
    }

    private handleKey(key: string): boolean {
        const isSearching = document.activeElement === this.searchInput;
        const { active } = this;
        switch (key) {
            case "ArrowDown":
                this.move(1);
                return true;
            case "ArrowUp":
                this.move(-1);
                return true;
            case "PageDown":
                this.movePage(1);
                return true;
            case "PageUp":
                this.movePage(-1);
                return true;
            case "Home":
            case "End":
                if (isSearching) return false;
                this.moveTo(key === "Home" ? this.rows.find(isUsable) : this.rows.findLast(isUsable));
                return true;
            case "ArrowRight":
                if (!active?.item.items || (isSearching && !this.isCaretAt("end"))) return false;
                this.openSubmenu(active, true);
                return true;
            case "ArrowLeft":
                if (!this.parent || (isSearching && !this.isCaretAt("start"))) return false;
                this.close();
                return true;
            case "Enter":
                if (active) this.choose(active, true);
                return true;
        }
        if (isSearching || key.length !== 1) return false;
        if (key === " " && !this.isTyping()) {
            if (active) this.choose(active, true);
        } else this.findByLetter(key);
        return true;
    }

    /** To the next one that can be chosen. After the last comes the first. */
    private move(step: 1 | -1): void {
        const usable = this.rows.filter(isUsable);
        const index = this.active ? usable.indexOf(this.active) : step > 0 ? -1 : 0;
        this.moveTo(usable.at((index + step) % usable.length));
    }

    private movePage(step: 1 | -1): void {
        const usable = this.rows.filter(isUsable);
        const rowsInView = Math.floor(this.list.clientHeight / (this.rows[0]?.element.offsetHeight || 1));
        const index = this.active ? usable.indexOf(this.active) : 0;
        this.moveTo(usable[Math.max(0, Math.min(usable.length - 1, index + step * rowsInView))]);
    }

    private moveTo(row: Row | undefined): void {
        if (!row) return;
        this.closeSubmenu();
        this.activate(row);
        row.element.scrollIntoView({ block: "nearest" });
    }

    private isTyping(): boolean {
        return this.typed !== "" && performance.now() - this.typedAt < TYPING_PAUSE;
    }

    /** Typing goes to the item that begins so; the same letter again goes to the next one with it. */
    private findByLetter(letter: string): void {
        this.typed = (this.isTyping() ? this.typed : "") + letter.toLocaleLowerCase();
        this.typedAt = performance.now();
        const isRepeated = [...this.typed].every((typed) => typed === this.typed[0]);
        const text = isRepeated ? this.typed[0]! : this.typed;
        const usable = this.rows.filter(isUsable);
        const from = this.active ? usable.indexOf(this.active) + (isRepeated ? 1 : 0) : 0;
        const inOrder = [...usable.slice(from), ...usable.slice(0, from)];
        this.moveTo(inOrder.find((row) => row.item.label.toLocaleLowerCase().startsWith(text)));
    }

    private isCaretAt(edge: "start" | "end"): boolean {
        const { selectionStart, selectionEnd, value } = this.searchInput;
        const position = edge === "start" ? 0 : value.length;
        return selectionStart === position && selectionEnd === position;
    }
}

function isUsable(row: Row): boolean {
    return !row.item.disabled;
}

function rowElement(item: MenuItem, hasIcons: boolean): HTMLElement {
    const row = document.createElement("div");
    row.className = "pk-menu-item";
    row.setAttribute("role", item.selected === undefined ? "menuitem" : "menuitemcheckbox");
    if (item.selected !== undefined) row.setAttribute("aria-checked", String(item.selected));
    if (item.disabled) row.setAttribute("aria-disabled", "true");
    if (item.danger) row.dataset.variant = "danger";
    if (hasIcons) {
        const place = span("pk-menu-icon");
        if (item.icon) place.append(typeof item.icon === "string" ? icon(item.icon) : item.icon);
        row.append(place);
    }
    row.append(span("pk-menu-label", item.label));
    if (item.hotKey) row.append(span("pk-menu-key", item.hotKey));
    if (item.selected) row.append(icon("check"));
    if (item.items) {
        row.setAttribute("aria-haspopup", "menu");
        row.setAttribute("aria-expanded", "false");
        row.append(icon("chevron-right"));
    }
    return row;
}

function separator(): HTMLElement {
    const line = document.createElement("div");
    line.className = "pk-menu-separator";
    line.setAttribute("role", "separator");
    return line;
}

function span(className: string, text = ""): HTMLElement {
    const element = document.createElement("span");
    element.className = className;
    element.textContent = text;
    return element;
}

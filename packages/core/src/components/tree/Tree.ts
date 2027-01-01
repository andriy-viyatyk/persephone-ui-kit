import type { RowAlign } from "@persephone-ui/render-grid";
import type { IconName } from "../../icons/icon.js";
import { setAttribute } from "../../label.js";
import { hasWords } from "../../search.js";
import { texts } from "../../texts.js";
import { showArrow } from "../list/arrow.js";
import { List, type ListProps } from "../list/List.js";
import type { ListItem } from "../list/ListBase.js";
import type { Drop, DropSpot } from "../list/rowDrag.js";

export interface TreeItem extends ListItem {
    /** The items in it. With them it is a branch. Those of a heading (`section`) are always shown, below it. */
    items?: TreeItem[] | undefined;
    /** It is a branch also while it has no items: an empty folder, or one whose items are loaded when it is opened. */
    hasItems?: boolean | undefined;
    /** Instead of `icon` while the branch is open. */
    openIcon?: IconName | Element | undefined;
    /** For a page that loads the items itself: it is doing it now. A spinner stands in place of the arrow. */
    loading?: boolean | undefined;
    /**
     * For a page that loads the items itself: why it couldn't. In the open branch stands “Couldn't be loaded”, above the items that it still has, with
     * this as the tooltip, and a button to try again, which calls `loadItems`.
     */
    error?: string | undefined;
}

export interface TreeProps<Item extends TreeItem> extends ListProps<Item> {
    /** The values of the open branches, or "all" for every one that has its items. */
    expanded?: Item["value"][] | "all" | undefined;
    /** Branches were opened or closed. To remember them for the next time. */
    onExpandedChange?: ((expanded: Item["value"][]) => void) | undefined;
    /**
     * An open branch with `hasItems` has no `items`, or the user wants to try again. It returns a promise with the items, which the tree keeps. Or
     * nothing, when the page loads and keeps them itself: then `loading`, `items` and `error` of the branch say how it goes.
     */
    loadItems?: ((branch: Item) => Promise<Item[]> | void) | undefined;
    /** A double click or Enter on a branch calls `onOpenItem` too, instead of opening and closing it. */
    branchesOpenAsItems?: boolean | undefined;
}

/** The distance from one level to the next; `tree.css` has the same. */
const INDENT = 16;
/** So long the mouse rests on a closed branch while dragging until it opens. */
const OPEN_WHILE_DRAGGING = 600;

/** Where an item is. */
interface Place<Item> {
    item: Item;
    parent: Item | undefined;
    level: number;
    /** Among `siblings`, from 0. */
    position: number;
    /** The items with the same parent, itself included. */
    siblings: Item[];
}

/** A row that isn't an item of the page: a branch is empty, or couldn't be loaded. */
interface Note extends TreeItem {
    level: number;
}

/** Items in branches that open and close. Everything else is as in a list. */
export class Tree<Item extends TreeItem = TreeItem, Props extends TreeProps<Item> = TreeProps<Item>> extends List<Item, Props> {
    private places = new Map<Item["value"], Place<Item>>();
    /** Those of the first level. */
    private topItems: Item[] = [];
    /** The items in a branch or below a heading, when they are there. */
    private innerItems = new Map<Item["value"], Item[]>();
    private readonly reportedValues = new Set<Item["value"]>();
    /** Opened (`true`) or closed. */
    private states = new Map<Item["value"], boolean>();
    /** What isn't in `states` is open when it has its items. */
    private isAllOpen = false;

    /** While searching: the items that are found, and all that hold one. */
    private found = new Set<Item["value"]>();
    /** While searching: those that hold one. They are open, unless the user closes them. */
    private holders = new Set<Item["value"]>();
    private searchStates = new Map<Item["value"], boolean>();
    private searchedFor = "";

    private readonly loaded = new Map<Item["value"], Item[]>();
    private readonly loading = new Map<Item["value"], Promise<Item[] | void>>();
    private readonly failed = new Map<Item["value"], unknown>();
    /** Those that the page loads itself, until it gives its items again. When it says nothing about one then, it is asked again. */
    private readonly asked = new Set<Item["value"]>();
    /** The branch that a note belongs to */
    private readonly notes = new WeakMap<ListItem, Item>();
    private opening = 0;

    constructor(props: TreeProps<Item> = {}) {
        super(props);
    }

    /** The values of the open branches, also of those that aren't loaded yet. */
    get expanded(): Item["value"][] {
        const known = [...this.places.values()].filter(({ item }) => this.isBranch(item) && this.isOpen(item, false));
        const unknown = [...this.states].filter(([value, isOpen]) => isOpen && !this.places.has(value));
        return [...known.map(({ item }) => item.value), ...unknown.map(([value]) => value)];
    }

    /** Opens a branch. */
    expand(value: Item["value"]): void {
        const item = this.places.get(value)?.item;
        if (item) this.setOpen(item, true);
    }

    /** Closes a branch. What was open in it is open again when it is opened. */
    collapse(value: Item["value"]): void {
        const item = this.places.get(value)?.item;
        if (item) this.setOpen(item, false);
    }

    /** Opens every branch that has its items. */
    expandAll(): void {
        this.setAll(true);
    }

    /** Closes every branch. */
    collapseAll(): void {
        this.setAll(false);
    }

    /** Loads the items of a branch again. Until they are there, the old ones stay. */
    reload(value: Item["value"]): void {
        const item = this.places.get(value)?.item;
        if (!item) return;
        // An answer that is still on its way may be older than the change that this is for.
        this.loading.delete(value);
        this.asked.delete(value);
        this.load(item);
        this.showBranches();
    }

    override refresh(): void {
        if (!this.isMounted) return;
        this.asked.clear();
        this.readItems();
        super.refresh();
    }

    /** Opens the branches around an item, and brings it into view. */
    override scrollTo(value: Item["value"], align?: RowAlign): void {
        this.openFor(value);
        super.scrollTo(value, align);
    }

    /** As in a list. In an open branch that has nothing to show, “No items” and “Couldn't be loaded” stand for the branch. */
    override itemOf(event: Event): Item | undefined {
        const item = super.itemOf(event);
        return item && (this.notes.get(item) ?? item);
    }

    /** Whether a branch can't be closed: it has no arrow then. For one that holds all others, such as a folder that is shown with its name. */
    protected staysOpen(_branch: Item): boolean {
        return false;
    }

    /** Up and down say nothing about the branch that the item should go into. */
    protected override get movesWithKeys(): boolean {
        return false;
    }

    protected override get roles(): { box: string; row: string } {
        return { box: "tree", row: "treeitem" };
    }

    protected override onMount(): void {
        this.readExpanded();
        this.readItems();
        this.openAround(this.value);
        super.onMount();
        this.root.classList.add("pk-tree");
        this.listen(this.root, "click", (event) => {
            const item = this.isOnArrow(event) ? this.rowItem(event) : undefined;
            if (item) this.toggle(item);
        });
        this.own(() => clearTimeout(this.opening));
        // What comes after the end isn't wanted any more.
        this.own(() => this.loading.clear());
    }

    protected override onUpdate(changes: Partial<Props>): void {
        if ("expanded" in changes) this.readExpanded();
        if ("items" in changes) {
            this.asked.clear();
            this.readItems();
        }
        if (this.goesToValue(changes)) this.openAround(this.value);
        super.onUpdate(changes);
    }

    // Items

    private readExpanded(): void {
        const { expanded } = this.props;
        this.isAllOpen = expanded === "all";
        this.states = new Map(Array.isArray(expanded) ? expanded.map((value) => [value, true]) : []);
    }

    private readItems(): void {
        const places = new Map<Item["value"], Place<Item>>();
        const innerItems = new Map<Item["value"], Item[]>();
        const read = (items: Item[], parent: Item | undefined, level: number): Item[] => {
            const siblings: Item[] = [];
            for (const item of items) {
                const { value } = item;
                // An item that lies in itself would have no end.
                if (places.has(value)) {
                    this.reportRepeated(value);
                    continue;
                }
                places.set(value, { item, parent, level, position: siblings.length, siblings });
                siblings.push(item);
                const inner = (item.items as Item[] | undefined) ?? this.loaded.get(value);
                if (inner) innerItems.set(value, read(inner, item, item.section ? level : level + 1));
            }
            return siblings;
        };
        this.topItems = read(this.props.items ?? [], undefined, 0);
        this.places = places;
        this.innerItems = innerItems;
        for (const map of [this.loaded, this.loading, this.failed]) {
            for (const value of map.keys()) if (!places.has(value)) map.delete(value);
        }
        // In the meantime the page has brought them itself, or says that it couldn't.
        for (const map of [this.loading, this.failed]) {
            for (const value of map.keys()) {
                const { item } = places.get(value)!;
                if (item.items || item.error != null) map.delete(value);
            }
        }
    }

    /** A page that has made a mistake loses one row, and not the whole tree. */
    private reportRepeated(value: Item["value"]): void {
        if (this.reportedValues.has(value)) return;
        this.reportedValues.add(value);
        console.error(`Tree: more than one item has the value "${value}". Only the first one is shown.`);
    }

    /** `undefined` when they aren't loaded. */
    private itemsOf(item: Item): Item[] | undefined {
        return this.innerItems.get(item.value);
    }

    protected isBranch(item: Item): boolean {
        return !item.section && (item.hasItems ?? (this.itemsOf(item)?.length ?? 0) > 0);
    }

    protected isOpen(item: Item, isSearching = this.words.length > 0): boolean {
        if (this.staysOpen(item)) return true;
        if (isSearching) return this.searchStates.get(item.value) ?? this.holders.has(item.value);
        return this.states.get(item.value) ?? (this.isAllOpen && this.itemsOf(item) !== undefined);
    }

    private isLoading(item: Item): boolean {
        return (item.loading ?? false) || this.loading.has(item.value) || this.asked.has(item.value);
    }

    /** Why its items couldn't be loaded, while nobody tries it again. */
    private errorOf(item: Item): unknown {
        return this.isLoading(item) ? undefined : (item.error ?? this.failed.get(item.value));
    }

    /** The item with this value, also in a closed branch. `undefined` when there is none, or it isn't loaded. */
    protected itemWith(value: Item["value"]): Item | undefined {
        return this.places.get(value)?.item;
    }

    /** Whether it is the branch itself, or somewhere in it. */
    protected isIn(item: Item | undefined, branch: Item): boolean {
        for (let at = item; at; at = this.places.get(at.value)?.parent) if (at.value === branch.value) return true;
        return false;
    }

    // What is shown

    protected override find(words: string[]): Item[] {
        const isSearching = words.length > 0;
        const search = words.join(" ");
        if (search !== this.searchedFor) this.searchStates.clear();
        this.searchedFor = search;
        this.found.clear();
        this.holders.clear();
        if (isSearching) this.findIn(this.topItems, words);

        const rows: Item[] = [];
        const add = (items: Item[], isAll: boolean) => {
            for (const item of items) {
                if (!isAll && !this.found.has(item.value)) continue;
                rows.push(item);
                if (!item.section && !(this.isBranch(item) && this.isOpen(item, isSearching))) continue;
                const inner = this.itemsOf(item);
                const error = this.errorOf(item);
                if (error !== undefined) rows.push(this.failedNote(item, error));
                else if (!inner && item.hasItems) this.load(item);
                // A branch that was found itself, and nothing in it: opening it shows everything.
                if (inner) add(inner, isAll || !this.holders.has(item.value));
                const isKnown = inner !== undefined || !(this.props.loadItems || item.loading);
                if (!inner?.length && isKnown && error === undefined && !item.section) rows.push(this.note(item, texts.noItems));
            }
        };
        add(this.topItems, !isSearching);
        return rows;
    }

    private findIn(items: Item[], words: string[]): boolean {
        let hasFound = false;
        for (const item of items) {
            const isHolder = this.findIn(this.itemsOf(item) ?? [], words);
            if (isHolder) this.holders.add(item.value);
            if (!isHolder && (item.section || !hasWords(item.label, words))) continue;
            this.found.add(item.value);
            hasFound = true;
        }
        return hasFound;
    }

    /** Not the branch above it, which only holds what was found. */
    protected override firstFound(): number {
        const index = this.shown.findIndex((_, at) => this.isUsable(at) && this.isMatch(at));
        return index >= 0 ? index : super.firstFound();
    }

    protected override isMatch(index: number): boolean {
        return hasWords(this.shown[index]!.label, this.words);
    }

    protected override isGone(item: Item): boolean {
        return !this.places.has(item.value);
    }

    /** From an item in a branch that is closed now it goes to that branch. */
    protected override findPlace(before: { rows: Item[]; index: number }): number {
        const value = before.rows[before.index]?.value;
        for (let at = value === undefined ? undefined : this.places.get(value); at; at = at.parent && this.places.get(at.parent.value)) {
            const index = this.indexOf(at.item.value);
            if (index >= 0) return index;
        }
        return super.findPlace(before);
    }

    private note(branch: Item, label: string, more: Partial<Note> = {}): Item {
        const level = this.places.get(branch.value)!.level + 1;
        const note: Note = { value: `note ${branch.value}`, label, section: true, level, ...more };
        this.notes.set(note, branch);
        return note as ListItem as Item;
    }

    private failedNote(branch: Item, error: unknown): Item {
        const reason = error instanceof Error ? error.message : error;
        return this.note(branch, texts.notLoaded, {
            tooltip: typeof reason === "string" && reason !== "" ? reason : undefined,
            // Without it nobody would try.
            trailing: this.props.loadItems && (() => {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "pk-button";
                button.dataset.size = "small";
                button.dataset.variant = "quiet";
                button.dataset.name = "try-again";
                button.textContent = texts.tryAgain;
                button.onclick = () => {
                    this.focus();
                    this.reload(branch.value);
                };
                return button;
            }),
        });
    }

    /** The items, the open branches or the search have changed. */
    private showBranches(): void {
        if (!this.isMounted) return;
        this.filter();
        this.showRows();
    }

    // Loading

    /** `find` calls it too, so it never draws at once. */
    private load(branch: Item): void {
        const { value } = branch;
        const { loadItems } = this.props;
        if (!loadItems || this.isLoading(branch)) return;
        this.failed.delete(value);
        // By then the page may have brought them, or the tree has ended.
        const items: Promise<Item[] | void> = Promise.resolve().then(async () => (this.loading.get(value) === items ? loadItems(branch) : undefined));
        this.loading.set(value, items);
        const finish = (keep: () => void) => {
            if (this.loading.get(value) !== items) return;
            this.loading.delete(value);
            keep();
            this.readItems();
            const goes = this.isAwaited;
            if (goes) this.openAround(this.value);
            this.showBranches();
            if (goes) this.goToStart();
        };
        items.then(
            (loaded) => {
                if (loaded) finish(() => this.loaded.set(value, loaded));
                else if (this.loading.get(value) === items) {
                    this.loading.delete(value);
                    this.asked.add(value);
                }
            },
            (error: unknown) => {
                console.error(error);
                finish(() => this.failed.set(value, error ?? ""));
            },
        );
    }

    // Open and close

    private toggle(item: Item): void {
        if (this.isBranch(item)) this.setOpen(item, !this.isOpen(item));
    }

    private setOpen(item: Item, isOpen: boolean): void {
        if (!this.isBranch(item) || this.isOpen(item) === isOpen || (!isOpen && this.staysOpen(item))) return;
        const isSearching = this.words.length > 0;
        (isSearching ? this.searchStates : this.states).set(item.value, isOpen);
        // Opened again, it is tried again.
        if (!isOpen) {
            this.failed.delete(item.value);
            this.asked.delete(item.value);
        } else if (item.error != null && !this.itemsOf(item)) this.load(item);
        this.showBranches();
        if (!isSearching) this.tellExpanded();
    }

    private setAll(isOpen: boolean): void {
        const active = this.shown[this.active];
        const isSearching = this.words.length > 0;
        const states = isSearching ? this.searchStates : this.states;
        if (!isOpen) states.clear();
        for (const { item } of this.places.values()) {
            if (this.isBranch(item) && (!isOpen || this.itemsOf(item))) states.set(item.value, isOpen);
        }
        this.showBranches();
        if (this.shown[this.active] !== active) this.moveTo(this.active);
        if (!isSearching) this.tellExpanded();
    }

    /** So that the item can be seen. Returns whether something was closed. The rows are found afterwards. */
    private openAround(value: Item["value"] | null): boolean {
        let hasChanged = false;
        let at = value === null ? undefined : this.places.get(value)?.parent;
        for (; at; at = this.places.get(at.value)?.parent) {
            if (at.section || this.isOpen(at, false)) continue;
            this.states.set(at.value, true);
            hasChanged = true;
        }
        return hasChanged;
    }

    private openFor(value: Item["value"]): void {
        if (!this.openAround(value)) return;
        this.showBranches();
        this.tellExpanded();
    }

    /** What the user has opened is the present `expanded`. What `update` opens around its `value` isn't, as the page isn't told. */
    private tellExpanded(): void {
        this.props.expanded = this.expanded;
        this.expandedChanged();
    }

    /** Branches were opened or closed, and the rows are drawn: not by `update`, and not for what a search opens. */
    protected expandedChanged(): void {
        this.props.onExpandedChange?.(this.expanded);
    }

    // Choosing

    /** What was selected in a search is still there when the search is over. */
    protected override select(index: number): void {
        const item = this.shown[index]!;
        super.select(index);
        if (this.words.length > 0 && this.value === item.value) this.openFor(item.value);
    }

    protected override openItem(item: Item): void {
        if (this.isBranch(item) && !this.props.branchesOpenAsItems) this.toggle(item);
        else super.openItem(item);
    }

    private isOnArrow(event: Event): boolean {
        return event.target instanceof Element && event.target.closest(".pk-list-arrow") !== null;
    }

    protected override itemAt(event: Event): Item | undefined {
        return this.isOnArrow(event) ? undefined : super.itemAt(event);
    }

    protected override pressed(key: string): boolean {
        if (key !== "ArrowRight" && key !== "ArrowLeft") return false;
        const item = this.shown[this.active];
        if (!item) return true;
        const isOpen = this.isBranch(item) && this.isOpen(item);
        if (key === "ArrowRight") {
            if (!isOpen) this.setOpen(item, true);
            else {
                const next = this.usableFrom(this.active + 1, 1);
                if (this.isIn(this.shown[next], item)) this.moveTo(next);
            }
        } else if (isOpen) this.setOpen(item, false);
        else {
            let parent = this.places.get(item.value)?.parent;
            while (parent && (parent.section || parent.disabled)) parent = this.places.get(parent.value)?.parent;
            if (parent) this.moveTo(this.indexOf(parent.value));
        }
        return true;
    }

    // Rows

    protected override showItem(row: HTMLElement, item: Item): void {
        super.showItem(row, item);
        const place = this.places.get(item.value);
        const isNote = this.notes.has(item);
        const level = isNote ? (item as TreeItem as Note).level : (place?.level ?? 0);
        const isBranch = this.isBranch(item);
        const isOpen = isBranch && this.isOpen(item);
        const isLoading = this.isLoading(item);
        row.style.setProperty("--_pk-level", String(level));
        row.toggleAttribute("data-note", isNote);
        setAttribute(row, "aria-level", item.section ? undefined : String(level + 1));
        setAttribute(row, "aria-posinset", item.section ? undefined : String(place!.position + 1));
        setAttribute(row, "aria-setsize", item.section ? undefined : String(place!.siblings.length));
        setAttribute(row, "aria-expanded", isBranch ? String(isOpen) : undefined);
        setAttribute(row, "aria-busy", isLoading ? "true" : undefined);

        const hasNoArrow = (other: Item): boolean => this.isBranch(other) && this.staysOpen(other);
        // Its place is there when another one beside it has an arrow, or the place for it.
        if (item.section || (hasNoArrow(item) && place!.siblings.every((other) => other.section || hasNoArrow(other)))) showArrow(row, undefined);
        else showArrow(row, !isBranch || hasNoArrow(item) ? "nothing" : isLoading ? "spinner" : isOpen ? "chevron-down" : "chevron-right");
    }

    protected override iconOf(item: Item): ListItem["icon"] {
        return item.openIcon && this.isBranch(item) && this.isOpen(item) ? item.openIcon : item.icon;
    }

    // Dragging

    protected override spotAt(index: number, place: Drop<Item>["place"], x: number): DropSpot<Item> {
        const item = this.shown[index]!;
        const branch = this.notes.get(item);
        let at = this.places.get((branch ?? item).value)!;
        if (branch) return { target: at.item, place: "inside", level: at.level };
        if (place !== "after") return { target: item, place, level: at.level };

        // Below an open branch is above its first item.
        const next = this.shown[index + 1];
        if (next && this.places.get(next.value)?.parent === item) {
            return { target: next, place: "before", level: this.places.get(next.value)!.level };
        }
        // Below the last item of a branch is also below the branch. How far to the left the mouse is says which one.
        const row = this.root.querySelector(".pk-list-row")!.getBoundingClientRect();
        const level = Math.floor((x - row.left) / INDENT) - 1;
        while (at.position === at.siblings.length - 1 && at.parent && !at.parent.section && level < at.level) {
            at = this.places.get(at.parent.value)!;
        }
        return { target: at.item, place, level: at.level };
    }

    protected override accepts(drop: Drop<Item>): boolean {
        if (drop.source !== this) return false;
        return drop.place !== "inside" || (drop.target !== undefined && this.isBranch(drop.target));
    }

    protected override holds(item: Item, other: Item): boolean {
        return this.isIn(other, item);
    }

    protected override dragOver(index: number): void {
        clearTimeout(this.opening);
        const item = this.shown[index];
        if (!item || !this.isBranch(item) || this.isOpen(item)) return;
        this.opening = window.setTimeout(() => this.setOpen(item, true), OPEN_WHILE_DRAGGING);
    }

    private rowItem(event: Event): Item | undefined {
        return this.shown[this.rowOf(event.target)];
    }
}

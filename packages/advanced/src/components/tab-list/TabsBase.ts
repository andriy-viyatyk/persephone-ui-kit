import { type Drop, Menu, type MenuItem, moveItem, restoreFocus, RowDrag, showLabel, View } from "@persephone-ui/core";
import { TabView, type TabItem } from "./TabView.js";

export interface TabsProps {
    items?: TabItem[] | undefined;
    /** The value of the selected tab. */
    value?: TabItem["value"] | null | undefined;
    /** Another tab is selected: by the user, or because the selected one isn't there any more. */
    onChange?: ((value: TabItem["value"], item: TabItem) => void) | undefined;
    /** The user wants to close a tab. The page takes it out of its items, and gives the new ones. */
    onCloseItem?: ((item: TabItem) => void) | undefined;
    /** The user has moved a tab. `items` are all of them in the new order. Without it they can't be moved. */
    onMove?: ((items: TabItem[], moved: TabItem) => void) | undefined;
    /** After the tabs is a button for a new one. */
    onAdd?: (() => void) | undefined;
    /** Beside this button is another one, with a menu. */
    addItems?: MenuItem[] | (() => MenuItem[]) | undefined;
    /** The text of the button, "New tab" without it. */
    addLabel?: string | undefined;
    /** The context menu. `undefined` stands for the empty place after the tabs. */
    menu?: ((item: TabItem | undefined) => MenuItem[]) | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
}

/** What a list and a bar of tabs have in common: selecting, closing and moving them, and their menus. */
export abstract class TabsBase<Props extends TabsProps> extends View<Props> {
    /** Holds the tabs, and nothing else. */
    protected readonly box = document.createElement("div");
    /** In the order of the items. */
    protected views: TabView[] = [];
    private addMenu: Menu | undefined;
    private contextMenu: Menu | undefined;
    /** The selected tab has to be brought into view, as soon as there is room for it. */
    protected hasToScroll = true;
    private releaseLabel: (() => void) | undefined;
    private readonly drag: RowDrag<TabItem>;

    protected constructor(
        props: Props,
        /** The tabs stand beside each other. */
        private readonly isHorizontal: boolean,
    ) {
        super(document.createElement("div"), props);
        this.drag = new RowDrag<TabItem>(this, {
            isHorizontal,
            props: () => ({ draggable: this.props.onMove !== undefined, onDrop: this.props.onMove && ((drop) => this.move(drop)) }),
            rowAt: (target) => this.views.findIndex((view) => target instanceof Node && view.root.contains(target)),
            rowElement: (target) => target.closest(".pk-tab-row")!,
            itemAt: (index) => this.items[index],
            lastRow: () => this.views.length - 1,
            spotAt: (index, place) => ({ target: this.items[index], place, level: 0 }),
            accepts: (drop) => drop.source === this && drop.place !== "inside",
            holds: (item, other) => item.value === other.value,
            dragOver: () => undefined,
            redraw: () => this.views.forEach((view, index) => this.drag.showRow(view.tab, view.item, index)),
        });
    }

    /** The value of the selected tab, or `null`. */
    get value(): TabItem["value"] | null {
        return this.props.value ?? null;
    }

    /** In the order that the user has given them. */
    get items(): TabItem[] {
        return this.props.items ?? [];
    }

    /** The tab that an event in the list is about; `undefined` for the empty place and the button for a new tab. */
    itemOf(event: Event): TabItem | undefined {
        return this.viewAt(event.target)?.item;
    }

    /** Goes to the selected tab, or to the first one. */
    focus(): void {
        (this.viewOf(this.value) ?? this.views[0])?.name.focus({ preventScroll: true });
    }

    override dispose(): void {
        super.dispose();
        for (const view of this.views) view.flyout?.dispose();
        this.addMenu?.dispose();
        this.contextMenu?.dispose();
        this.releaseLabel?.();
    }

    /** The root has its parts already, and the box is in it. */
    protected override onMount(): void {
        const { root, box } = this;
        box.setAttribute("role", "tablist");
        box.setAttribute("aria-orientation", this.isHorizontal ? "horizontal" : "vertical");

        this.listen(box, "click", (event) => this.onClick(event));
        this.listen(box, "keydown", (event) => this.onKeyDown(event));
        this.listen(root, "contextmenu", (event) => this.onContextMenu(event));
        // The middle button closes. The browser would begin to scroll with it.
        this.listen(box, "mousedown", (event) => event.button === 1 && event.preventDefault());
        this.listen(box, "auxclick", (event) => {
            const view = this.viewAt(event.target);
            if (event.button === 1 && view) this.close(view.item);
        });
        this.own(this.drag.start());

        this.showItems();
        this.showAdd();
        this.showName();
    }

    protected override onUpdate(changes: Partial<Props>): void {
        const before = this.views.map((view) => view.item.value);
        const isGone = "items" in changes && !this.items.some(({ value }) => value === this.value);
        // Which one comes instead, unless the page says it: the next one, or, after the last, the one before it.
        const isOpen = isGone && !this.isGiven("value");
        const next = isOpen ? this.nextTo(before, this.value) : undefined;
        if (isOpen) this.props.value = next?.value;

        if ("value" in changes || next) this.hasToScroll = true;
        this.showItems();
        if ("onAdd" in changes || "addItems" in changes || "addLabel" in changes) this.showAdd();
        if ("label" in changes) this.showName();
        if (next) this.props.onChange?.(next.value, next);
    }

    /** The nearest one that was below `value` and is still there, or else the nearest one above it. */
    private nextTo(before: TabItem["value"][], value: TabItem["value"] | null): TabItem | undefined {
        const index = before.indexOf(value!);
        if (index < 0) return undefined;
        for (const other of [...before.slice(index + 1), ...before.slice(0, index).reverse()]) {
            const item = this.items.find((left) => left.value === other);
            if (item) return item;
        }
        return this.items[0];
    }

    // What is seen

    protected showItems(): void {
        const { items, box, value } = this;
        const focused = box.contains(document.activeElement) ? document.activeElement : null;
        const old = new Map(this.views.map((view) => [view.item.value, view]));
        this.views = items.map((item) => old.get(item.value) ?? this.makeView(item));
        const shown = new Set(this.views);
        for (const view of old.values()) if (!shown.has(view)) view.remove();

        // Only those that stand at a wrong place are moved: that takes away the focus, and closes a flyout.
        let place = box.firstElementChild;
        for (const { root, flyout } of this.views) {
            if (root === place) place = place.nextElementSibling;
            else {
                flyout?.collapse();
                box.insertBefore(root, place);
            }
        }

        const groups = this.groupTones();
        const reachable = items.some((item) => item.value === value) ? value : items[0]?.value;
        items.forEach((item, index) => {
            const { group } = item;
            const groupTone = group === undefined ? undefined : groups.get(group);
            const isInGroup = groupTone !== undefined;
            this.views[index]!.show(item, {
                isSelected: item.value === value,
                isReachable: item.value === reachable,
                isClosable: this.props.onCloseItem !== undefined && item.closable !== false,
                groupTone,
                isJoinedBefore: isInGroup && items[index - 1]?.group === group,
                isJoinedAfter: isInGroup && items[index + 1]?.group === group,
            });
        });
        this.views.forEach((view, index) => this.drag.showRow(view.tab, view.item, index));

        if (focused && document.activeElement !== focused) {
            restoreFocus(focused.isConnected ? focused : (this.viewOf(reachable)?.name ?? null));
        }
        this.scrollToSelected();
    }

    /** A new tab; its x calls `close`. */
    protected abstract makeView(item: TabItem): TabView;

    /** Only groups of more than one tab have a line, in one of two tones by turns. */
    private groupTones(): Map<string | number, 0 | 1> {
        const counts = new Map<string | number, number>();
        for (const { group } of this.items) if (group !== undefined) counts.set(group, (counts.get(group) ?? 0) + 1);
        const groups = [...counts].filter(([, count]) => count > 1);
        return new Map(groups.map(([group], index) => [group, index % 2 === 0 ? 0 : 1]));
    }

    /** The button for a new tab, and the one beside it, for which there is `showAddMenu`. */
    protected abstract showAdd(): void;

    protected showAddMenu(button: HTMLElement): void {
        const { addItems } = this.props;
        if (!addItems) return;
        if (this.addMenu) this.addMenu.update({ items: addItems });
        else this.addMenu = new Menu({ button, items: addItems });
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.box, this.props.label, () => this.focus());
    }

    /** Brings the selected tab into view, if `hasToScroll`. */
    protected abstract scrollToSelected(): void;

    // What the user does

    private viewAt(target: EventTarget | null): TabView | undefined {
        return this.views.find((view) => target instanceof Node && view.root.contains(target));
    }

    protected viewOf(value: TabItem["value"] | null | undefined): TabView | undefined {
        return this.views.find((view) => view.item.value === value);
    }

    protected select(item: TabItem): void {
        if (item.value === this.value) return;
        this.props.value = item.value;
        this.hasToScroll = true;
        this.showItems();
        this.props.onChange?.(item.value, item);
    }

    protected close(item: TabItem): void {
        if (item.closable !== false) this.props.onCloseItem?.(item);
    }

    private move(drop: Pick<Drop<TabItem>, "item" | "target" | "place">): void {
        const { items } = this;
        const moved = moveItem(items, drop);
        if (!drop.item || moved.every((item, index) => item === items[index])) return;
        this.props.items = moved;
        this.showItems();
        this.props.onMove?.(moved, drop.item);
    }

    private onClick(event: MouseEvent): void {
        const view = this.viewAt(event.target);
        if (view && !(event.target as Element).closest(".pk-icon-button")) this.select(view.item);
    }

    private onContextMenu(event: MouseEvent): void {
        const { menu } = this.props;
        if (!menu || event.defaultPrevented) return;
        const view = this.viewAt(event.target);
        const items = menu(view?.item);
        event.preventDefault();
        if (items.length === 0) return;
        this.contextMenu ??= new Menu({ items: [], within: this.root, onClose: () => this.markMenuTab(undefined) });
        this.contextMenu.close();
        this.contextMenu.update({ items, label: view?.item.label });
        this.markMenuTab(view);
        const isByKeyboard = event.button !== 2;
        this.contextMenu.open(isByKeyboard && view ? view.name : event);
    }

    private markMenuTab(marked: TabView | undefined): void {
        for (const view of this.views) view.tab.toggleAttribute("data-menu", view === marked);
    }

    private onKeyDown(event: KeyboardEvent): void {
        if (event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.shiftKey) return;
        const view = this.viewAt(event.target);
        if (view && this.handleKey(view, event)) event.preventDefault();
    }

    private handleKey(view: TabView, { key, ctrlKey }: KeyboardEvent): boolean {
        const { views } = this;
        const index = views.indexOf(view);
        const step = key === (this.isHorizontal ? "ArrowRight" : "ArrowDown") ? 1 : key === (this.isHorizontal ? "ArrowLeft" : "ArrowUp") ? -1 : 0;
        if (ctrlKey) {
            const target = views[index + step]?.item;
            if (step === 0 || !this.props.onMove) return false;
            if (target) this.move({ item: view.item, target, place: step > 0 ? "after" : "before" });
            this.hasToScroll = true;
            this.scrollToSelected();
            return true;
        }
        if (key === "Delete") {
            this.close(view.item);
            return true;
        }
        const next =
            step !== 0 ? views.at((index + step) % views.length) : key === "Home" ? views[0] : key === "End" ? views.at(-1) : undefined;
        if (!next) return false;
        this.select(next.item);
        // The page may have put the keyboard into what the tab shows, but the user is still going through the tabs.
        next.name.focus({ preventScroll: true });
        return true;
    }
}

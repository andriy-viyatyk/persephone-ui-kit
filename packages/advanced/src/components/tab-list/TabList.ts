import { type Drop, Menu, type MenuItem, moveItem, restoreFocus, RowDrag, showLabel, type Side, View } from "@persephone-ui/core";
import { advancedTexts } from "../../texts.js";
import { AddRow, TabView, type TabItem } from "./TabView.js";

export interface TabListProps {
    items?: TabItem[] | undefined;
    /** The value of the selected tab. */
    value?: TabItem["value"] | null | undefined;
    /** Another tab is selected: by the user, or because the selected one isn't there any more. */
    onChange?: ((value: TabItem["value"], item: TabItem) => void) | undefined;
    /** The user wants to close a tab. The page takes it out of its items, and gives the new ones. */
    onCloseItem?: ((item: TabItem) => void) | undefined;
    /** The user has moved a tab. `items` are all of them in the new order. Without it they can't be moved. */
    onMove?: ((items: TabItem[], moved: TabItem) => void) | undefined;
    /** Below the tabs is a button for a new one. */
    onAdd?: (() => void) | undefined;
    /** Beside this button is another one, with a menu. */
    addItems?: MenuItem[] | (() => MenuItem[]) | undefined;
    /** The text of the button, "New tab" without it. */
    addLabel?: string | undefined;
    /** The context menu. `undefined` stands for the empty place below the tabs. */
    menu?: ((item: TabItem | undefined) => MenuItem[]) | undefined;
    /** Where a tab of a narrow list grows; "left" when the list is at the right edge of the window. */
    direction?: Extract<Side, "left" | "right"> | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
}

/** Narrower than this, in pixels, only the icons are seen. */
const NARROW = 70;
/** Narrower than this there is no room for the x beside the label. */
const TIGHT = 100;

/** Tabs below each other. As wide as its container; when that is narrow, a tab shows its label above the page. */
export class TabList extends View<TabListProps> {
    private readonly box = document.createElement("div");
    /** In the order of the items. */
    private views: TabView[] = [];
    private readonly addRow = new AddRow();
    private addMenu: Menu | undefined;
    private contextMenu: Menu | undefined;
    private isNarrow = false;
    /** The selected tab has to be brought into view, as soon as the list has a height. */
    private hasToScroll = true;
    private releaseLabel: (() => void) | undefined;

    private readonly drag = new RowDrag<TabItem>(this, {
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

    constructor(props: TabListProps = {}) {
        super(document.createElement("div"), props);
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
        for (const view of this.views) view.flyout.dispose();
        this.addRow.flyout.dispose();
        this.addMenu?.dispose();
        this.contextMenu?.dispose();
        this.releaseLabel?.();
    }

    protected override onMount(): void {
        const { root, box } = this;
        root.className = "pk-tabs";
        box.setAttribute("role", "tablist");
        box.setAttribute("aria-orientation", "vertical");
        root.append(box);

        this.listen(box, "click", (event) => this.onClick(event));
        this.listen(box, "keydown", (event) => this.onKeyDown(event));
        this.listen(root, "contextmenu", (event) => this.onContextMenu(event));
        // The middle button closes. The browser would begin to scroll with it.
        this.listen(box, "mousedown", (event) => event.button === 1 && event.preventDefault());
        this.listen(box, "auxclick", (event) => {
            const view = this.viewAt(event.target);
            if (event.button === 1 && view) this.close(view.item);
        });
        this.addRow.name.onclick = () => this.props.onAdd?.();
        this.own(this.drag.start());

        const sizes = new ResizeObserver(() => this.fit());
        sizes.observe(root);
        this.own(() => sizes.disconnect());

        this.showDirection();
        this.showItems();
        this.showAdd();
        this.showName();
    }

    protected override onUpdate(changes: Partial<TabListProps>): void {
        const before = this.views.map((view) => view.item.value);
        const isGone = "items" in changes && !this.items.some(({ value }) => value === this.value);
        // Which one comes instead, unless the page says it: the next one, or, after the last, the one before it.
        const isOpen = isGone && !this.isGiven("value");
        const next = isOpen ? this.nextTo(before, this.value) : undefined;
        if (isOpen) this.props.value = next?.value;

        if ("value" in changes || next) this.hasToScroll = true;
        this.showItems();
        if ("direction" in changes) this.showDirection();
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

    private showItems(): void {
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
                flyout.collapse();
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
                isJoinedAbove: isInGroup && items[index - 1]?.group === group,
                isJoinedBelow: isInGroup && items[index + 1]?.group === group,
            });
        });
        this.views.forEach((view, index) => this.drag.showRow(view.tab, view.item, index));

        if (focused && document.activeElement !== focused) {
            restoreFocus(focused.isConnected ? focused : (this.viewOf(reachable)?.name ?? null));
        }
        this.scrollToSelected();
    }

    private makeView(item: TabItem): TabView {
        const view = new TabView(item, (closed) => this.close(closed));
        view.flyout.update({ direction: this.direction, disabled: !this.isNarrow });
        return view;
    }

    /** Only groups of more than one tab have a line, in one of two tones by turns. */
    private groupTones(): Map<string | number, 0 | 1> {
        const counts = new Map<string | number, number>();
        for (const { group } of this.items) if (group !== undefined) counts.set(group, (counts.get(group) ?? 0) + 1);
        const groups = [...counts].filter(([, count]) => count > 1);
        return new Map(groups.map(([group], index) => [group, index % 2 === 0 ? 0 : 1]));
    }

    private showAdd(): void {
        const { onAdd, addItems, addLabel } = this.props;
        if (onAdd) this.root.append(this.addRow.root);
        else this.addRow.root.remove();
        this.addRow.show(addLabel ?? advancedTexts.newTab, addItems !== undefined);
        if (addItems && this.addMenu) this.addMenu.update({ items: addItems });
        else if (addItems) {
            this.addMenu = new Menu({ button: this.addRow.more, items: addItems });
            this.addMenu.mount();
        }
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.box, this.props.label, () => this.focus());
    }

    private get direction(): "left" | "right" {
        return this.props.direction ?? "right";
    }

    private showDirection(): void {
        this.root.dataset.direction = this.direction;
        for (const { flyout } of [...this.views, this.addRow]) flyout.update({ direction: this.direction });
    }

    private fit(): void {
        const { root, addRow } = this;
        const width = root.clientWidth;
        if (width === 0) return; // not seen at the moment
        const isNarrow = width < NARROW;
        root.toggleAttribute("data-narrow", isNarrow);
        root.toggleAttribute("data-tight", width < TIGHT);
        root.style.setProperty("--_pk-width", `${width}px`);
        if (isNarrow !== this.isNarrow) {
            this.isNarrow = isNarrow;
            for (const { flyout } of [...this.views, addRow]) flyout.update({ disabled: !isNarrow });
        }
        this.scrollToSelected();
    }

    private scrollToSelected(): void {
        const { root } = this;
        const view = this.viewOf(this.value);
        if (!this.hasToScroll || !view || root.clientHeight === 0) return;
        this.hasToScroll = false;
        const list = root.getBoundingClientRect();
        const row = view.root.getBoundingClientRect();
        // At the ends the edge of the list is seen too.
        if (view === this.views[0]) root.scrollTop = 0;
        else if (row.top < list.top) root.scrollTop -= list.top - row.top;
        else if (row.bottom > list.bottom) root.scrollTop += row.bottom - list.bottom;
    }

    // What the user does

    private viewAt(target: EventTarget | null): TabView | undefined {
        return this.views.find((view) => target instanceof Node && view.root.contains(target));
    }

    private viewOf(value: TabItem["value"] | null | undefined): TabView | undefined {
        return this.views.find((view) => view.item.value === value);
    }

    private select(item: TabItem): void {
        if (item.value === this.value) return;
        this.props.value = item.value;
        this.hasToScroll = true;
        this.showItems();
        this.props.onChange?.(item.value, item);
    }

    private close(item: TabItem): void {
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
        const step = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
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

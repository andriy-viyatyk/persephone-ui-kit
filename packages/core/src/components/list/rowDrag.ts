import type { ListItem } from "./ListBase.js";

/** A row that is dropped, or would be if the mouse button were released now. */
export interface Drop<Item extends ListItem> {
    /** What is dragged. `undefined` for something from outside of the kit, such as files: `event.dataTransfer` has it. */
    item: Item | undefined;
    /** All that are dragged with it, itself among them, in the order of the rows. One, unless the list lets the user select several. */
    items: Item[];
    /** The list or tree that the item comes from. */
    source: object | undefined;
    /** The item it is dropped at. `undefined` for the place below all rows. */
    target: Item | undefined;
    /** Where, seen from the target. Without a target it is "after". */
    place: "before" | "inside" | "after";
    /** Of the mouse, or of the key, when the user has moved it with Alt and an arrow. */
    event: DragEvent | KeyboardEvent;
}

/** What belongs to a place in a row. `level` is how far the line that marks it is indented. */
export type DropSpot<Item extends ListItem> = Pick<Drop<Item>, "target" | "place"> & { level: number };

export interface RowDragProps<Item extends ListItem> {
    /** The user can drag the rows, or those for which it returns `true`. */
    draggable?: boolean | ((item: Item) => boolean) | undefined;
    /** Whether this may be dropped there. Without it only the own rows may: a list between its rows, a tree also in a branch. */
    canDrop?: ((drop: Drop<Item>) => boolean) | undefined;
    /** Something was dropped. The page changes its items, for example with `moveItem`, and gives the new ones. */
    onDrop?: ((drop: Drop<Item>) => void) | undefined;
    /**
     * A row begins to be dragged. `event.dataTransfer.setData(…)` makes it known to something that isn't of the kit: with "text/plain" its text can
     * be dropped into an input or an editor. Without it nothing else takes the row.
     */
    onDragStart?: ((item: Item, event: DragEvent) => void) | undefined;
}

/** What the list does for it. */
export interface DragRows<Item extends ListItem> {
    /** The rows stand beside each other, such as tabs: "before" is at the left of one. */
    isHorizontal?: boolean;
    props(): RowDragProps<Item>;
    /** -1 below the rows, `undefined` where nothing can be dropped. */
    rowAt(target: EventTarget | null): number | undefined;
    /** The element of the row that `target` is in. */
    rowElement(target: Element): Element;
    itemAt(index: number): Item | undefined;
    lastRow(): number;
    spotAt(index: number, place: Drop<Item>["place"], x: number): DropSpot<Item>;
    accepts(drop: Drop<Item>): boolean;
    holds(item: Item, other: Item): boolean;
    /** What goes along when this row is dragged, itself included. Without it only the row. */
    draggedWith?(item: Item): Item[];
    dragOver(index: number): void;
    redraw(): void;
}

/** The place that is marked: in, above or below this row. */
interface Mark {
    index: number;
    place: Drop<ListItem>["place"];
    level: number;
}

/** So near to its edge, as a part of its height or width, a place is above or below a row, and not in it. */
const EDGE = 0.25;

/** One at a time, in the whole page: from one list it can go to another. */
let dragged: { source: object; item: ListItem; items: ListItem[] } | undefined;

/** Dragging rows, in a list, to another list, and from outside. It uses the drag and drop of the browser. */
export class RowDrag<Item extends ListItem> {
    private mark: Mark | undefined;
    private hovered = -1;

    constructor(
        private readonly list: { readonly root: HTMLElement },
        private readonly rows: DragRows<Item>,
    ) {}

    /** Listens until the returned function is called. */
    start(): () => void {
        const { root } = this.list;
        const stop = new AbortController();
        const { signal } = stop;
        root.addEventListener("dragstart", (event) => this.onStart(event), { signal });
        root.addEventListener("dragover", (event) => this.onOver(event), { signal });
        root.addEventListener("drop", (event) => this.onDrop(event), { signal });
        root.addEventListener(
            "dragleave",
            (event) => {
                if (!(event.relatedTarget instanceof Node && root.contains(event.relatedTarget))) this.leave();
            },
            { signal },
        );
        return () => {
            stop.abort();
            this.leave();
        };
    }

    isDraggable(item: Item): boolean {
        const { draggable } = this.rows.props();
        return !item.disabled && !item.section && Boolean(typeof draggable === "function" ? draggable(item) : draggable);
    }

    accepts(drop: Drop<Item>): boolean {
        const { canDrop } = this.rows.props();
        return canDrop ? canDrop(drop) : this.rows.accepts(drop);
    }

    /** What a drawn row shows of it. */
    showRow(row: HTMLElement, item: Item, index: number): void {
        if (this.isDraggable(item)) row.draggable = true;
        else row.removeAttribute("draggable");
        row.toggleAttribute("data-dragged", dragged?.source === this.list && dragged.items.some(({ value }) => value === item.value));
        const mark = this.mark?.index === index ? this.mark : undefined;
        if (mark) row.dataset.drop = mark.place;
        else delete row.dataset.drop;
        row.style.setProperty("--_pk-drop-level", mark ? String(mark.level) : null);
    }

    private onStart(event: DragEvent): void {
        const item = this.rows.itemAt(this.rows.rowAt(event.target) ?? -1);
        // A link or a selected text in a row is dragged by the browser.
        if (!item || !(event.target instanceof HTMLElement) || !event.target.draggable || !event.dataTransfer) return;
        const items = this.rows.draggedWith?.(item) ?? [item];
        event.dataTransfer.effectAllowed = "copyMove";
        if (items.length > 1) showCount(items.length, event.dataTransfer);
        this.rows.props().onDragStart?.(item, event);
        if (event.defaultPrevented) return;
        dragged = { source: this.list, item, items };
        // The browser takes its picture of the row now, so the row gets pale only after that.
        requestAnimationFrame(() => this.rows.redraw());

        // While the list scrolls, its row may leave the page, and then it never hears of the end. No pointer moves during
        // a drag, so the first one that does says the same.
        const ended = new AbortController();
        const end = () => {
            ended.abort();
            dragged = undefined;
            this.rows.redraw();
        };
        event.target.addEventListener("dragend", end, { signal: ended.signal });
        document.addEventListener("pointermove", end, { signal: ended.signal });
    }

    private onOver(event: DragEvent): void {
        if (!this.rows.props().onDrop) return;
        const found = this.find(event);
        if (found) {
            event.preventDefault();
            event.stopPropagation();
        }
        this.show(found?.mark);
    }

    private onDrop(event: DragEvent): void {
        const found = this.rows.props().onDrop && this.find(event);
        this.leave();
        if (!found) return;
        event.preventDefault();
        event.stopPropagation();
        this.rows.props().onDrop?.(found.drop);
    }

    /** The first place that is allowed, the nearest one to the mouse before the others. */
    private find(event: DragEvent): { drop: Drop<Item>; mark: Mark } | undefined {
        const index = this.rows.rowAt(event.target);
        const { dataTransfer } = event;
        if (index === undefined || !dataTransfer) return;
        const { source } = dragged ?? {};
        const item = dragged?.item as Item | undefined;
        const items = (dragged?.items ?? []) as Item[];
        dataTransfer.dropEffect = item ? "move" : "copy";
        if (index < 0) {
            this.hover(-1);
            const drop: Drop<Item> = { item, items, source, target: undefined, place: "after", event };
            return this.accepts(drop) ? { drop, mark: { index: this.rows.lastRow(), place: "after", level: 0 } } : undefined;
        }
        const row = this.rows.rowElement(event.target as Element).getBoundingClientRect();
        const part = this.rows.isHorizontal ? (event.clientX - row.left) / row.width : (event.clientY - row.top) / row.height;
        const nearest = part < 0.5 ? "before" : "after";
        const other = part < 0.5 ? "after" : "before";
        const isInMiddle = part >= EDGE && part <= 1 - EDGE;
        this.hover(isInMiddle ? index : -1);
        for (const place of isInMiddle ? (["inside", nearest, other] as const) : ([nearest, "inside", other] as const)) {
            const spot = this.rows.spotAt(index, place, event.clientX);
            const drop: Drop<Item> = { item, items, source, target: spot.target, place: spot.place, event };
            const isItself = source === this.list && items.some((one) => spot.target && this.rows.holds(one, spot.target));
            if (!isItself && this.accepts(drop)) return { drop, mark: { index, place, level: spot.level } };
        }
        return undefined;
    }

    private leave(): void {
        this.hover(-1);
        this.show(undefined);
    }

    private hover(index: number): void {
        if (index === this.hovered) return;
        this.hovered = index;
        this.rows.dragOver(index);
    }

    private show(mark: Mark | undefined): void {
        const before = this.mark;
        if (before?.index === mark?.index && before?.place === mark?.place && before?.level === mark?.level) return;
        this.mark = mark;
        this.list.root.toggleAttribute("data-drop", mark !== undefined);
        this.rows.redraw();
    }
}

/** At the mouse, instead of a picture of the one row that it began with. */
function showCount(count: number, dataTransfer: DataTransfer): void {
    const sign = document.createElement("div");
    sign.className = "pk-drag-count";
    sign.textContent = String(count);
    document.body.append(sign);
    dataTransfer.setDragImage(sign, -12, -4);
    // The browser takes its picture right after this event.
    setTimeout(() => sign.remove());
}

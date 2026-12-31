import { icon, MultiList, Popover, widestRow, type Drop, type MultiListItem } from "@persephone-ui/core";
import type { AVGridModel } from "../model/AVGridModel.js";
import { gridTexts } from "../texts.js";
import type { Column } from "../types.js";

export interface ColumnsButtonOptions<R = any> {
    /** The grid whose columns it shows. */
    model: AVGridModel<R>;
    /** A text on the button, such as "Columns". Without it, it has only the icon. */
    label?: string | undefined;
    className?: string | undefined;
    /** Written as `data-name`, for tests and agents. */
    name?: string | undefined;
}

/** From so many columns on the list has a search. */
const SEARCH_FROM = 12;
/** The list is no higher than this; more scrolls. */
const MAX_ROWS = 14;

/** A button that opens a list of all columns, in which the user shows, hides and orders them. The grid follows at once. */
export class ColumnsButton<R = any> {
    readonly element = document.createElement("button");
    private readonly model: AVGridModel<R>;
    private readonly popover: Popover;
    private readonly content = document.createElement("div");
    private readonly resetButton = document.createElement("button");
    private readonly subscription: { unsubscribe: () => void };
    private list: MultiList | undefined;
    private destroyed = false;

    constructor({ model, label, className, name }: ColumnsButtonOptions<R>) {
        const { element, content, resetButton } = this;
        this.model = model;
        element.type = "button";
        element.className = [label ? "pk-button" : "pk-icon-button", className].filter(Boolean).join(" ");
        element.dataset.type = "columns-button";
        if (name) element.dataset.name = name;
        element.append(icon("columns"), ...(label ? [label] : []));
        if (!label) {
            element.title = gridTexts.columns;
            element.setAttribute("aria-label", gridTexts.columns);
        }

        content.className = "pk-grid-columns";
        const footer = document.createElement("div");
        footer.className = "pk-grid-columns-buttons";
        resetButton.type = "button";
        resetButton.className = "pk-button";
        resetButton.dataset.variant = "quiet";
        resetButton.dataset.action = "reset";
        resetButton.textContent = gridTexts.resetColumns;
        resetButton.addEventListener("click", () => {
            this.model.models.columns.reset();
            // It is disabled now, and a disabled button loses the focus.
            this.list?.focus();
        });
        footer.append(resetButton);
        content.append(footer);

        this.popover = new Popover({
            button: element,
            content,
            label: gridTexts.columns,
            placement: "bottom-end",
            onOpen: () => this.onOpen(),
            onClose: () => this.onClose(),
        });
        this.popover.root.classList.add("pk-grid-columns-popover");
        this.subscription = model.events.onColumnsChanged.subscribe(() => this.refresh());
    }

    destroy(): void {
        if (this.destroyed) return;
        this.destroyed = true;
        this.subscription.unsubscribe();
        this.popover.dispose();
        this.element.remove();
    }

    private onOpen(): void {
        if (this.model.disposed) return this.popover.close();
        const items = this.items();
        const list = (this.list = new MultiList({
            label: gridTexts.columns,
            items,
            value: this.shownKeys(),
            search: items.length >= SEARCH_FROM,
            maxRows: MAX_ROWS,
            scrollbar: "always",
            // The places between those that are found can't be seen.
            draggable: (item) => !this.isSearching && this.isMovable(this.columnOf(item)),
            canDrop: (drop) => this.canDrop(drop),
            onDrop: (drop) => this.move(drop),
            onChange: (value) => this.show(value as string[]),
        }));
        this.content.prepend(widestRow(items, true), list.mount());
        list.root.addEventListener("input", () => this.content.toggleAttribute("data-searching", this.isSearching));
        this.refresh();
        this.model.flags.columnsPopover?.close();
        this.model.flags.columnsPopover = this.popover;
        list.focus();
    }

    private onClose(): void {
        this.list?.dispose();
        this.list = undefined;
        this.content.replaceChildren(this.content.lastElementChild!);
        this.content.removeAttribute("data-searching");
        if (this.model.flags.columnsPopover === this.popover) this.model.flags.columnsPopover = undefined;
    }

    private refresh(): void {
        this.list?.update({ items: this.items(), value: this.shownKeys() });
        this.resetButton.disabled = !this.model.models.columns.arrangement.isChanged;
    }

    private get isSearching(): boolean {
        return Boolean(this.list?.root.querySelector<HTMLInputElement>("input[type=search]")?.value.trim());
    }

    /**
     * Not the checkbox of the rows and row numbers, and not a column with buttons: one without a name that the user can't hide. Any other
     * column without a name is there, such as the first one of a CSV file, or it couldn't be hidden and brought back.
     */
    private get columns(): Column<R>[] {
        return this.model.options.columns.filter((column) => !column.isStatusColumn && (column.hideable !== false || hasName(column)));
    }

    private shownKeys(): string[] {
        return this.columns.filter((column) => !column.hidden).map(({ key }) => String(key));
    }

    private items(): MultiListItem[] {
        const { columns } = this;
        // Without any column there would be no header, and a grid that looks broken.
        const isLast = columns.filter((column) => !column.hidden).length === 1;
        return columns.map((column) => {
            const locked = (column.hideable === false || isLast) && !column.hidden;
            return {
                value: String(column.key),
                label: nameOf(column),
                locked,
                tooltip: locked ? (isLast ? gridTexts.lastColumn : gridTexts.fixedColumn) : undefined,
                trailing: this.trailingOf(column),
            };
        });
    }

    private trailingOf(column: Column<R>): string | (() => Element) | undefined {
        if (column.group !== undefined) return column.group;
        if (column.pinned) return pin;
        return this.isMovable(column) ? handle : undefined;
    }

    private columnOf(item: MultiListItem | undefined): Column<R> | undefined {
        return item && this.model.models.columns.columnByKey(String(item.value));
    }

    /** As in the header: pinned columns keep to their edge, and with groups the order is the page's. */
    private isMovable(column: Column<R> | undefined): boolean {
        return column !== undefined && !column.pinned && this.model.reorderEnabled();
    }

    private canDrop({ item, target, source, place }: Drop<MultiListItem>): boolean {
        if (source !== this.list || place === "inside" || !this.isMovable(this.columnOf(item))) return false;
        const at = this.columnOf(target);
        if (this.isMovable(at)) return true;
        // Between the pinned columns and the others
        const { columns } = this;
        const next = at && columns[columns.indexOf(at) + (place === "after" ? 1 : -1)];
        return next !== undefined && this.isMovable(next);
    }

    private move({ item, target, place }: Drop<MultiListItem>): void {
        const keys = this.model.options.columns.map(({ key }) => String(key));
        const sourceKey = String(item?.value);
        const left = keys.filter((key) => key !== sourceKey);
        left.splice(left.indexOf(String(target?.value)) + (place === "after" ? 1 : 0), 0, sourceKey);
        // The event says it as the header does: the column whose place it takes.
        const targetKey = keys[left.indexOf(sourceKey)]!;
        if (targetKey !== sourceKey) this.model.events.onColumnsReorder.send({ sourceKey, targetKey });
    }

    private show(keys: string[]): void {
        // A click with Shift may clear all of them.
        if (keys.length === 0) this.refresh();
        else this.model.models.columns.show(new Map(this.columns.map(({ key }) => [String(key), keys.includes(String(key))])));
    }
}

const hasName = ({ name, key }: Column<any>): boolean => (name ?? String(key)).trim() !== "";
const nameOf = (column: Column<any>): string => (hasName(column) ? (column.name ?? String(column.key)) : `(${String(column.key)})`);
const pin = (): Element => icon("pin");
const handle = (): Element => {
    const element = icon("drag-handle");
    element.classList.add("pk-grid-columns-handle");
    return element;
};

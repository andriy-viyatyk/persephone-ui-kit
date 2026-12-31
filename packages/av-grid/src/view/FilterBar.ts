import { icon } from "@persephone-ui/core";
import { conditionText, isBuiltInType, readCondition } from "../filterCondition.js";
import { shownName } from "../gridUtils.js";
import { gridTexts } from "../texts.js";
import type { AVGridModel } from "../model/AVGridModel.js";
import type { Column, Filter, FilterBarParts } from "../types.js";
import { ColumnsButton } from "./ColumnsButton.js";
import { showFilterPopover } from "./FilterPopover.js";

export interface FilterBarOptions<R = any> extends FilterBarParts {
    /** The grid whose filters it shows. */
    model: AVGridModel<R>;
    className?: string;
    /** Written as `data-name`, for tests and agents. */
    name?: string;
}

/** What the filter bar shows for a filter. */
export interface FilterChipText {
    /** The name of the column. */
    name: string;
    /** The condition, short enough for a tag: `Open, Waiting +2`. */
    values: string;
    /** For the tooltip: the name, and all values. */
    title: string;
}

/** The text of a filter as the filter bar shows it, for a page that draws its own. */
export function describeFilter<R>(model: AVGridModel<R>, filter: Filter): FilterChipText {
    // Of all columns: a filter on a hidden one is still a filter.
    const column = model.models.columns.columnByKey(filter.columnKey);
    const name = shownName(filter.columnName, filter.columnKey);
    const { short, full } = textOf(filter, column);
    const own = ownLabel(model, filter, column, short);
    return { name, values: own ?? short, title: `${name}: ${own ?? full}` };
}

function textOf<R>(filter: Filter, column: Column<R> | undefined): { short: string; full: string } {
    const { value, type, displayFormat } = filter;
    const definition = column?.filter;
    if (!definition) {
        // The column's own filter, but the column is gone, and nobody else can read its value.
        if (type !== undefined && !isBuiltInType(type)) return { short: type, full: type };
        const from = { displayFormat, filterPresets: column?.filterPresets };
        const condition = readCondition(value, "value", from);
        return condition ? conditionText(condition, from) : { short: "", full: "" };
    }
    let text: string;
    try {
        text = definition.label(value, column);
    } catch (error) {
        console.warn(`av-grid: the "${definition.name}" filter's \`label\` threw for column "${filter.columnKey}":`, error);
        text = definition.name;
    }
    return { short: text, full: text };
}

/** What `filterLabel` of the page says, if anything. */
function ownLabel<R>(model: AVGridModel<R>, filter: Filter, column: Column<R> | undefined, text: string): string | undefined {
    try {
        const label = model.options.filterLabel?.(filter, column, text);
        return typeof label === "string" ? label : undefined;
    } catch (error) {
        console.warn(`av-grid: \`filterLabel\` threw for column "${filter.columnKey}":`, error);
        return undefined;
    }
}

interface Chip {
    element: HTMLElement;
    editButton: HTMLButtonElement;
    /** What it was made from. While that is the same, the element stays, and with it the focus. */
    made: string;
}

/** The filters of a grid as tags. A click on one opens it, its x removes it. */
export class FilterBar<R = any> {
    readonly element = document.createElement("div");
    private readonly model: AVGridModel<R>;
    private readonly clearButton: HTMLButtonElement | undefined;
    private readonly columnsButton: ColumnsButton<R> | undefined;
    private readonly chips = new Map<string, Chip>();
    private pinned: readonly string[];
    private openKey: string | undefined;
    private destroyed = false;
    private readonly subscription: { unsubscribe: () => void };

    constructor(options: FilterBarOptions<R>) {
        const { element } = this;
        this.model = options.model;
        this.pinned = [...new Set(options.pinned)];
        element.className = ["pk-grid-filter-bar", options.className].filter(Boolean).join(" ");
        element.dataset.type = "filter-bar";
        if (options.name) element.dataset.name = options.name;
        if (options.clearButton !== false) {
            const button = (this.clearButton = newButton("pk-button", "clear-all"));
            button.dataset.variant = "quiet";
            button.dataset.size = "small";
            button.textContent = gridTexts.clearAllFilters;
            element.append(button);
        }
        if (options.columnsButton) this.columnsButton = new ColumnsButton<R>({ model: this.model, className: "pk-push" });
        element.addEventListener("click", this.onClick);
        this.subscription = this.model.events.onFiltersChanged.subscribe(this.refresh);
        this.refresh();
    }

    setPinned(keys: readonly string[] | undefined): void {
        const next = [...new Set(keys)];
        if (next.join("\0") === this.pinned.join("\0")) return;
        this.pinned = next;
        this.refresh();
    }

    destroy(): void {
        if (this.destroyed) return;
        this.destroyed = true;
        this.element.removeEventListener("click", this.onClick);
        this.subscription.unsubscribe();
        // Only its own: the header or another bar may have opened the one that is open.
        const { filterPopover } = this.model.flags;
        if (this.openKey !== undefined && filterPopover?.columnKey === this.openKey) filterPopover.close();
        this.chips.clear();
        this.columnsButton?.destroy();
        this.element.remove();
    }

    /** Shows what the grid has now. It is called whenever the filters change. */
    refresh = (): void => {
        if (this.destroyed) return;
        const { filters, columns } = this.model.models;
        const set = new Map(filters.filters.map((filter) => [filter.columnKey, filter]));
        const pinned = this.pinned.filter((key) => columns.columnByKey(key));
        const keys = [...new Set([...pinned, ...set.keys()])];

        // Moving an element takes the focus from it, and one that is removed has lost it.
        const focused = this.element.contains(document.activeElement) ? document.activeElement : null;
        const before = [...this.chips.values()];
        const place = before.findIndex(({ element }) => element.contains(focused));

        const chips = keys.map((key) => this.chipOf(key, set.get(key), pinned.includes(key)));
        this.chips.clear();
        keys.forEach((key, index) => this.chips.set(key, chips[index]!));
        const buttons = [this.clearButton, this.columnsButton?.element].filter((button) => button !== undefined);
        this.element.replaceChildren(...chips.map(({ element }) => element), ...buttons);
        this.element.hidden = keys.length === 0 && !this.columnsButton;
        if (this.clearButton) this.clearButton.hidden = set.size === 0;
        this.showOpen();

        if (!focused) return;
        if (place < 0) return this.focusOn(focused as HTMLElement);
        const key = before[place]!.element.dataset.columnKey!;
        const chip = this.chips.get(key) ?? chips[Math.min(place, chips.length - 1)];
        const isOnRemove = (focused as HTMLElement).dataset.action === "remove";
        this.focusOn((isOnRemove ? chip?.element.querySelector<HTMLElement>('[data-action="remove"]') : undefined) ?? chip?.editButton);
    };

    private chipOf(key: string, filter: Filter | undefined, isPinned: boolean): Chip {
        const name = shownName(this.model.models.filters.filterOrDefault(key).columnName, key);
        const text = filter ? describeFilter(this.model, filter) : { name, values: "", title: "" };
        const made = JSON.stringify([text, filter !== undefined, isPinned]);
        const chip = this.chips.get(key);
        return chip?.made === made ? chip : newChip(key, text, filter !== undefined, isPinned, made);
    }

    private showOpen(): void {
        for (const [key, { editButton }] of this.chips) editButton.setAttribute("aria-expanded", String(key === this.openKey));
    }

    /** Without anything left here the keyboard goes on in the grid. */
    private focusOn(element: HTMLElement | undefined): void {
        if (element?.isConnected && !element.hidden) element.focus({ preventScroll: true });
        else this.model.focusGrid();
    }

    private onClick = (event: MouseEvent): void => {
        const button = (event.target as Element | null)?.closest<HTMLElement>("[data-action]");
        if (!button || !this.element.contains(button)) return;
        const { filters } = this.model.models;
        const key = button.closest<HTMLElement>("[data-column-key]")?.dataset.columnKey;
        if (button.dataset.action === "clear-all") filters.clearFilters();
        else if (key === undefined) return;
        else if (button.dataset.action === "remove") filters.removeFilter(key);
        else void this.edit(key, button);
    };

    private async edit(key: string, anchor: Element): Promise<void> {
        const { flags } = this.model;
        if (flags.filterPopover?.columnKey === key) {
            flags.filterPopover.close();
            return;
        }
        this.openKey = key;
        this.showOpen();
        await showFilterPopover(this.model, key, { anchor });
        // Another tag may have been clicked meanwhile.
        if (this.openKey === key) {
            this.openKey = undefined;
            this.showOpen();
        }
        // The tag to which the popover gives the focus back is replaced, when its filter has changed.
        const { activeElement, body } = document;
        if (!this.destroyed && (!activeElement || activeElement === body)) this.focusOn(this.chips.get(key)?.editButton);
    }
}

function newChip(key: string, text: FilterChipText, isSet: boolean, isPinned: boolean, made: string): Chip {
    const element = document.createElement("span");
    element.className = "pk-tag pk-grid-filter-chip";
    element.dataset.columnKey = key;
    element.toggleAttribute("data-pinned", isPinned);
    element.toggleAttribute("data-set", isSet);

    const editButton = newButton("pk-grid-filter-edit", "edit");
    editButton.setAttribute("aria-haspopup", "dialog");
    if (text.title) editButton.title = text.title;
    const name = document.createElement("span");
    name.className = "pk-grid-filter-name";
    name.textContent = isSet ? `${text.name}:` : text.name;
    editButton.append(name);
    element.append(editButton);
    if (!isSet) {
        editButton.append(icon("chevron-down"));
        return { element, editButton, made };
    }
    const values = document.createElement("span");
    values.className = "pk-grid-filter-condition";
    values.textContent = text.values;
    editButton.append(values);
    const removeButton = newButton("pk-tag-remove", "remove");
    removeButton.setAttribute("aria-label", gridTexts.removeFilter(text.name));
    removeButton.append(icon("close"));
    element.append(removeButton);
    return { element, editButton, made };
}

function newButton(className: string, action: string): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.dataset.action = action;
    return button;
}

import { icon, widestRow } from "@persephone-ui/core";
import { valueKey, valueLabel } from "../cellValue.js";
import { optionText } from "../filterCondition.js";
import { gridTexts } from "../texts.js";
import type { AVGridModel } from "../model/AVGridModel.js";
import type { Column, DisplayOption, FilterOptions, FilterValuesPreset } from "../types.js";
import { ValueList, type ValueItem } from "./ValueList.js";

/** The list is as high as this many rows, at least and at most, until the user makes the popover larger. */
const MIN_ROWS = 4;
const MAX_ROWS = 10;
/** What stands between the values of a pasted list. No comma, because names have one. */
const BETWEEN_VALUES = /[\r\n\t;]+/;

export interface ValuesPartOptions<R> {
    model: AVGridModel<R>;
    columnKey: string;
    column: Column<R> | undefined;
    ticked: readonly DisplayOption[];
    /** Rows above the list. */
    presets?: readonly FilterValuesPreset[];
    onChange: (ticked: DisplayOption[]) => void;
    /** The user has clicked on one of the presets. */
    onPreset?: (values: DisplayOption[]) => void;
}

/** The values of a column with a checkbox each, for "is any of" and "is none of". */
export class ValuesPart<R> {
    readonly element = document.createElement("div");
    private readonly input = document.createElement("input");
    private readonly box = document.createElement("div");
    private readonly addButton = document.createElement("button");
    private readonly moreText = document.createElement("div");
    private readonly list: ValueList;

    /** The values that the grid or the page offers. */
    private offered: DisplayOption[] = [];
    /** All that have been offered or ticked, by the number that the list knows them by. */
    private readonly known: DisplayOption[] = [];
    private readonly numbers = new Map<unknown, number>();
    private ticked: number[];
    /** Stand above the others: those that were ticked when the popover opened, or have been pasted. */
    private first: number[];
    private rows = MIN_ROWS;
    /** An answer that was overtaken by a newer one, or comes after the end, is dropped. */
    private request = 0;

    constructor(private readonly options: ValuesPartOptions<R>) {
        const { element, input, box, addButton } = this;
        this.ticked = options.ticked.map((option) => this.numberOf(option));
        this.first = [...this.ticked];

        element.className = "pk-grid-filter-values";
        const field = document.createElement("label");
        field.className = "pk-input";
        input.type = "search";
        input.spellcheck = false;
        input.placeholder = gridTexts.filterSearch;
        input.setAttribute("aria-label", gridTexts.filterSearch);
        field.append(icon("search"), input);

        this.list = new ValueList({
            search: input,
            selectAll: true,
            label: options.column?.name ?? options.columnKey,
            value: this.ticked,
            onChange: (ticked) => {
                this.ticked = ticked;
                this.report();
            },
        });
        addButton.type = "button";
        addButton.className = "pk-button pk-grid-filter-add";
        addButton.hidden = true;
        addButton.addEventListener("click", () => this.addTyped());
        box.className = "pk-grid-filter-list";
        // Before the list, which listens for the keys of the input too.
        input.addEventListener("keydown", (event) => this.onKeyDown(event));
        input.addEventListener("paste", (event) => this.onPaste(event));
        box.append(this.list.mount(), addButton);
        this.moreText.className = "pk-grid-filter-more";
        this.moreText.textContent = gridTexts.filterMore;
        this.moreText.hidden = true;
        element.append(...this.presetRows(), field, box, this.moreText);
        // After the list has searched.
        input.addEventListener("input", () => this.onSearch());
        this.load();
    }

    focus(): void {
        this.input.focus({ preventScroll: true });
    }

    dispose(): void {
        this.request++;
        this.list.dispose();
    }

    private presetRows(): HTMLElement[] {
        const { presets = [], onPreset } = this.options;
        if (!presets.length) return [];
        const rows = document.createElement("div");
        rows.className = "pk-grid-filter-presets";
        for (const { label, values, icon: name } of presets) {
            const row = document.createElement("button");
            const text = document.createElement("span");
            row.type = "button";
            row.className = "pk-list-item";
            row.disabled = values.length === 0; // it would show all rows
            text.className = "pk-list-label";
            text.textContent = label;
            row.append(...(name ? [icon(name)] : []), text);
            row.addEventListener("click", () => onPreset?.(values.map((value) => this.presetOption(value))));
            rows.append(row);
        }
        return [rows];
    }

    /** With its name, when the list knows one. */
    private presetOption(value: any): DisplayOption {
        if (value !== null && typeof value === "object" && "value" in value) return value;
        const number = this.numbers.get(valueKey(value));
        const { displayFormat } = this.options.column ?? {};
        const { count: _count, ...option } = number === undefined ? { value, label: valueLabel(value, displayFormat) } : (this.known[number] as DisplayOption);
        return option;
    }

    // The values on offer

    private load(search?: string): void {
        const { model, columnKey } = this.options;
        const token = ++this.request;
        const show = (answer: unknown): void => {
            if (token !== this.request) return;
            const { options, more = false } = (Array.isArray(answer) ? { options: answer } : (answer ?? {})) as Exclude<FilterOptions, any[]>;
            if (!Array.isArray(options)) console.warn("av-grid: onGetOptions returned no array of options:", answer);
            this.offered = Array.isArray(options) ? options : [];
            this.moreText.hidden = !more;
            this.list.update({ selectAll: !more }); // it would only select those that are here
            this.showItems();
        };
        const fail = (error: unknown): void => {
            if (token !== this.request) return;
            console.warn("av-grid: onGetOptions failed:", error);
            show([]);
        };
        // The page's own function: it may throw, answer later, or give nothing.
        let answer: unknown;
        try {
            answer = model.models.filters.getOptions(columnKey, search);
        } catch (error) {
            fail(error);
            return;
        }
        if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") {
            show(answer);
            return;
        }
        // What is there stays meanwhile: the list has searched it already, and would blink with every letter.
        if (!this.offered.length) this.list.update({ loading: true });
        void Promise.resolve(answer).then(show, fail);
    }

    private showItems(): void {
        const seen = new Set(this.first);
        const others = this.offered.map((option) => this.numberOf(option)).filter((number) => !seen.has(number) && seen.add(number));
        // Ticked while something else was on offer.
        const missing = this.ticked.filter((number) => !seen.has(number));
        // In a column where every value is there only once the numbers say nothing.
        const hasCounts = this.offered.some((option) => (option.count ?? 0) > 1);
        const items = [...this.first, ...missing, ...others].map((number) => this.itemOf(number, hasCounts));

        this.list.update({ items, value: this.ticked, loading: false });
        this.rows = Math.max(this.rows, Math.min(MAX_ROWS, items.length));
        this.box.style.setProperty("--_pk-rows", String(this.rows));
        this.box.querySelector(".pk-select-widest")?.remove();
        this.box.prepend(widestRow(items, true));
        this.showAdd();
    }

    private itemOf(number: number, hasCounts: boolean): ValueItem {
        const option = this.known[number]!;
        const label = optionText(option, this.options.column?.displayFormat);
        return {
            value: number,
            label,
            isUnnamed: option.italic || label === gridTexts.emptyValue,
            trailing: hasCounts ? option.count?.toLocaleString() : undefined,
        };
    }

    private numberOf(option: DisplayOption): number {
        const key = valueKey(option?.value);
        let number = this.numbers.get(key);
        if (number === undefined) this.numbers.set(key, (number = this.known.length));
        // The newest one has the count of now, but the name that the filter has stays when the offer has none.
        this.known[number] = { ...this.known[number], ...option };
        return number;
    }

    private report(): void {
        this.options.onChange(
            this.ticked.map((number) => {
                const { count: _count, ...option } = this.known[number]!;
                return option;
            }),
        );
    }

    // Typing and pasting

    private onSearch(): void {
        // The list has narrowed what it has. A page that knows more values is asked for them.
        if (this.options.model.options.onGetOptions) this.load(this.input.value || undefined);
        this.showAdd();
    }

    private onKeyDown(event: KeyboardEvent): void {
        if (event.key !== "Enter" || event.isComposing || event.ctrlKey || event.metaKey || this.addButton.hidden) return;
        event.preventDefault();
        this.addTyped();
    }

    private onPaste(event: ClipboardEvent): void {
        const text = event.clipboardData?.getData("text/plain").trim() ?? "";
        const parts = text.split(BETWEEN_VALUES).map((part) => part.trim()).filter(Boolean);
        if (parts.length < 2 || this.names().has(text.toLowerCase())) return;
        event.preventDefault();
        this.add(parts);
    }

    /** There when nothing is found, so that a value which no row has yet can be in the filter too. */
    private showAdd(): void {
        const text = this.input.value.trim();
        const canAdd = text !== "" && this.list.foundCount === 0 && this.optionOf(text) !== undefined;
        this.addButton.hidden = !canAdd;
        if (canAdd) this.addButton.textContent = gridTexts.filterAddValue(text);
    }

    private addTyped(): void {
        this.add([this.input.value.trim()]);
        this.focus();
    }

    private add(texts: readonly string[]): void {
        const names = this.names();
        const added = new Set<number>();
        for (const text of texts) {
            const option = this.optionOf(text);
            const number = names.get(text.toLowerCase()) ?? (option && this.numberOf(option));
            if (number !== undefined) added.add(number);
        }
        this.ticked = [...new Set([...added, ...this.ticked])];
        this.first = [...new Set([...added, ...this.first])];
        this.input.value = "";
        this.input.dispatchEvent(new Event("input", { bubbles: true })); // the list shows all again
        this.showItems();
        const [top] = this.first;
        if (top !== undefined) this.list.scrollTo(top);
        this.report();
    }

    /** The values that are on offer or ticked, by their names in small letters. */
    private names(): Map<string, number> {
        const { displayFormat } = this.options.column ?? {};
        return new Map(this.known.map((option, number) => [optionText(option, displayFormat).toLowerCase(), number]));
    }

    /** What a typed text would be in the cells of this column, or `undefined`, when nobody can say. */
    private optionOf(text: string): DisplayOption | undefined {
        const { dataType, displayFormat } = this.options.column ?? {};
        if (dataType === "boolean" || displayFormat === "date" || displayFormat === "dateTime") return undefined;
        if (dataType !== "number") return { value: text, label: text };
        const value = Number(text);
        return Number.isNaN(value) ? undefined : { value, label: String(value) };
    }
}

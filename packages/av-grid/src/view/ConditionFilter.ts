import { NumberRange, type OpenNumberRange } from "@persephone-ui/advanced";
import { icon, Menu, Textarea } from "@persephone-ui/core";
import type { OpenDateRange } from "@persephone-ui/dates";
import { isCommandKey, isImeKey } from "../core/keys.js";
import { readCondition, takesEmpty } from "../filterCondition.js";
import { FILTER_OPS, defaultOpOf, filterKindOf, filterOpLabel, inputOf, opsOf, startsGroup, type FilterInput } from "../filterOps.js";
import { periodsOf, valuePresetsOf } from "../filterPresets.js";
import { shownName } from "../gridUtils.js";
import { gridTexts } from "../texts.js";
import type { AVGridModel } from "../model/AVGridModel.js";
import type { Column, DisplayOption, Filter, FilterCondition, FilterOp } from "../types.js";
import { DatesPart } from "./DatesPart.js";
import { filterFrame, type FilterContent } from "./filterFrame.js";
import { ValuesPart } from "./ValuesPart.js";

export interface ConditionFilterOptions<R> {
    model: AVGridModel<R>;
    /** The filter that is set, or one without a value. */
    filter: Filter;
    column: Column<R> | undefined;
    /** Without a value it removes the filter. */
    onApply: (filter: Filter) => void;
    /** The user has chosen a condition for which something else is entered. */
    onInputChange?: (input: FilterInput) => void;
}

/** The field or list for one kind of input. */
interface Part {
    readonly element: HTMLElement;
    focus(): void;
    dispose?(): void;
}

/**
 * The built-in filter. Its first line is a sentence, "State is any of", in which the user can choose another condition;
 * below it stands what belongs to that. What was entered stays when the condition changes, if it means the same there.
 */
export class ConditionFilter<R> implements FilterContent {
    readonly element: HTMLElement;
    private op: FilterOp;
    private ticked: DisplayOption[] = [];
    private text = "";
    /** One in each line. */
    private lines = "";
    /** Of numbers, or of days. `undefined`: it isn't finished. */
    private range: OpenNumberRange | OpenDateRange | null | undefined = null;
    private period: string | undefined;
    /** What stands in the fields of a range can't be taken. */
    private isWrong = false;
    /** Whether rows without a value pass, when the user has said it. */
    private empty: boolean | undefined;

    private readonly parts = new Map<FilterInput, Part>();
    private readonly place = document.createElement("div");
    private readonly opText = document.createElement("span");
    private readonly emptyLine = document.createElement("label");
    private readonly emptyBox = document.createElement("input");
    private readonly applyButton: HTMLButtonElement;
    private readonly menu: Menu | undefined;
    private hasBlank: boolean | undefined;

    constructor(private readonly options: ConditionFilterOptions<R>) {
        const { filter, column } = options;
        const condition = filter.value as FilterCondition | undefined;
        this.op = condition?.op ?? defaultOpOf(column);
        if (condition) {
            if ("values" in condition) this.ticked = [...condition.values];
            if ("text" in condition) this.text = condition.text;
            if ("texts" in condition) this.lines = condition.texts.join("\n");
            if ("from" in condition) this.range = { from: condition.from, to: condition.to } as OpenNumberRange | OpenDateRange;
            if ("period" in condition) this.period = condition.period;
            if ("empty" in condition) this.empty = condition.empty;
        }

        const { place, opText, emptyLine, emptyBox } = this;
        const head = document.createElement("div");
        const name = document.createElement("span");
        head.className = "pk-grid-filter-head";
        name.className = "pk-grid-filter-column";
        name.textContent = name.title = shownName(filter.columnName, filter.columnKey);
        const ops = this.offeredOps();
        if (ops.length > 1) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "pk-button";
            button.dataset.variant = "quiet";
            button.dataset.name = "filter-condition";
            button.append(opText, icon("chevron-down"));
            head.append(name, button);
            this.menu = new Menu({ button, label: gridTexts.filterCondition, items: () => this.menuItems(ops) });
            this.menu.root.dataset.name = "filter-condition-menu";
        } else {
            head.append(name, opText);
        }

        place.className = "pk-grid-filter-body";
        emptyLine.className = "pk-choice pk-grid-filter-empty";
        emptyBox.type = "checkbox";
        emptyBox.className = "pk-checkbox";
        const emptyText = document.createElement("span");
        emptyText.textContent = gridTexts.filterWithEmpty;
        emptyLine.append(emptyBox, emptyText);
        emptyBox.addEventListener("change", () => (this.empty = emptyBox.checked));

        const frame = filterFrame([head, place, emptyLine], { apply: () => this.apply(), clear: () => this.clear() });
        this.element = frame.element;
        this.applyButton = frame.applyButton;
        this.element.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" || !isCommandKey(event) || isImeKey(event)) return;
            event.preventDefault();
            this.apply();
        });
        this.showOp();
    }

    get input(): FilterInput {
        return inputOf(this.op);
    }

    focus(): void {
        const part = this.parts.get(this.input);
        if (part) part.focus();
        else this.applyButton.focus({ preventScroll: true });
    }

    dispose(): void {
        this.menu?.dispose();
        for (const part of this.parts.values()) part.dispose?.();
        this.element.remove();
    }

    // The condition

    /** Those of the column, and the one of the filter, which can come from code or from the storage. */
    private offeredOps(): readonly FilterOp[] {
        const ops = opsOf(this.options.column);
        return ops.includes(this.op) ? ops : FILTER_OPS.filter((op) => op === this.op || ops.includes(op));
    }

    private menuItems(ops: readonly FilterOp[]) {
        return ops.map((op, index) => ({
            label: filterOpLabel(op),
            name: op,
            selected: op === this.op,
            startGroup: startsGroup(op, ops[index - 1]),
            onClick: () => this.choose(op),
        }));
    }

    private choose(op: FilterOp): void {
        const before = this.input;
        this.op = op;
        const now = this.input;
        if (now === "texts" && before === "text" && !this.lines.trim()) this.setLines(this.text);
        if (now === "text" && before === "texts" && !this.text.trim()) this.setText(this.lines.trim().split("\n")[0] ?? "");
        this.showOp();
        if (now !== before) this.options.onInputChange?.(now);
        this.focus();
    }

    private showOp(): void {
        const { op, input, place, parts, opText } = this;
        opText.textContent = filterOpLabel(op);
        this.element.dataset.input = input;
        let part = parts.get(input);
        if (!part && input !== "nothing") parts.set(input, (part = this.newPart(input)));
        if (part?.element.parentNode !== place) place.replaceChildren(...(part ? [part.element] : []));
        place.hidden = !part;

        const canHaveEmpty = input !== "values" && input !== "nothing";
        this.emptyLine.hidden = !canHaveEmpty || !(this.empty !== undefined || this.rowsHaveBlank());
        if (canHaveEmpty) this.emptyBox.checked = takesEmpty({ op, empty: this.empty });
        this.showApply();
    }

    /** With a server nobody here knows, so it might be. */
    private rowsHaveBlank(): boolean {
        const { model, filter } = this.options;
        return (this.hasBlank ??= Boolean(model.options.externalFilter) || model.models.filters.hasBlank(filter.columnKey));
    }

    // What is entered

    private newPart(input: Exclude<FilterInput, "nothing">): Part {
        const { model, filter, column } = this.options;
        if (input === "values") {
            const onChange = (ticked: DisplayOption[]) => {
                this.ticked = ticked;
                this.showApply();
            };
            const onPreset = (values: DisplayOption[]) => {
                this.ticked = values;
                this.apply();
            };
            return new ValuesPart({ model, columnKey: filter.columnKey, column, ticked: this.ticked, presets: valuePresetsOf(column), onChange, onPreset });
        }
        if (input === "range") return this.newRangePart();
        return input === "text" ? this.newTextPart() : this.newLinesPart();
    }

    private newRangePart(): Part {
        const { model, filter, column } = this.options;
        const label = shownName(filter.columnName, filter.columnKey);
        const onProblem = (isWrong: boolean) => {
            this.isWrong = isWrong;
            this.showApply();
        };
        const { range } = this;
        // A filter from code can have another kind of range than the column says.
        const hasDays = range ? typeof (range.from ?? range.to) === "string" : filterKindOf(column) === "date";
        if (hasDays) {
            return new DatesPart({
                label,
                range: range as OpenDateRange | null,
                period: this.period,
                periods: periodsOf(column),
                onChange: (entered) => {
                    this.range = entered.range;
                    this.period = entered.period;
                    this.showApply();
                },
                onProblem,
                onApply: () => this.apply(),
            });
        }
        const numbers = new NumberRange({
            label,
            value: range as OpenNumberRange | null,
            // With a server only a part of the rows is here.
            extent: model.options.externalFilter ? undefined : model.models.filters.extentOf(filter.columnKey),
            onChange: (entered) => {
                this.range = entered;
                this.showApply();
            },
            onProblem: (problem) => onProblem(problem !== undefined),
            onEnter: () => this.apply(),
        });
        return { element: numbers.mount(), focus: () => numbers.focus(), dispose: () => numbers.dispose() };
    }

    private newTextPart(): Part {
        const element = document.createElement("input");
        element.type = "text";
        element.className = "pk-input";
        element.dataset.name = "filter-text";
        element.spellcheck = false;
        element.placeholder = gridTexts.filterText;
        element.setAttribute("aria-label", gridTexts.filterText);
        element.value = this.text;
        element.addEventListener("input", () => {
            this.text = element.value;
            this.showApply();
        });
        element.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" || isCommandKey(event) || isImeKey(event)) return;
            event.preventDefault();
            this.apply();
        });
        const focus = () => {
            element.focus({ preventScroll: true });
            element.select();
        };
        return { element, focus };
    }

    private newLinesPart(): Part {
        const area = new Textarea({
            value: this.lines,
            minRows: 5,
            maxRows: 12,
            placeholder: gridTexts.filterLines,
            label: gridTexts.filterLines,
            onChange: (text) => {
                this.lines = text;
                this.showApply();
            },
        });
        const focus = () => {
            area.focus();
            const selection = getSelection();
            selection?.selectAllChildren(area.root);
            selection?.collapseToEnd();
        };
        return { element: area.mount(), focus, dispose: () => area.dispose() };
    }

    private setText(text: string): void {
        this.text = text;
        const input = this.parts.get("text")?.element as HTMLInputElement | undefined;
        if (input) input.value = text;
    }

    /** The field is made anew with them. */
    private setLines(lines: string): void {
        this.lines = lines;
        this.parts.get("texts")?.dispose?.();
        this.parts.delete("texts");
    }

    /** `undefined`: nothing would be filtered. */
    private get condition(): FilterCondition | undefined {
        const { op, ticked, text, lines, range, period, empty } = this;
        const entered = {
            values: { op, values: ticked },
            text: { op, text, empty },
            texts: { op, texts: lines.split("\n"), empty },
            range: { op, from: range?.from, to: range?.to, period, empty },
            nothing: { op },
        };
        const { displayFormat } = this.options.filter;
        return readCondition(entered[this.input], "value", { displayFormat, filterPresets: this.options.column?.filterPresets });
    }

    // Its end

    /** An empty condition can only be applied when that removes one. */
    private showApply(): void {
        if (this.input === "range" && this.isWrong) this.applyButton.disabled = true;
        else if (this.input === "range" && this.range === undefined) this.applyButton.disabled = false; // leaving the field may complete it
        else this.applyButton.disabled = !this.condition && this.options.filter.value === undefined;
    }

    private apply(): void {
        if (this.input === "range" && (this.isWrong || this.range === undefined)) return;
        this.options.onApply({ ...this.options.filter, value: this.condition });
    }

    private clear(): void {
        this.options.onApply({ ...this.options.filter, value: undefined });
    }
}

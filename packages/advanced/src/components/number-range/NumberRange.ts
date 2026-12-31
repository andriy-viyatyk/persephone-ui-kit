import { icon, SegmentedControl, setAttribute, setTooltip, showLabel, texts, View } from "@persephone-ui/core";
import { calculate, isSum } from "../../numbers/calculate.js";
import { advancedTexts } from "../../texts.js";

/** Both numbers belong to it. One of them may be `null`: from 100 on, or up to 100. Never both. */
export interface OpenNumberRange {
    from: number | null;
    to: number | null;
}

/** "text": something typed is no number, or a sum that isn't finished. "order": the first number is greater than the second one. */
export type NumberRangeProblem = "text" | "order";

export interface NumberRangeProps {
    value?: OpenNumberRange | null | undefined;
    /** The user has entered another range, with every key that makes one, or has emptied it. */
    onChange?: ((value: OpenNumberRange | null) => void) | undefined;
    /** What is entered can't be taken, and why, or it is right again: `undefined`. */
    onProblem?: ((problem: NumberRangeProblem | undefined) => void) | undefined;
    /** Enter, when there is nothing left to work out. */
    onEnter?: (() => void) | undefined;
    /** The least and the greatest number that there are. They stand in the empty fields. */
    extent?: { from: number; to: number } | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
}

type End = "from" | "to";
type Ends = End | "range";
const SIDES: End[] = ["from", "to"];

/** The keys as they stand below the fields, row by row. */
const KEYS = ["7", "8", "9", "÷", "back", "4", "5", "6", "×", "clear", "1", "2", "3", "−", "=", "0", ".", "+"] as const;
type Key = (typeof KEYS)[number];

const isOperator = (character: string | undefined): boolean => character !== undefined && "+-*/×÷−".includes(character);

/** Two fields for a range of numbers, and a small calculator that writes into the one that was used last. */
export class NumberRange extends View<NumberRangeProps> {
    private readonly switch = new SegmentedControl<Ends>({
        label: advancedTexts.whichNumbers,
        size: "small",
        items: (["from", "to", "range"] as const).map((value) => ({ value, label: texts[value] })),
        onChange: (ends) => this.onSwitch(ends),
    });
    private readonly inputs: Record<End, HTMLInputElement> = { from: document.createElement("input"), to: document.createElement("input") };
    private readonly dash = document.createElement("span");
    private readonly keys = document.createElement("div");
    private ends: Ends = "range";
    /** The calculator writes into this one. */
    private active: End = "from";
    /** What is selected there is a result, so that a sign goes on with it. */
    private hasResult = false;
    /** A mark comes only when the user has left a field, and goes at once. */
    private isMarked = false;
    private wrong: NumberRangeProblem | undefined;
    /** The switch was used with the mouse. */
    private isByMouse = false;
    private isBuilt = false;
    private releaseLabel: (() => void) | undefined;

    constructor(props: NumberRangeProps = {}) {
        super(document.createElement("div"), props);
        check(this.props);
    }

    /** What is entered, or `null`. While there is a problem, still the range before. */
    get value(): OpenNumberRange | null {
        return this.props.value ?? null;
    }

    /** Why what is entered can't be taken, or `undefined`. */
    get problem(): NumberRangeProblem | undefined {
        return this.wrong;
    }

    /** Goes into the field that was used last. */
    focus(): void {
        const input = this.inputs[this.active];
        input.focus({ preventScroll: true });
        input.select();
    }

    protected override onMount(): void {
        const { root, inputs, dash, keys } = this;
        root.className = "pk-number-range";
        root.setAttribute("role", "group");
        const fields = document.createElement("div");
        fields.className = "pk-number-range-fields";
        for (const end of SIDES) {
            const input = inputs[end];
            input.type = "text";
            input.inputMode = "decimal";
            input.autocomplete = "off";
            input.spellcheck = false;
            input.className = "pk-input";
            input.setAttribute("aria-label", texts[end]);
            setTooltip(input, () => this.problemText(end));
            this.watch(end, input);
        }
        dash.textContent = "–";
        dash.setAttribute("aria-hidden", "true");
        fields.append(inputs.from, dash, inputs.to);

        keys.className = "pk-calculator";
        keys.setAttribute("role", "group");
        keys.setAttribute("aria-label", advancedTexts.calculator);
        keys.append(...KEYS.map(keyButton));
        this.listen(keys, "mousedown", (event) => event.preventDefault()); // the focus stays in the field
        this.listen(keys, "click", (event) => {
            const key = (event.target as Element).closest<HTMLElement>("[data-key]")?.dataset.key;
            if (key) this.press(key as Key);
        });
        this.listen(this.switch.root, "click", (event) => (this.isByMouse = event.detail > 0)); // before the switch changes

        root.append(this.switch.mount(), fields, keys);
        this.own(() => this.releaseLabel?.());
        this.isBuilt = true;
        this.showName();
        this.write();
        this.showExtent();
    }

    override update(changes: Partial<NumberRangeProps>): void {
        check({ ...this.props, ...changes });
        const { value: before } = this;
        super.update(changes);
        // What is typed stays, when the page only writes its state again.
        if (this.isBuilt && !isSame(before, this.value)) this.write();
    }

    protected override onUpdate(changes: Partial<NumberRangeProps>): void {
        if ("label" in changes) this.showName();
        if ("extent" in changes) this.showExtent();
    }

    // What is shown

    /** The value into the fields. */
    private write(): void {
        const { value, inputs } = this;
        for (const end of SIDES) inputs[end].value = textOf(value?.[end]);
        this.ends = endsOf(value);
        this.hasResult = this.isMarked = false;
        this.wrong = undefined;
        this.showEnds();
        this.showMarks();
    }

    private showEnds(): void {
        const { ends, inputs, dash } = this;
        for (const end of SIDES) inputs[end].hidden = !this.has(end);
        dash.hidden = ends !== "range";
        if (ends !== "range") this.active = ends;
        this.switch.update({ value: ends });
        this.showActive();
    }

    private showActive(): void {
        for (const end of SIDES) this.inputs[end].toggleAttribute("data-active", end === this.active && this.ends === "range");
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.root, this.props.label, () => this.focus());
    }

    private showExtent(): void {
        const { extent } = this.props;
        for (const end of SIDES) this.inputs[end].placeholder = extent ? textOf(extent[end]) : texts[end];
    }

    private showMarks(): void {
        for (const end of SIDES) {
            const text = this.problemText(end);
            setAttribute(this.inputs[end], "aria-invalid", text && "true");
            setAttribute(this.inputs[end], "aria-description", text);
        }
    }

    private problemText(end: End): string | undefined {
        const { isMarked, wrong } = this;
        if (!isMarked || !wrong) return undefined;
        if (wrong === "order") return advancedTexts.numberOrder;
        return this.read(end) === undefined ? advancedTexts.noNumber : undefined;
    }

    // What is entered

    private has(end: End): boolean {
        return this.ends === "range" || this.ends === end;
    }

    /** `undefined`: it is no number. */
    private read(end: End): number | null | undefined {
        const text = this.inputs[end].value;
        return !this.has(end) || text.trim() === "" ? null : calculate(text);
    }

    /** Something else stands in the fields. */
    private onInput(): void {
        const [from, to] = [this.read("from"), this.read("to")];
        const before = this.wrong;
        this.wrong = from === undefined || to === undefined ? "text" : from !== null && to !== null && from > to ? "order" : undefined;
        if (!this.wrong) this.isMarked = false;
        this.showMarks();
        if (this.wrong !== before) this.props.onProblem?.(this.wrong);
        if (this.wrong) return;
        const value = from === null && to === null ? null : ({ from, to } as OpenNumberRange);
        if (isSame(value, this.value)) return;
        this.props.value = value;
        this.props.onChange?.(value && { ...value });
    }

    private onSwitch(ends: Ends): void {
        const { from, to } = this.inputs;
        // The number goes along to the other end, unless one is there already.
        if (ends === "from" && !from.value) [from.value, to.value] = [to.value, ""];
        if (ends === "to" && !to.value) [to.value, from.value] = [from.value, ""];
        this.ends = ends;
        if (ends === "range") this.active = from.value && !to.value ? "to" : "from";
        this.showEnds();
        this.onInput();
        // With the mouse the next thing is a number, with the keyboard perhaps another end.
        if (this.isByMouse) this.focus();
    }

    /** Puts the result in place of the sum. Returns whether there was one. */
    private workOut(end: End): boolean {
        const input = this.inputs[end];
        const result = calculate(input.value);
        if (result === undefined) {
            this.isMarked = input.value.trim() !== "";
            this.showMarks();
            return this.isMarked;
        }
        const wasSum = isSum(input.value);
        input.value = textOf(result);
        return wasSum;
    }

    private showResult(end: End): void {
        if (!this.workOut(end) || this.wrong === "text") return;
        this.inputs[end].select();
        this.hasResult = true;
    }

    // The fields

    private watch(end: End, input: HTMLInputElement): void {
        let isNew = false;
        this.listen(input, "mousedown", () => (isNew = document.activeElement !== input));
        this.listen(input, "focus", () => {
            this.active = end;
            this.showActive();
        });
        // The first click selects the whole number, so that the calculator replaces it. What the user selects stays.
        this.listen(input, "click", () => {
            if (isNew && input.selectionStart === input.selectionEnd) input.select();
        });
        this.listen(input, "blur", () => {
            this.workOut(end);
            this.hasResult = false;
            this.isMarked = this.wrong !== undefined;
            this.showMarks();
        });
        this.listen(input, "input", () => {
            this.hasResult = false;
            this.onInput();
        });
        this.listen(input, "beforeinput", (event) => {
            if (event.inputType === "insertText" && /[^\d\s.,e+*/×÷−-]/i.test(event.data ?? "")) event.preventDefault();
        });
        this.listen(input, "keydown", (event) => this.onKeyDown(end, event));
    }

    private onKeyDown(end: End, event: KeyboardEvent): void {
        if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
        const input = this.inputs[end];
        if (event.key === "Enter") {
            // The first Enter shows the result, the second one takes it.
            if (isSum(input.value) || this.wrong) {
                event.preventDefault();
                this.showResult(end);
                this.isMarked = this.wrong !== undefined;
                this.showMarks();
            } else if (this.props.onEnter) {
                event.preventDefault();
                this.workOut(end);
                this.props.onEnter();
            }
        } else if (event.key === "=") {
            event.preventDefault();
            this.showResult(end);
        } else if (event.key.length === 1 && isOperator(event.key) && isAllSelected(input) && (this.hasResult || event.key !== "-")) {
            // It goes on with the number. A minus also begins a new one, unless a result stands there.
            input.setSelectionRange(input.value.length, input.value.length);
        }
    }

    // The calculator

    private press(key: Key): void {
        const { active: end } = this;
        const input = this.inputs[end];
        input.focus({ preventScroll: true });
        if (key === "=") return this.showResult(end);
        const isAll = isAllSelected(input);
        const { length } = input.value;
        if (key === "clear") input.value = "";
        else if (key === "back") {
            if (isAll) input.setSelectionRange(length, length);
            const [start, stop] = [input.selectionStart!, input.selectionEnd!];
            input.setRangeText("", start === stop ? Math.max(0, start - 1) : start, stop, "end");
        } else {
            if (isOperator(key) && isAll) input.setSelectionRange(length, length);
            const before = input.value.slice(0, input.selectionStart!);
            if (key === "." && /[.,]\d*$/.test(before)) return; // it has one already
            // Another sign replaces the one before it, but 5 × −2 is possible.
            const isOther = isOperator(key) && isOperator(before.at(-1)) && !(key === "−" && /[*/×÷]$/.test(before));
            if (isOperator(key) && key !== "−" && /^[-−]?$/.test(before)) return; // nothing to go on with
            input.setRangeText(key, input.selectionStart! - (isOther ? 1 : 0), input.selectionEnd!, "end");
        }
        input.scrollLeft = input.scrollWidth;
        this.hasResult = false;
        this.onInput();
    }
}

function keyButton(key: Key): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pk-button";
    button.dataset.key = key;
    if (key === "back" || key === "clear" || key === "=" || isOperator(key)) button.dataset.variant = "quiet";
    button.tabIndex = -1; // with the keyboard one types into the field
    if (key === "back") button.append(icon("backspace"));
    else button.textContent = key === "clear" ? "C" : key;
    const name = key === "back" ? advancedTexts.deleteLast : key === "clear" ? texts.clear : key === "=" ? advancedTexts.workOut : undefined;
    setAttribute(button, "aria-label", name);
    if (name) button.title = name;
    return button;
}

function isAllSelected({ value, selectionStart, selectionEnd }: HTMLInputElement): boolean {
    return value !== "" && selectionStart === 0 && selectionEnd === value.length;
}

function isSame(a: OpenNumberRange | null, b: OpenNumberRange | null): boolean {
    return a?.from === b?.from && a?.to === b?.to;
}

/** Which fields are needed for it. */
function endsOf(range: OpenNumberRange | null): Ends {
    if (range === null || (range.from !== null && range.to !== null)) return "range";
    return range.from === null ? "to" : "from";
}

function textOf(value: number | null | undefined): string {
    return value === null || value === undefined ? "" : String(value);
}

function check({ value }: NumberRangeProps): void {
    if (value === null || value === undefined) return;
    const { from, to } = value;
    const isRight = [from, to].every((end) => end === null || Number.isFinite(end));
    if (!isRight) throw new Error(`value: ${JSON.stringify(value)} is no range. Write it like { from: 100, to: 250 }; one of them may be null.`);
    if (from === null && to === null) throw new Error("value: a range without any end is null");
    if (from !== null && to !== null && from > to) throw new Error(`value: from ${from} is greater than to ${to}`);
}

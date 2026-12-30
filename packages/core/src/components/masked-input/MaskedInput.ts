/** A part of what is typed: a year, a month, an hour. It has always the same number of characters. */
export interface MaskPart {
    /** What stands there while it is empty: "mm". */
    hint: string;
    /** The least and the greatest number. Typing goes on to the next part as soon as no other digit can follow. */
    range(): readonly [number, number];
    /** With the arrow keys the number after the last one is the first. */
    isRound: boolean;
    /** Where the arrow keys begin in an empty part. */
    start(): number;
    /** The complete number for one that is typed only half: "26" is 2026. */
    complete?(text: string): string;
    /** `false` for a word, such as AM. `MaskProps.key` and `step` change it. */
    takesDigits?: false;
    /** Whether the user may empty it alone. Without it, always. */
    canEmpty?(texts: readonly string[]): boolean;
}

export interface MaskProps {
    parts: MaskPart[];
    /** What stands before each part, and behind the last one. */
    between: string[];
    /** One part has changed: puts right what doesn't fit to it any more, such as day 31 in April. */
    settle(texts: string[], changed: number): void;
    /**
     * The user leaves a part: makes it complete, in place of `MaskPart.complete`, and with it other parts. `isFull`: the
     * digits went on to the next part by themselves.
     */
    finish?(texts: string[], index: number, isFull: boolean): void;
    /** The user has finished with all parts: fills or empties what is missing. */
    finishAll?(texts: string[]): void;
    /** Something else stands there now, so what was typed before doesn't count any more. */
    reset?(): void;
    /** The arrow keys. Returns `false` when the part shall simply go on by one. */
    step?(texts: string[], index: number, by: 1 | -1): boolean;
    /** A character that is no digit. Returns the part where the user goes on, or `undefined`, when it has no meaning. */
    key?(texts: string[], index: number, character: string): number | undefined;
    /** What stands there without the focus instead of the form. `undefined`: the form. */
    asText?(texts: readonly string[]): string | undefined;
    /** The parts of a pasted text, or `undefined`, when they aren't in it. */
    read(text: string): string[] | undefined;
}

/** Each of these ends a part. */
const SEPARATOR = /[\s/.,:;-]/;

/**
 * An <input> for something with a fixed form, such as a date. The form is always there while the input has the focus, one
 * part of it is selected, and the keys change that part. So only digits can be typed, and only where they belong.
 */
export class MaskedInput {
    private readonly input: HTMLInputElement;
    private readonly onInput: () => void;
    private props: MaskProps;
    /** What is typed in each part, "" for nothing. */
    private texts: string[];
    /** The next digit begins the part anew. */
    private isFresh = true;
    /** What this class itself has written last. */
    private written = "";

    /** `onInput`: the user has changed something. */
    constructor(input: HTMLInputElement, props: MaskProps, onInput: () => void) {
        this.input = input;
        this.props = props;
        this.onInput = onInput;
        this.texts = props.parts.map(() => "");
        input.type = "text";
        input.inputMode = "numeric";
        input.autocomplete = "off";
        input.spellcheck = false;
        input.addEventListener("focus", () => this.onFocus());
        input.addEventListener("blur", () => this.show());
        input.addEventListener("click", () => this.onClick());
        input.addEventListener("keydown", (event) => this.onKeyDown(event));
        input.addEventListener("beforeinput", (event) => this.onBeforeInput(event));
        input.addEventListener("input", () => this.onForeignInput());
        input.addEventListener("paste", (event) => {
            event.preventDefault();
            this.paste(event.clipboardData?.getData("text/plain") ?? "");
        });
    }

    /** What is typed in each part, "" for nothing. */
    get value(): readonly string[] {
        return this.texts;
    }

    get isEmpty(): boolean {
        return this.texts.every((text) => text === "");
    }

    update(props: MaskProps): void {
        this.props = props;
    }

    /** From the page, so `onInput` isn't called. */
    write(texts: string[] | undefined): void {
        this.props.reset?.();
        this.texts = texts ? [...texts] : this.props.parts.map(() => "");
        const at = this.active;
        this.show();
        if (this.hasFocus) this.select(at);
    }

    /** The user goes on, so what is typed only half is made complete, as far as that is possible. */
    complete(): void {
        const { finish, finishAll } = this.props;
        const at = this.active;
        this.texts.forEach((text, index) => {
            if (finish) finish(this.texts, index, false);
            else this.texts[index] = this.completed(index, text);
        });
        finishAll?.(this.texts);
        this.show();
        if (this.hasFocus && this.canType) this.select(at);
    }

    private get hasFocus(): boolean {
        return document.activeElement === this.input;
    }

    private get canType(): boolean {
        return !this.input.readOnly && !this.input.disabled;
    }

    // What is shown

    private show(): void {
        const { input, texts, isEmpty } = this;
        const { parts, between } = this.props;
        // Without the focus an empty input shows its placeholder.
        const hasForm = !isEmpty || (this.hasFocus && this.canType);
        const shown = (text: string, { hint }: MaskPart) => (text === "" ? hint : text.padStart(hint.length, "0"));
        const text = parts.map((part, index) => between[index] + shown(texts[index]!, part)).join("");
        const plain = this.hasFocus && this.canType ? undefined : this.props.asText?.(texts);
        this.written = !hasForm ? "" : (plain ?? text + between.at(-1)!);
        if (input.value !== this.written) input.value = this.written;
        input.toggleAttribute("data-empty", isEmpty);
    }

    /** Where a part begins and ends. */
    private placeOf(index: number): [number, number] {
        const { parts, between } = this.props;
        let start = between[0]!.length;
        for (let i = 0; i < index; i++) start += parts[i]!.hint.length + between[i + 1]!.length;
        return [start, start + parts[index]!.hint.length];
    }

    private partAt(position: number): number {
        const { length } = this.props.parts;
        for (let index = 0; index < length; index++) if (position <= this.placeOf(index)[1]) return index;
        return length - 1;
    }

    private get active(): number {
        return this.partAt(this.input.selectionStart ?? 0);
    }

    private select(index: number): void {
        this.input.setSelectionRange(...this.placeOf(index));
        this.isFresh = true;
    }

    // Going from part to part

    private onFocus(): void {
        if (!this.canType) return;
        this.show();
        this.select(0);
    }

    /** What the user has selected over several parts stays, to be copied. */
    private onClick(): void {
        const { selectionStart, selectionEnd } = this.input;
        if (!this.canType || selectionStart === null || selectionEnd === null) return;
        if (selectionStart === selectionEnd || this.partAt(selectionStart) === this.partAt(selectionEnd)) {
            this.select(this.isEmpty ? 0 : this.partAt(selectionStart));
        }
    }

    private goTo(index: number, isFull = false): void {
        this.finish(isFull);
        this.select(Math.min(this.props.parts.length - 1, Math.max(0, index)));
    }

    /** The active part becomes complete. */
    private finish(isFull = false): void {
        const { active } = this;
        const { finish } = this.props;
        if (finish) this.changeWith((texts) => finish(texts, active, isFull));
        else this.change(active, this.completed(active, this.texts[active]!), false);
    }

    private completed(index: number, text: string): string {
        if (text === "") return "";
        const part = this.props.parts[index]!;
        return part.complete?.(text) ?? text.padStart(part.hint.length, "0");
    }

    private onKeyDown(event: KeyboardEvent): void {
        if (!this.canType || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const { active } = this;
        switch (event.key) {
            case "ArrowLeft":
                this.goTo(active - 1);
                break;
            case "ArrowRight":
                this.goTo(active + 1);
                break;
            case "Home":
                this.goTo(0);
                break;
            case "End":
                this.goTo(this.props.parts.length - 1);
                break;
            case "ArrowUp":
                this.step(1);
                break;
            case "ArrowDown":
                this.step(-1);
                break;
            default:
                return;
        }
        event.preventDefault();
    }

    // Changing a part

    private change(index: number, text: string, isTyped = true): void {
        if (this.texts[index] !== text) {
            this.texts[index] = text;
            this.props.settle(this.texts, index);
            this.show();
            this.select(index);
            this.onInput();
        }
        this.isFresh = !isTyped;
    }

    /** The mask itself changes the texts. The same part stays active. */
    private changeWith(change: (texts: string[]) => void): void {
        const { active } = this;
        const before = this.texts.join();
        change(this.texts);
        if (this.texts.join() !== before) {
            this.show();
            this.onInput();
        }
        this.select(active);
    }

    private step(by: 1 | -1): void {
        const { active } = this;
        const { step } = this.props;
        let isDone = false;
        if (step) this.changeWith((texts) => (isDone = step(texts, active, by)));
        if (isDone) return;
        const part = this.props.parts[active]!;
        const [min, max] = part.range();
        const text = this.completed(active, this.texts[active]!);
        let value = text === "" ? part.start() : Number(text) + by;
        if (value > max) value = part.isRound ? min : max;
        if (value < min) value = part.isRound ? max : min;
        this.change(active, String(value).padStart(part.hint.length, "0"), false);
    }

    private type(digit: string): void {
        this.emptySelected();
        const { active } = this;
        const { hint, range, takesDigits } = this.props.parts[active]!;
        if (takesDigits === false) return;
        const [min, max] = range();
        let text = this.isFresh ? digit : this.texts[active] + digit;
        if (text.length > hint.length || Number(text) > max) text = digit;
        if (text.length === hint.length && Number(text) < min) return; // 00
        this.change(active, text);
        const isFull = text.length === hint.length || Number(text) * 10 > max;
        if (isFull && active < this.props.parts.length - 1) this.goTo(active + 1, true);
    }

    /** With several parts selected, all of them. Returns whether that was so. */
    private emptySelected(): boolean {
        const { selectionStart, selectionEnd } = this.input;
        const first = this.partAt(selectionStart ?? 0);
        // The end lies behind the last character, so one before it is still in the part.
        const last = this.partAt(Math.max(selectionStart ?? 0, (selectionEnd ?? 0) - 1));
        if (first === last) return false;
        const { parts, settle } = this.props;
        for (let index = first; index <= last; index++) if (this.canEmpty(index)) this.texts[index] = "";
        // What can't be emptied alone may go with the others.
        for (let index = first; index <= last; index++) if (parts[index]!.canEmpty?.(this.texts)) this.texts[index] = "";
        settle(this.texts, first);
        this.show();
        this.select(first);
        this.onInput();
        return true;
    }

    private canEmpty(index: number): boolean {
        return this.props.parts[index]!.canEmpty?.(this.texts) ?? true;
    }

    /** A character that is no digit */
    private typeOther(character: string): void {
        const { key } = this.props;
        const { active } = this;
        let next: number | undefined;
        if (key) this.changeWith((texts) => (next = key(texts, active, character)));
        if (next !== undefined) this.select(next);
        else if (SEPARATOR.test(character) && this.texts[active] !== "") this.goTo(active + 1);
    }

    private onBeforeInput(event: InputEvent): void {
        event.preventDefault();
        if (!this.canType) return;
        const { inputType, data } = event;
        if (inputType === "insertText") {
            for (const character of data ?? "") {
                if (/\d/.test(character)) this.type(character);
                else this.typeOther(character);
            }
        } else if (inputType.startsWith("delete") && !this.emptySelected()) {
            const { active } = this;
            const isThere = this.texts[active] !== "" && this.canEmpty(active);
            if (isThere) this.change(active, "", false);
            else if (inputType.endsWith("Backward") && active > 0) {
                this.select(active - 1);
                this.change(active - 1, "", false);
            }
        }
    }

    private paste(text: string): void {
        const texts = this.canType && this.props.read(text);
        if (!texts) return;
        this.texts = texts;
        this.show();
        this.select(this.props.parts.length - 1);
        this.onInput();
    }

    /** Something else has written into the input: autofill, or a script. */
    private onForeignInput(): void {
        const { value } = this.input;
        if (value === this.written) return;
        this.write(this.props.read(value) ?? (value === "" ? undefined : this.texts));
        this.onInput();
    }
}

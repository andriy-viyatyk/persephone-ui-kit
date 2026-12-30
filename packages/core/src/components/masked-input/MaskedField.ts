import { hasLayerAbove } from "../../floating/layers.js";
import { icon, type IconName } from "../../icons/icon.js";
import { setAttribute, showLabel } from "../../label.js";
import { View } from "../../view.js";
import { CLEAR_EVENT } from "../input/clearButtons.js";
import { Popover } from "../popover/Popover.js";
import { setTooltip } from "../tooltip/tooltip.js";
import { MaskedInput, type MaskProps } from "./MaskedInput.js";

/** What every field has that is typed part by part. */
export interface MaskedFieldProps<Value> {
    value?: Value | null | undefined;
    /** The user has typed or chosen something else, or cleared the field. */
    onChange?: ((value: Value | null) => void) | undefined;
    /** With every key: what stands in the field now, `null` for nothing, or `undefined`, when it is no value yet. */
    onInput?: ((value: Value | null | undefined) => void) | undefined;
    /** Without it the form stands in the empty field, such as "yyyy-mm-dd". */
    placeholder?: string | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
    size?: "small" | undefined;
    disabled?: boolean | undefined;
    readOnly?: boolean | undefined;
    invalid?: boolean | undefined;
    /** `false`: no x, for a field that must have a value. */
    clearable?: boolean | undefined;
    /** `false`: nothing opens below the field, and it has no button, because the page shows that itself. */
    dropdown?: boolean | undefined;
}

/** What is typed: a value, nothing, or something that is no value yet. */
export interface Typed<Value, Problem> {
    value: Value | undefined;
    /** Why the value can't be taken. */
    problem?: Problem | undefined;
}

/** What is below the field: a calendar, or hours and minutes. */
export interface Chooser {
    mount(): HTMLElement;
    focus(): void;
    dispose(): void;
}

/** A field that is typed part by part, with something to choose from below it. What both are, says who extends it. */
export abstract class MaskedField<
    Value,
    Problem extends string,
    Props extends MaskedFieldProps<Value> & { onProblem?: ((problem: Problem | undefined) => void) | undefined },
    Below extends Chooser,
> extends View<Props> {
    private readonly input = document.createElement("input");
    private readonly button = document.createElement("button");
    private mask!: MaskedInput;
    private readonly popover: Popover;
    /** Made when it opens, and gone when it closes. */
    protected chooser: Below | undefined;
    /** Why the text in the field isn't the value. */
    private refused: Problem | undefined;
    private releaseLabel: (() => void) | undefined;

    constructor(props: Props) {
        super(document.createElement("div"), props);
        this.check(this.props);
        this.popover = new Popover({
            content: document.createDocumentFragment(),
            takesFocus: false, // what is in it gets it
            onClose: () => this.onClosed(),
        });
    }

    // For the field that extends it

    protected abstract check(props: Props): void;

    /** How it is typed. */
    protected abstract createMask(): MaskProps;

    /** What the mask depends on, such as the format. With another one the value is written anew. */
    protected abstract readonly form: string;

    /** The value, as it stands in the parts of the mask. */
    protected abstract textsOf(value: Value | null): string[] | undefined;

    /** The parts of the mask, with the reason why they can't be taken. */
    protected abstract read(texts: readonly string[]): Typed<Value, Problem>;

    protected abstract isSame(a: Value | null, b: Value | null): boolean;

    /** Why the text can't be taken, for people. */
    protected abstract explain(problem: Problem, typed: Value | undefined): string;

    protected abstract createChooser(): Below;

    /** Something else stands in the field: shows it in the open chooser too. */
    protected abstract showInChooser(chooser: Below): void;

    /** The name of the button and of what it opens. */
    protected abstract readonly chooseText: string;

    protected abstract readonly icon: IconName;

    // For the page

    /** The value, or `null`. While something is typed, still the one before. */
    get value(): Value | null {
        return this.props.value ?? null;
    }

    /** Why the text in the field can't be taken, or `undefined`. */
    get problem(): Problem | undefined {
        return this.refused;
    }

    get isOpen(): boolean {
        return this.popover.isOpen;
    }

    focus(): void {
        this.input.focus({ preventScroll: true });
    }

    /** Opens what is below the field, and puts the keyboard into it. */
    open(): void {
        const { disabled, readOnly, dropdown } = this.props;
        if (disabled || readOnly || dropdown === false) return;
        if (!this.isOpen) {
            this.focus(); // it gets the focus back when the popover closes
            this.chooser = this.createChooser();
            this.popover.update({ content: this.chooser.mount(), label: this.chooseText });
            this.popover.open(this.root);
            this.showState();
        }
        this.chooser!.focus();
    }

    /** What is typed is taken, as when the user leaves the field. */
    close(): void {
        this.popover.close();
    }

    protected override onMount(): void {
        const { root, input, button, popover } = this;
        this.mask = new MaskedInput(input, this.createMask(), () => this.onTyped());
        root.classList.add("pk-input", "pk-masked-input");
        button.type = "button";
        button.className = "pk-icon-button";
        button.tabIndex = -1; // with the keyboard it is Alt and arrow down
        button.setAttribute("aria-label", this.chooseText);
        button.append(icon(this.icon));
        root.append(input, button);

        this.listen(root, "mousedown", (event) => {
            if (event.target === input) return;
            event.preventDefault(); // the focus stays in the input
            if (event.button === 0 && !button.contains(event.target as Node)) this.focus();
        });
        this.listen(button, "click", () => {
            if (this.isOpen) this.close();
            else this.open();
        });
        this.listen(input, "keydown", (event) => this.onKeyDown(event));
        this.listen(popover.root, "keydown", (event) => {
            if (event.key === "Escape" && !event.defaultPrevented) this.cancel(event);
        });
        input.addEventListener(CLEAR_EVENT, (event) => {
            event.preventDefault();
            this.take(null);
        });
        for (const place of [root, popover.root]) this.listen(place, "focusout", (event) => this.onFocusOut(event));
        setTooltip(root, () => this.problemText());
        this.own(() => popover.dispose());
        this.own(() => this.releaseLabel?.());
        this.showName();
        this.write();
        this.showState();
    }

    override update(changes: Partial<Props>): void {
        this.check({ ...this.props, ...changes });
        const { value, form } = this;
        super.update(changes);
        if (!this.isMounted) return;
        const isOtherForm = this.form !== form;
        if (isOtherForm) this.mask.update(this.createMask());
        // What is typed stays, when the page only writes its state again.
        if (isOtherForm || !this.isSame(this.value, value)) this.write();
    }

    protected override onUpdate(changes: Partial<Props>): void {
        if ("label" in changes) this.showName();
        if (this.props.disabled || this.props.readOnly) this.close();
        this.showState();
    }

    private get isMounted(): boolean {
        return this.mask !== undefined;
    }

    // What is shown

    /** The value into the field. */
    private write(): void {
        this.mask.write(this.textsOf(this.value));
        this.refuse(undefined, false);
        this.follow();
    }

    private follow(): void {
        if (this.chooser) this.showInChooser(this.chooser);
    }

    private showState(): void {
        const { root, input, button } = this;
        const { size, disabled, readOnly, invalid, clearable, placeholder, dropdown = true } = this.props;
        setAttribute(root, "data-size", size);
        input.disabled = disabled ?? false;
        input.readOnly = readOnly ?? false;
        input.placeholder = placeholder ?? this.hint;
        input.dataset.clearable = String(clearable ?? true);
        setAttribute(input, "aria-haspopup", dropdown ? "dialog" : undefined);
        setAttribute(input, "aria-expanded", dropdown ? String(this.isOpen) : undefined);
        setAttribute(input, "aria-invalid", invalid || this.refused ? "true" : undefined);
        setAttribute(input, "aria-description", this.problemText());
        button.disabled = disabled ?? false;
        button.hidden = readOnly || !dropdown;
        button.setAttribute("aria-expanded", String(this.isOpen));
    }

    private get hint(): string {
        const { parts, between } = this.createMask();
        return parts.map((part, index) => between[index] + part.hint).join("") + between.at(-1)!;
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.input, this.props.label, () => this.focus());
    }

    private refuse(problem: Problem | undefined, isByUser = true): void {
        const isOther = problem !== this.refused;
        this.refused = problem;
        this.showState();
        if (isOther && isByUser) this.props.onProblem?.(problem);
    }

    private problemText(): string | undefined {
        return this.refused && this.explain(this.refused, this.read(this.mask.value).value);
    }

    // Typing

    /** The typed value, when it is one that can be taken. The value of the page may break the rules. */
    protected get typed(): Value | undefined {
        const typed = this.read(this.mask.value);
        if (typed.value === undefined) return undefined;
        return !typed.problem || this.isSame(typed.value, this.value) ? typed.value : undefined;
    }

    private onTyped(): void {
        // A mark comes only when the user has finished, but it goes at once.
        if (this.refused && (this.mask.isEmpty || this.typed !== undefined)) this.refuse(undefined);
        this.follow();
        this.props.onInput?.(this.mask.isEmpty ? null : this.typed);
    }

    /** What stands in the parts now. */
    protected get parts(): readonly string[] {
        return this.mask.value;
    }

    /** As if the user had typed it: it is taken when the field is left. */
    protected type(parts: string[] | undefined): void {
        this.mask.write(parts);
        this.onTyped();
    }

    /** Takes what is typed, if it is right. Otherwise it stays there, marked. */
    private commit(): boolean {
        if (this.props.disabled || this.props.readOnly) return true;
        this.mask.complete();
        if (this.mask.isEmpty) this.take(null);
        else if (this.typed !== undefined) this.take(this.typed);
        else {
            const typed = this.read(this.mask.value);
            this.refuse(typed.value === undefined ? ("text" as Problem) : typed.problem);
            return false;
        }
        return true;
    }

    protected take(value: Value | null): void {
        const isOther = !this.isSame(value, this.value);
        this.props.value = value;
        this.mask.write(this.textsOf(value));
        this.refuse(undefined);
        this.follow();
        if (isOther) this.props.onChange?.(value);
    }

    /** Escape */
    private cancel(event: Event): void {
        event.preventDefault();
        this.mask.write(this.textsOf(this.value));
        this.refuse(undefined);
        this.close();
    }

    private onKeyDown(event: KeyboardEvent): void {
        if (event.defaultPrevented || event.isComposing) return;
        switch (event.key) {
            case "ArrowDown":
                if (!event.altKey) return;
                break;
            case "F4":
                if (event.altKey || event.ctrlKey) return;
                break;
            case "Enter": {
                const { isOpen } = this;
                const isTaken = this.commit();
                if (isTaken) this.close();
                // A right date goes on to the form or dialog around it.
                if (!isTaken || isOpen) event.preventDefault();
                return;
            }
            case "Escape": {
                const parts = this.textsOf(this.value);
                const isChanged = parts ? this.mask.value.join() !== parts.join() : !this.mask.isEmpty;
                if (this.isOpen || isChanged) this.cancel(event);
                return;
            }
            default:
                return;
        }
        if (this.props.dropdown === false) return;
        event.preventDefault();
        this.open();
    }

    private onClosed(): void {
        this.chooser?.dispose();
        this.chooser = undefined;
        this.showState();
        this.commit();
    }

    private onFocusOut(event: FocusEvent): void {
        const { root, popover } = this;
        const to = event.relatedTarget instanceof Node ? event.relatedTarget : document.activeElement;
        // The whole window has lost the focus, or it is in a list that belongs to the chooser.
        if (root.contains(to) || popover.root.contains(to) || hasLayerAbove(popover)) return;
        popover.closeByPress();
        this.commit();
    }
}

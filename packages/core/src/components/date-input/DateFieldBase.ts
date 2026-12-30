import { dateDefaults } from "../../dates/dates.js";
import type { OpenDateRange, RangeProblem, RangeRules } from "../../dates/ranges.js";
import { hasLayerAbove } from "../../floating/layers.js";
import { swallowSecondClick } from "../../floating/secondClick.js";
import { icon } from "../../icons/icon.js";
import { setAttribute, showLabel } from "../../label.js";
import { View } from "../../view.js";
import type { CommonCalendarProps, DatePreset } from "../calendar/CalendarBase.js";
import type { DayExtras } from "../calendar/DayCell.js";
import { CLEAR_EVENT } from "../input/clearButtons.js";
import { Popover } from "../popover/Popover.js";
import { setTooltip } from "../tooltip/tooltip.js";
import { MaskedInput, type MaskProps } from "./MaskedInput.js";

/** What a field for a date and one for a range have in common. */
export interface DateFieldProps<Value extends string | OpenDateRange> extends RangeRules {
    value?: Value | null | undefined;
    /** The user has typed or chosen something else, or cleared the field. */
    onChange?: ((value: Value | null) => void) | undefined;
    /** yyyy, MM and dd, in any order. `dateDefaults.format` is for the whole page. */
    format?: string | undefined;
    /** Without it the format stands in the empty field. */
    placeholder?: string | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
    size?: "small" | undefined;
    disabled?: boolean | undefined;
    readOnly?: boolean | undefined;
    invalid?: boolean | undefined;
    /** `false`: no x, for a field that must have a value. */
    clearable?: boolean | undefined;
    // The calendar below it, as for a Calendar.
    extras?: ((date: string) => DayExtras | undefined) | undefined;
    presets?: DatePreset<Value>[] | undefined;
    weekStart?: number | undefined;
    locale?: string | undefined;
    calendarSize?: "large" | undefined;
}

/** What is typed: a value, nothing, or something that is no value yet. */
export interface Typed<Value> {
    value: Value | undefined;
    /** Why the value can't be taken. */
    problem?: RangeProblem | undefined;
}

/** A calendar that belongs to a field. */
export interface FieldCalendar<Value extends string | OpenDateRange> {
    mount(): HTMLElement;
    update(changes: { value?: Value | null | undefined }): void;
    focus(): void;
    dispose(): void;
}

/** What the user has done in the calendar. */
export type OnChoose<Value> = (value: Value | null, event: Event, isPreset: boolean) => void;

/** A field that is typed part by part, with a calendar below it. What it says and what the calendar is, says who extends it. */
export abstract class DateFieldBase<
    Value extends string | OpenDateRange,
    Problem extends RangeProblem,
    Props extends DateFieldProps<Value> & { onProblem?: ((problem: Problem | undefined) => void) | undefined },
> extends View<Props> {
    private readonly input = document.createElement("input");
    private readonly button = document.createElement("button");
    private mask!: MaskedInput;
    private readonly popover: Popover;
    /** Made when it opens, and gone when it closes. */
    private calendar: FieldCalendar<Value> | undefined;
    /** Why the text in the field isn't the value. */
    private refused: Problem | undefined;
    private releaseLabel: (() => void) | undefined;

    constructor(props: Props) {
        super(document.createElement("div"), props);
        this.check(this.props);
        this.popover = new Popover({
            content: document.createDocumentFragment(),
            takesFocus: false, // the calendar gets it
            onClose: () => this.onClosed(),
        });
    }

    // For the field that extends it

    protected abstract check(props: Props): void;

    /** How it is typed. */
    protected abstract maskOf(format: string): MaskProps;

    /** The value, as it stands in the parts of the mask. */
    protected abstract textsOf(value: Value | null): string[] | undefined;

    /** The parts of the mask, with the reason why they can't be taken. */
    protected abstract read(texts: readonly string[]): Typed<Value>;

    protected abstract isSame(a: Value | null, b: Value | null): boolean;

    /** Why the text can't be taken, for people. */
    protected abstract explain(problem: Problem, typed: Value | undefined): string;

    protected abstract createCalendar(props: CommonCalendarProps<Value>, onChoose: OnChoose<Value>): FieldCalendar<Value>;

    /** The name of the button and of the calendar. */
    protected abstract readonly chooseText: string;

    /** Whether the calendar closes when a day has been chosen. */
    protected abstract readonly closesOnChoice: boolean;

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

    /** Opens the calendar and puts the keyboard on its days. */
    open(): void {
        const { disabled, readOnly } = this.props;
        if (disabled || readOnly) return;
        if (!this.isOpen) {
            this.focus(); // it gets the focus back when the calendar closes
            const props: CommonCalendarProps<Value> = { ...this.calendarProps(), value: this.typed ?? this.value, onOpen: () => this.close() };
            this.calendar = this.createCalendar(props, (value, event, isPreset) => this.choose(value, event, isPreset));
            this.popover.update({ content: this.calendar.mount(), label: this.chooseText });
            this.popover.open(this.root);
            this.showState();
        }
        this.calendar!.focus();
    }

    /** What is typed is taken, as when the user leaves the field. */
    close(): void {
        this.popover.close();
    }

    protected override onMount(): void {
        const { root, input, button, popover } = this;
        this.mask = new MaskedInput(input, this.maskOf(this.format), () => this.onTyped());
        root.classList.add("pk-input", "pk-date-input");
        button.type = "button";
        button.className = "pk-icon-button";
        button.tabIndex = -1; // with the keyboard Alt and arrow down opens the calendar
        button.setAttribute("aria-label", this.chooseText);
        button.append(icon("calendar"));
        root.append(input, button);
        input.setAttribute("aria-haspopup", "dialog");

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
        const { value, format } = this;
        super.update(changes);
        // What is typed stays, when the page only writes its state again.
        if (this.isMounted && (!this.isSame(this.value, value) || this.format !== format)) this.write();
    }

    protected override onUpdate(changes: Partial<Props>): void {
        if ("label" in changes) this.showName();
        if ("format" in changes) this.mask.update(this.maskOf(this.format));
        if (this.props.disabled || this.props.readOnly) this.close();
        this.calendar?.update({ ...this.calendarProps(), ...("value" in changes ? { value: this.value } : {}) });
        this.showState();
    }

    private get isMounted(): boolean {
        return this.mask !== undefined;
    }

    protected get format(): string {
        return this.props.format ?? dateDefaults.format;
    }

    /** What the calendar gets of the options. */
    protected calendarProps(): CommonCalendarProps<Value> {
        const { min, max, disabledDays, extras, presets, weekStart, locale, calendarSize } = this.props;
        return { min, max, disabledDays, extras, presets, weekStart, locale, size: calendarSize };
    }

    // What is shown

    /** The value into the field. */
    private write(): void {
        this.mask.write(this.textsOf(this.value));
        this.refuse(undefined, false);
    }

    private showState(): void {
        const { root, input, button } = this;
        const { size, disabled, readOnly, invalid, clearable, placeholder } = this.props;
        setAttribute(root, "data-size", size);
        input.disabled = disabled ?? false;
        input.readOnly = readOnly ?? false;
        input.placeholder = placeholder ?? this.hint;
        input.dataset.clearable = String(clearable ?? true);
        input.setAttribute("aria-expanded", String(this.isOpen));
        setAttribute(input, "aria-invalid", invalid || this.refused ? "true" : undefined);
        setAttribute(input, "aria-description", this.problemText());
        button.disabled = disabled ?? false;
        button.hidden = readOnly ?? false;
        button.setAttribute("aria-expanded", String(this.isOpen));
    }

    private get hint(): string {
        const { parts, between } = this.maskOf(this.format);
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
    private get typed(): Value | undefined {
        const typed = this.read(this.mask.value);
        if (typed.value === undefined) return undefined;
        return !typed.problem || this.isSame(typed.value, this.value) ? typed.value : undefined;
    }

    private onTyped(): void {
        // A mark comes only when the user has finished, but it goes at once.
        if (this.refused && (this.mask.isEmpty || this.typed !== undefined)) this.refuse(undefined);
        this.calendar?.update({ value: this.typed ?? this.value });
    }

    /** Takes what is typed, if it is right. Otherwise it stays there, marked. */
    private commit(): boolean {
        if (this.props.disabled || this.props.readOnly) return true;
        this.mask.complete();
        if (this.mask.isEmpty) this.take(null);
        else if (this.typed !== undefined) this.take(this.typed);
        else {
            const typed = this.read(this.mask.value);
            this.refuse((typed.value === undefined ? "text" : typed.problem) as Problem);
            return false;
        }
        return true;
    }

    private take(value: Value | null): void {
        const isOther = !this.isSame(value, this.value);
        this.props.value = value;
        this.mask.write(this.textsOf(value));
        this.refuse(undefined);
        this.calendar?.update({ value });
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
        event.preventDefault();
        this.open();
    }

    // The calendar

    private choose(value: Value | null, event: Event, isPreset: boolean): void {
        if (isPreset || this.closesOnChoice) {
            swallowSecondClick(event);
            this.mask.write(this.textsOf(value)); // so that closing doesn't take what was typed before
            this.close();
        }
        this.take(value);
    }

    private onClosed(): void {
        this.calendar?.dispose();
        this.calendar = undefined;
        this.showState();
        this.commit();
    }

    private onFocusOut(event: FocusEvent): void {
        const { root, popover } = this;
        const to = event.relatedTarget instanceof Node ? event.relatedTarget : document.activeElement;
        // The whole window has lost the focus, or it is in a list of the calendar.
        if (root.contains(to) || popover.root.contains(to) || hasLayerAbove(popover)) return;
        popover.closeByPress();
        this.commit();
    }
}

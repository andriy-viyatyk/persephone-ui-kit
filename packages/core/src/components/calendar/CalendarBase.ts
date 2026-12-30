import {
    addDays,
    addMonths,
    dateDefaults,
    monthName,
    today,
    weekdayName,
    weekdayOf,
} from "../../dates/dates.js";
import { problemOf } from "../../dates/dayRules.js";
import { checkRangeRules, isSameRange, isWhole, rangeProblemOf, rangeToward, startOf, type DateRange, type OpenDateRange, type RangeRules } from "../../dates/ranges.js";
import { setAttribute, showLabel } from "../../label.js";
import { texts } from "../../texts.js";
import { View } from "../../view.js";
import type { DayCell, DayExtras, DayState } from "./DayCell.js";
import { DayDrag } from "./DayDrag.js";

/** A button below the days that chooses a date or a range. */
export interface DatePreset<Value extends string | OpenDateRange = string> {
    label: string;
    /** `null` for none. A function is called when the button is shown and when it is clicked, so "today" stays right. */
    value: Value | null | (() => Value | null);
}

/** What all calendars have. `minDays`, `maxDays` and `spanDisabled` are for ranges. */
export interface CommonCalendarProps<Value extends string | OpenDateRange> extends RangeRules {
    value?: Value | null | undefined;
    /** The user has selected something else. While the user drags, not yet. */
    onChange?: ((value: Value | null) => void) | undefined;
    /** A double click on a day, or Enter. */
    onOpen?: ((value: Value) => void) | undefined;
    /** What a day shows besides its number. It is called for every day that is shown. */
    extras?: ((date: string) => DayExtras | undefined) | undefined;
    presets?: DatePreset<Value>[] | undefined;
    /** 0 is Sunday, 1 Monday. `dateDefaults.weekStart` is for the whole page. */
    weekStart?: number | undefined;
    /** For the names of months and weekdays. `dateDefaults.locale` is for the whole page. */
    locale?: string | undefined;
    size?: "large" | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
}

/**
 * Selecting a day or a range with the mouse and the keyboard, and the presets. Which days are shown, and how one gets to
 * others, is the matter of the calendar that extends it.
 */
export abstract class CalendarBase<Value extends string | OpenDateRange, Props extends CommonCalendarProps<Value>> extends View<Props> {
    private readonly presets = document.createElement("div");
    private isBuilt = false;
    /** Where the keyboard was last. */
    protected active: string | undefined;
    /** From here Shift extends the range. */
    private anchor: string | undefined;
    private drag: DayDrag | undefined;
    /** What would be selected, if the user released the button now. */
    private preview: DateRange | null | undefined;
    /** The click that follows a drag isn't one on a day. */
    private isDragged = false;
    private releaseLabel: (() => void) | undefined;
    // While the days are painted:
    private now = "";
    private shownRange: OpenDateRange | null = null;

    /** The selected day or range, or `null`. While the user drags, still the one before. */
    get value(): Value | null {
        return this.props.value ?? null;
    }

    /** Puts the keyboard on a day: where it was last, else the selected one, else today. */
    focus(): void {
        this.cells.find((day) => day.root.tabIndex === 0)?.root.focus({ preventScroll: true });
    }

    /** Asks `extras` again, when its data have changed, and what day it is today. */
    refresh(): void {
        this.show();
    }

    // For the calendar that extends it

    protected abstract readonly isRange: boolean;

    /** Weeks stand side by side, so the days go down. */
    protected get isInColumns(): boolean {
        return false;
    }

    /** The days that the page has, also empty ones. */
    protected abstract readonly cells: DayCell[];

    protected abstract build(): void;

    /** Paints everything, with `paint` for each day. */
    protected abstract showDays(): void;

    /** Shows the months for the options that the page has changed. */
    protected abstract followProps(changes: Partial<Props>, before: Props, isOtherValue: boolean): void;

    /** The user goes to the months of this value. */
    protected abstract goToValue(range: OpenDateRange): void;

    /** The keyboard goes from one day to another one, which has to be shown. Returns the day that gets it, if any does. */
    protected abstract goToDay(date: string, from: string, goesToMonth: boolean): string | undefined;

    /** Throws, when it is no value for these options. */
    protected abstract checkValue(value: Value, name: string, props: Props): void;

    /** Where Tab stops, when the user hasn't been in the calendar and nothing is selected. */
    protected abstract firstStop(): string;

    /** The user has pressed a preset or chosen days that are allowed, perhaps those that are selected already. */
    protected choose(value: Value | null, _event: Event, _isPreset: boolean): void {
        if (isSameRange(this.toRange(value), this.range)) return;
        this.props.value = value;
        this.show();
        this.props.onChange?.(value);
    }

    protected check(props: Props): void {
        checkRangeRules(props);
        if (props.value != null) this.checkValue(props.value, "value", props);
    }

    // The view

    protected override onMount(): void {
        const { root, presets } = this;
        root.classList.add("pk-calendar");
        root.setAttribute("role", "group");
        presets.className = "pk-calendar-presets";
        this.anchorAt(this.range);
        this.build();
        this.listen(root, "pointerdown", (event) => this.onPointerDown(event));
        this.listen(root, "click", (event) => this.onClick(event));
        this.listen(root, "dblclick", (event) => {
            const date = dateAt(event);
            if (date && this.allows(date)) this.open();
        });
        this.listen(root, "keydown", (event) => this.onKey(event));
        this.listen(root, "focusin", (event) => {
            const date = dateAt(event);
            if (date === undefined) return;
            this.active = date;
            this.showTabStop();
        });
        this.own(() => this.drag?.stop());
        this.own(() => this.releaseLabel?.());
        this.isBuilt = true;
        this.showName();
        this.show();
        this.showPresets();
    }

    override update(changes: Partial<Props>): void {
        const { props: before } = this;
        this.check({ ...before, ...changes });
        const old = this.range;
        super.update(changes);
        if (!this.isBuilt) return;
        const { range } = this;
        const isOther = !isSameRange(range, old);
        if (isOther) {
            this.cancelDrag();
            this.anchorAt(range);
        }
        this.followProps(changes, before, isOther && range !== null);
        this.show();
        this.showPresets();
    }

    protected override onUpdate(changes: Partial<Props>): void {
        if ("label" in changes) this.showName();
    }

    protected get weekStart(): number {
        return this.props.weekStart ?? dateDefaults.weekStart;
    }

    protected get locale(): string {
        return this.props.locale ?? dateDefaults.locale;
    }

    /** One day is a range from it to itself. */
    protected toRange(value: Value | null): OpenDateRange | null {
        return typeof value === "string" ? { from: value, to: value } : value;
    }

    protected get range(): OpenDateRange | null {
        return this.toRange(this.value);
    }

    protected anchorAt(range: OpenDateRange | null): void {
        this.anchor = range ? startOf(range) : undefined;
    }

    private toValue(range: OpenDateRange): Value {
        return (this.isRange ? range : range.from) as Value;
    }

    // What is shown

    protected show(): void {
        if (!this.isBuilt) return;
        const { root } = this;
        setAttribute(root, "data-size", this.props.size);
        this.beginPaint();
        this.showDays();
        root.toggleAttribute("data-texts", this.cells.some((day) => day.hasText));
        this.showTabStop();
    }

    /** Before days are painted without `show`. */
    protected beginPaint(): void {
        this.now = today();
        this.shownRange = this.preview ?? this.range;
    }

    protected paint(day: DayCell, date: string | undefined, isOutside = false, hasMonthLabel = false): void {
        if (date === undefined) return day.showNothing(); // before the year 1
        const { locale, shownRange: range } = this;
        day.show(date, {
            locale,
            extras: this.props.extras?.(date),
            isToday: date === this.now,
            isAllowed: this.allows(date),
            isOutside,
            isSelected: range !== null && date >= (range.from ?? date) && date <= (range.to ?? date),
            inRange: range !== null ? placeIn(range, date) : undefined,
            monthLabel: hasMonthLabel && date.endsWith("-01") ? monthName(locale, Number(date.slice(5, 7)), "short").replace(/\.$/, "") : undefined,
        });
    }

    protected weekdayLabels(): HTMLElement[] {
        return Array.from({ length: 7 }, () => {
            const label = document.createElement("div");
            label.className = "pk-calendar-weekday";
            return label;
        });
    }

    protected showWeekdays(labels: HTMLElement[]): void {
        labels.forEach((label, index) => {
            const weekday = (this.weekStart + index) % 7;
            label.textContent = weekdayName(this.locale, weekday, "short").slice(0, 2);
            label.title = weekdayName(this.locale, weekday);
        });
    }

    protected cellOf(date: string | null | undefined): DayCell | undefined {
        return date ? this.cells.find((day) => day.date === date && !day.root.parentElement!.hidden) : undefined;
    }

    /** Tab stops at one day. */
    protected showTabStop(): void {
        const { range } = this;
        const stop = this.cellOf(this.active) ?? this.cellOf(range?.from) ?? this.cellOf(range?.to) ?? this.cellOf(this.firstStop());
        for (const day of this.cells) day.root.tabIndex = day === stop ? 0 : -1;
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.root, this.props.label ?? (this.isRange ? texts.chooseRange : texts.chooseDate), () => this.focus());
    }

    // Selecting

    protected allows(date: string): boolean {
        return problemOf(date, this.props) === undefined;
    }

    private allowsRange(range: OpenDateRange): boolean {
        return this.isRange ? rangeProblemOf(range, this.props) === undefined : this.allows(startOf(range));
    }

    /** Returns whether there is something that could be selected. */
    private select(range: DateRange | null, event: Event): boolean {
        if (range) this.choose(this.toValue(range.from === range.to ? this.rangeOfDay(range.from) : range), event, false);
        return range !== null;
    }

    /** What a gesture on a single day selects. */
    protected rangeOfDay(date: string): OpenDateRange {
        return { from: date, to: date };
    }

    /** Whether a range must have this many days. */
    protected get rulesOfDay(): RangeRules {
        return this.props;
    }

    /** A click on a day, or a key. */
    private pick(date: string, event: MouseEvent | KeyboardEvent): boolean {
        if (!this.allows(date)) return false;
        if (this.isRange && this.anchor !== undefined && extendsRange(event)) return this.select(rangeToward(this.anchor, date, this.props), event);
        this.anchor = date;
        return this.select(this.isRange ? rangeToward(date, date, this.rulesOfDay) : { from: date, to: date }, event);
    }

    private open(): void {
        const { value } = this;
        if (value !== null) this.props.onOpen?.(value);
    }

    private onClick(event: MouseEvent): void {
        const date = dateAt(event);
        if (date && !this.isDragged) this.pick(date, event);
    }

    private onPointerDown(event: PointerEvent): void {
        const date = dateAt(event);
        if (!this.isRange || event.button !== 0 || this.drag || !this.canDrag(event) || !date || !this.allows(date)) return;
        this.isDragged = false;
        const anchor = extendsRange(event) && this.anchor !== undefined ? this.anchor : date;
        const over = (to: string): void => {
            this.isDragged = true;
            this.preview = rangeToward(anchor, to, this.props);
            this.root.setAttribute("data-dragging", "");
            this.show();
            if (this.allows(to)) this.cellOf(to)?.root.focus({ preventScroll: true });
        };
        this.drag = new DayDrag(event, date, {
            dayAt: (x, y) => this.dayAt(x, y),
            over: (to) => {
                over(to);
                this.onDragged(this.drag!);
            },
            end: (isDone, last) => {
                const { preview, isDragged } = this;
                this.cancelDrag();
                if (!isDragged) return; // the click does it
                setTimeout(() => (this.isDragged = false));
                this.show();
                if (!isDone) return;
                this.anchor = anchor;
                this.select(preview ?? null, last);
            },
        });
        this.onDragged(this.drag);
        if (anchor !== date) over(date);
    }

    /** Whether this pointer selects a range, and doesn't do something else. */
    protected canDrag(_event: PointerEvent): boolean {
        return true;
    }

    /** The drag has begun, or is over another day. */
    protected onDragged(_drag: DayDrag): void {}

    protected onDragEnd(): void {}

    protected dayAt(x: number, y: number): string | undefined {
        const { root } = this;
        const element = (root.getRootNode() as Document | ShadowRoot).elementFromPoint?.(x, y);
        return root.contains(element ?? null) ? dayOf(element!) : undefined;
    }

    private cancelDrag(): void {
        if (!this.drag) return;
        this.drag.stop();
        this.drag = undefined;
        this.preview = undefined;
        this.root.removeAttribute("data-dragging");
        this.onDragEnd();
    }

    // Presets

    private showPresets(): void {
        const { presets: place } = this;
        const { presets = [] } = this.props;
        while (place.childElementCount > presets.length) place.lastElementChild!.remove();
        presets.forEach((preset, index) => {
            let button = place.children[index] as HTMLButtonElement | undefined;
            if (!button) {
                button = document.createElement("button");
                button.type = "button";
                button.className = "pk-button";
                button.dataset.size = "small";
                button.addEventListener("click", (event) => this.onPreset(index, event));
                place.append(button);
            }
            const range = this.toRange(this.presetValue(preset));
            button.textContent = preset.label;
            button.disabled = range !== null && !this.allowsRange(range);
        });
        if (presets.length > 0) this.root.append(place);
        else place.remove();
    }

    private onPreset(index: number, event: Event): void {
        const value = this.presetValue(this.props.presets![index]!);
        const range = this.toRange(value);
        if (range !== null) {
            if (!this.allowsRange(range)) return;
            this.active = startOf(range);
            this.goToValue(range);
        }
        this.anchorAt(range);
        this.choose(value, event, true);
        this.showTabStop();
    }

    private presetValue({ label, value }: DatePreset<Value>): Value | null {
        const result = typeof value === "function" ? value() : value;
        if (result !== null) this.checkValue(result, `the preset "${label}"`, this.props);
        return result;
    }

    // Keyboard

    private onKey(event: KeyboardEvent): void {
        const date = dateAt(event);
        if (!date || event.altKey || event.ctrlKey || event.metaKey) return;
        const week = this.isInColumns ? 1 : 7;
        const day = this.isInColumns ? 7 : 1;
        switch (event.key) {
            case "ArrowLeft":
                this.moveTo(addDays(date, -day), date);
                break;
            case "ArrowRight":
                this.moveTo(addDays(date, day), date);
                break;
            case "ArrowUp":
                this.moveTo(addDays(date, -week), date);
                break;
            case "ArrowDown":
                this.moveTo(addDays(date, week), date);
                break;
            case "Home":
                this.moveTo(this.edgeOfWeek(date, false), date);
                break;
            case "End":
                this.moveTo(this.edgeOfWeek(date, true), date);
                break;
            case "PageUp":
                this.moveTo(addMonths(date, event.shiftKey ? -12 : -1), date, true);
                break;
            case "PageDown":
                this.moveTo(addMonths(date, event.shiftKey ? 12 : 1), date, true);
                break;
            case " ":
            case "Enter":
                if (event.repeat) break;
                if (this.pick(date, event) && event.key === "Enter") this.open();
                break;
            default:
                return;
        }
        event.preventDefault();
    }

    protected edgeOfWeek(date: string, isLast: boolean): string {
        const inWeek = (weekdayOf(date) - this.weekStart + 7) % 7;
        return addDays(date, isLast ? 6 - inWeek : -inWeek);
    }

    /** Only the keyboard moves, not the selection. */
    private moveTo(date: string, from: string, goesToMonth = false): void {
        this.cellOf(this.goToDay(date, from, goesToMonth))?.root.focus({ preventScroll: true });
    }
}

/** On the open side of a range with one end all days belong to it. */
function placeIn(range: OpenDateRange, date: string): DayState["inRange"] {
    const { from, to } = range;
    if (from === to || (from !== null && date < from) || (to !== null && date > to)) return undefined;
    if (date === from) return "start";
    if (date === to) return "end";
    return isWhole(range) ? "middle" : "open";
}

function extendsRange(event: MouseEvent | KeyboardEvent): boolean {
    return event.shiftKey || event.ctrlKey || event.metaKey;
}

function dateAt(event: Event): string | undefined {
    return event.target instanceof Element ? dayOf(event.target) : undefined;
}

function dayOf(element: Element): string | undefined {
    return element.closest<HTMLElement>(".pk-calendar-day")?.dataset.date;
}

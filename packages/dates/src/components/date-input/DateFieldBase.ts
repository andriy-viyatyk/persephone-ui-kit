import { swallowSecondClick } from "@persephone-ui/core";
import { dateDefaults } from "../../dates.js";
import type { OpenDateRange, RangeProblem, RangeRules } from "../../ranges.js";
import type { CommonCalendarProps, DatePreset } from "../calendar/CalendarBase.js";
import type { DayExtras } from "../calendar/DayCell.js";
import { MaskedField, type Chooser, type MaskedFieldProps } from "../masked-input/MaskedField.js";
import type { MaskProps } from "../masked-input/MaskedInput.js";

/** What a field for a date and one for a range have in common. */
export interface DateFieldProps<Value extends string | OpenDateRange> extends MaskedFieldProps<Value>, RangeRules {
    /** yyyy, MM and dd, in any order. `dateDefaults.format` is for the whole page. */
    format?: string | undefined;
    // The calendar below it, as for a Calendar.
    extras?: ((date: string) => DayExtras | undefined) | undefined;
    presets?: DatePreset<Value>[] | undefined;
    weekStart?: number | undefined;
    locale?: string | undefined;
    calendarSize?: "large" | undefined;
}

/** A calendar that belongs to a field. */
export interface FieldCalendar<Value extends string | OpenDateRange> extends Chooser {
    update(changes: { value?: Value | null | undefined }): void;
}

/** What the user has done in the calendar. */
export type OnChoose<Value> = (value: Value | null, event: Event) => void;

/** A field for dates with a calendar below it. A click in the calendar is taken at once. */
export abstract class DateFieldBase<
    Value extends string | OpenDateRange,
    Problem extends RangeProblem,
    Props extends DateFieldProps<Value> & { onProblem?: ((problem: Problem | undefined) => void) | undefined },
> extends MaskedField<Value, Problem, Props, FieldCalendar<Value>> {
    protected override readonly icon = "calendar";

    /** How a date in this format is typed. */
    protected abstract maskOf(format: string): MaskProps;

    protected abstract createCalendar(props: CommonCalendarProps<Value>, onChoose: OnChoose<Value>): FieldCalendar<Value>;

    /** Whether the calendar closes when a day has been chosen. */
    protected abstract readonly closesOnChoice: boolean;

    protected override onMount(): void {
        super.onMount();
        this.root.classList.add("pk-date-input");
    }

    protected override onUpdate(changes: Partial<Props>): void {
        super.onUpdate(changes);
        this.chooser?.update({ ...this.calendarProps(), ...("value" in changes ? { value: this.value } : {}) });
    }

    protected get format(): string {
        return this.props.format ?? dateDefaults.format;
    }

    protected override get form(): string {
        return this.format;
    }

    protected override createMask(): MaskProps {
        return this.maskOf(this.format);
    }

    /** What the calendar gets of the options. */
    protected calendarProps(): CommonCalendarProps<Value> {
        const { min, max, disabledDays, extras, presets, weekStart, locale, calendarSize } = this.props;
        return { min, max, disabledDays, extras, presets, weekStart, locale, size: calendarSize };
    }

    protected override createChooser(): FieldCalendar<Value> {
        const props: CommonCalendarProps<Value> = { ...this.calendarProps(), value: this.typed ?? this.value, onOpenDay: () => this.close() };
        return this.createCalendar(props, (value, event) => this.choose(value, event));
    }

    protected override showInChooser(calendar: FieldCalendar<Value>): void {
        calendar.update({ value: this.typed ?? this.value });
    }

    private choose(value: Value | null, event: Event): void {
        if (this.closesOnChoice) {
            swallowSecondClick(event);
            this.type(this.textsOf(value)); // closing takes it, and not what was typed before
            this.close();
            // Once is enough: a page that refuses it would be asked again. Only a year far away is refused as a typing error, which it isn't here.
            if (this.problem === undefined) return;
        }
        this.take(value);
    }
}

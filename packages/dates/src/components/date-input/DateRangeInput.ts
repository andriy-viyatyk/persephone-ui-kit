import { formatDate, RANGE_SIGN, readFormat } from "../../format.js";
import { checkRange, checkRangeRules, daysIn, isSameRange, isWhole, rangeProblemOf, type OpenDateRange, type RangeProblem } from "../../ranges.js";
import { dateTexts } from "../../texts.js";
import type { CommonCalendarProps } from "../calendar/CalendarBase.js";
import { DualCalendar, type DualCalendarProps, type RangeValue } from "../calendar/DualCalendar.js";
import type { Typed } from "../masked-input/MaskedField.js";
import type { MaskProps } from "../masked-input/MaskedInput.js";
import { DateFieldBase, type DateFieldProps, type FieldCalendar, type OnChoose } from "./DateFieldBase.js";
import { dateIn, farYearText, rangeMask, textsOf, yearProblemOf } from "./dateMask.js";

/** `value` is { from: "2026-03-11", to: "2026-03-20" }, with both days, or `null`. */
export interface DateRangeInputProps<OpenEnded extends boolean = false> extends DateFieldProps<RangeValue<OpenEnded>> {
    /** A range may have only one end: the other date stays empty, and is `null`. */
    openEnded?: OpenEnded | undefined;
    /** What is typed can't be taken, and why, or it is right again: `undefined`. */
    onProblem?: ((problem: RangeProblem | undefined) => void) | undefined;
    /** The month beside a range that lies in one month: the next one, or with "previous" the one before, for the past. */
    spareMonth?: "previous" | undefined;
}

/** A field for a range of dates: the user types both, or chooses them from two months below the field. */
export class DateRangeInput<OpenEnded extends boolean = false> extends DateFieldBase<RangeValue<OpenEnded>, RangeProblem, DateRangeInputProps<OpenEnded>> {
    /** The user sees the range, and may correct it. Enter and a double click close. */
    protected override readonly closesOnChoice = false;

    constructor(props: DateRangeInputProps<OpenEnded> = {}) {
        super(props);
        this.root.classList.add("pk-date-range-input");
    }

    protected override get chooseText(): string {
        return dateTexts.chooseRange;
    }

    protected override check(props: DateRangeInputProps<OpenEnded>): void {
        checkRangeRules(props);
        if (props.value != null) checkRange(props.value, "value", props.openEnded);
        if (props.format === undefined) return;
        if (readFormat(props.format).between.some((between) => between.includes(RANGE_SIGN.trim()))) {
            throw new Error(`format: "${props.format}" can't have "${RANGE_SIGN.trim()}", which stands between the two dates.`);
        }
    }

    protected override maskOf(format: string): MaskProps {
        return rangeMask(format, () => this.props.openEnded ?? false);
    }

    protected override textsOf(value: RangeValue<OpenEnded> | null): string[] | undefined {
        return value ? [value.from, value.to].flatMap((date) => textsOf(date, this.format) ?? ["", "", ""]) : undefined;
    }

    protected override read(parts: readonly string[]): Typed<RangeValue<OpenEnded>, RangeProblem> {
        const [from, to] = [parts.slice(0, 3), parts.slice(3)].map((own) =>
            this.props.openEnded && own.every((part) => part === "") ? null : dateIn(own, this.format),
        );
        if (from === undefined || to === undefined || (from === null && to === null)) return { value: undefined };
        const value: OpenDateRange = { from, to };
        const farAway = [from, to].map((date) => (date === null ? undefined : yearProblemOf(date, this.props)));
        return { value: value as RangeValue<OpenEnded>, problem: farAway[0] ?? farAway[1] ?? rangeProblemOf(value, this.props) };
    }

    protected override isSame(a: OpenDateRange | null, b: OpenDateRange | null): boolean {
        return isSameRange(a, b);
    }

    protected override explain(problem: RangeProblem, typed: OpenDateRange | undefined): string {
        const { min = null, max = null, minDays = 1, maxDays } = this.props;
        switch (problem) {
            case "text":
                return this.props.openEnded ? dateTexts.noDate : dateTexts.noRange;
            case "year":
                return farYearText(this.props);
            case "order":
                return dateTexts.rangeOrder;
            case "min":
                return dateTexts.dateTooEarly.replace("{date}", formatDate(min, this.format));
            case "max":
                return dateTexts.dateTooLate.replace("{date}", formatDate(max, this.format));
            case "disabled":
                return dateTexts.rangeDisabled;
            case "length":
                return typed && isWhole(typed) && daysIn(typed) < minDays
                    ? dateTexts.rangeTooShort.replace("{count}", String(minDays))
                    : dateTexts.rangeTooLong.replace("{count}", String(maxDays));
        }
    }

    protected override calendarProps(): DualCalendarProps<OpenEnded> {
        const { minDays, maxDays, spanDisabled, spareMonth, openEnded } = this.props;
        return { ...super.calendarProps(), minDays, maxDays, spanDisabled, spareMonth, openEnded, orientation: "auto" };
    }

    protected override createCalendar(props: CommonCalendarProps<RangeValue<OpenEnded>>, onChoose: OnChoose<RangeValue<OpenEnded>>): FieldCalendar<RangeValue<OpenEnded>> {
        return new DropdownCalendar(props, onChoose);
    }
}

class DropdownCalendar<OpenEnded extends boolean> extends DualCalendar<OpenEnded> {
    private readonly onChoose: OnChoose<RangeValue<OpenEnded>>;

    constructor(props: DualCalendarProps<OpenEnded>, onChoose: OnChoose<RangeValue<OpenEnded>>) {
        super(props);
        this.onChoose = onChoose;
    }

    protected override choose(value: RangeValue<OpenEnded> | null, event: Event): void {
        super.choose(value, event);
        this.onChoose(value, event); // also for the same one: what is typed may be another one
    }
}

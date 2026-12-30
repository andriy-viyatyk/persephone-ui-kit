import { checkDate } from "../../dates/dates.js";
import { checkRules, problemOf, type DateProblem } from "../../dates/dayRules.js";
import { formatDate, readFormat } from "../../dates/format.js";
import { texts } from "../../texts.js";
import { Calendar, type CalendarProps } from "../calendar/Calendar.js";
import type { CommonCalendarProps } from "../calendar/CalendarBase.js";
import { DateFieldBase, type DateFieldProps, type FieldCalendar, type OnChoose } from "./DateFieldBase.js";
import { dateIn, dateMask, textsOf } from "./dateMask.js";
import type { Typed } from "../masked-input/MaskedField.js";
import type { MaskProps } from "../masked-input/MaskedInput.js";

/** `value` is "2026-03-11", or `null`. */
export interface DateInputProps extends Omit<DateFieldProps<string>, "minDays" | "maxDays" | "spanDisabled"> {
    /** What is typed can't be taken, and why, or it is right again: `undefined`. */
    onProblem?: ((problem: DateProblem | undefined) => void) | undefined;
    /** The weeks of the calendar go on without an end, and the mouse wheel moves them. */
    scrollable?: boolean | undefined;
}

/** A field for a date: the user types it, or chooses it from a calendar below the field. */
export class DateInput extends DateFieldBase<string, DateProblem, DateInputProps> {
    protected override readonly closesOnChoice = true;

    constructor(props: DateInputProps = {}) {
        super(props);
    }

    protected override get chooseText(): string {
        return texts.chooseDate;
    }

    protected override check(props: DateInputProps): void {
        checkRules(props);
        if (props.value != null) checkDate(props.value, "value");
        if (props.format !== undefined) readFormat(props.format);
    }

    protected override maskOf(format: string): MaskProps {
        return dateMask(format);
    }

    protected override textsOf(value: string | null): string[] | undefined {
        return textsOf(value, this.format);
    }

    protected override read(parts: readonly string[]): Typed<string, DateProblem> {
        const value = dateIn(parts, this.format, this.props);
        return value === undefined ? { value } : { value, problem: problemOf(value, this.props) };
    }

    protected override isSame(a: string | null, b: string | null): boolean {
        return a === b;
    }

    protected override explain(problem: DateProblem): string {
        const { min = null, max = null } = this.props;
        switch (problem) {
            case "text":
                return texts.noDate;
            case "min":
                return texts.dateTooEarly.replace("{date}", formatDate(min, this.format));
            case "max":
                return texts.dateTooLate.replace("{date}", formatDate(max, this.format));
            case "disabled":
                return texts.dateDisabled;
        }
    }

    protected override calendarProps(): CalendarProps {
        return { ...super.calendarProps(), scrollable: this.props.scrollable };
    }

    protected override createCalendar(props: CommonCalendarProps<string>, onChoose: OnChoose<string>): FieldCalendar<string> {
        return new DropdownCalendar(props, onChoose);
    }
}

/** A click on a day is always a choice here, also on the one that is selected. */
class DropdownCalendar extends Calendar {
    private readonly onChoose: OnChoose<string>;

    constructor(props: CalendarProps, onChoose: OnChoose<string>) {
        super(props);
        this.onChoose = onChoose;
    }

    protected override choose(value: string | null, event: Event, isPreset: boolean): void {
        super.choose(value, event, isPreset);
        this.onChoose(value, event, isPreset);
    }
}

import { DateRangeInput, DualCalendar, type DatePreset, type OpenDateRange } from "@persephone-ui/dates";
import { isCommandKey, isImeKey } from "../core/keys.js";
import { daysOf } from "../filterPresets.js";
import type { FilterPeriod } from "../types.js";

/** What is entered: the days, and the id of the period, when they were chosen as one. */
export interface DaysEntered {
    /** `undefined`: something is typed that isn't finished. */
    range: OpenDateRange | null | undefined;
    period?: string | undefined;
}

export interface DatesPartOptions {
    label: string;
    range: OpenDateRange | null;
    period: string | undefined;
    periods: readonly FilterPeriod[];
    onChange: (entered: DaysEntered) => void;
    /** What is typed can't be taken. */
    onProblem: (isWrong: boolean) => void;
    /** A double click on a day, or Enter. */
    onApply: () => void;
}

interface PeriodPreset extends DatePreset<OpenDateRange> {
    id: string;
}

/** A range of days: a field in which it is typed, and two months below it, which always show the same. */
export class DatesPart {
    readonly element = document.createElement("div");
    private readonly field: DateRangeInput<true>;
    private readonly calendar: DualCalendar<true>;
    private period: string | undefined;

    constructor(private readonly options: DatesPartOptions) {
        const { label, range, onChange, onProblem, onApply } = options;
        this.period = options.period;
        this.field = new DateRangeInput<true>({
            openEnded: true,
            dropdown: false,
            // Data has "9999-12-31" for "no end". Not for the calendar, whose list of years would get long.
            min: "0001-01-01",
            max: "9999-12-31",
            label,
            value: range,
            onInput: (typed) => {
                this.setPeriod(undefined);
                if (typed !== undefined) this.calendar.update({ value: typed });
                onChange({ range: typed });
            },
            // Leaving the field can complete what is typed: "26" is 2026.
            onChange: (typed) => {
                this.setPeriod(undefined);
                this.calendar.update({ value: typed });
                onChange({ range: typed });
            },
            onProblem: (problem) => onProblem(problem !== undefined),
        });
        this.calendar = new DualCalendar<true>({
            openEnded: true,
            spareMonth: "previous",
            orientation: "auto",
            label,
            value: range,
            presets: this.presets(),
            onChange: (days) => this.take(days, undefined),
            onPreset: (preset) => this.take(this.calendar.value, (preset as PeriodPreset).id),
            onOpenDay: onApply,
        });
        const field = this.field.mount();
        field.addEventListener("keydown", (event) => {
            // The field has taken what is typed, or has refused it.
            if (event.key !== "Enter" || event.defaultPrevented || isCommandKey(event) || isImeKey(event)) return;
            event.preventDefault();
            onApply();
        });
        this.element.className = "pk-grid-filter-dates";
        this.element.append(field, this.calendar.mount());
    }

    focus(): void {
        this.field.focus();
    }

    dispose(): void {
        this.field.dispose();
        this.calendar.dispose();
    }

    private presets(): PeriodPreset[] {
        return this.options.periods.map((period) => ({ id: period.id, label: period.label, value: () => daysOf(period), selected: period.id === this.period }));
    }

    private setPeriod(period: string | undefined): void {
        if (period === this.period) return;
        this.period = period;
        this.calendar.update({ presets: this.presets() });
    }

    /** From the calendar into the field. */
    private take(range: OpenDateRange | null, period: string | undefined): void {
        this.setPeriod(period);
        if (this.field.problem) this.field.update({ value: null }); // otherwise the same value would leave the wrong text there
        this.field.update({ value: range });
        this.options.onProblem(false);
        this.options.onChange({ range, period });
    }
}

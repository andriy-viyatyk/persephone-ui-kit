import { SegmentedControl, setAttribute, texts } from "@persephone-ui/core";
import { dateInMonth, fromDay, isDate, monthName, monthOf, shiftMonth, toDay, today, weekdayOf } from "../../dates.js";
import { hasDays, monthInside } from "../../dayRules.js";
import { checkRange, endsOf, hasNoStart, isWhole, rangeToward, startOf, type DateRange, type Ends, type OpenDateRange, type RangeRules } from "../../ranges.js";
import { dateTexts } from "../../texts.js";
import { CalendarBase, type CommonCalendarProps } from "./CalendarBase.js";
import { WeekRow, type DayCell } from "./DayCell.js";
import { MonthHeader } from "./MonthHeader.js";

/** Two months, the earlier one first. */
export type TwoMonths = [first: string, second: string];

/** The value: { from, to }. Only with `openEnded` one of them may be `null`. */
export type RangeValue<OpenEnded extends boolean> = OpenEnded extends true ? OpenDateRange : DateRange;

export interface DualCalendarProps<OpenEnded extends boolean = false> extends CommonCalendarProps<RangeValue<OpenEnded>> {
    /** A range may have only one end: from a day on, or until a day. A switch above the months says what a click chooses. */
    openEnded?: OpenEnded | undefined;
    /** The two months that are shown, ["2026-03", "2026-04"]. Without it, those of the value. Months between them may be left out. */
    months?: TwoMonths | undefined;
    /** The user has gone to other months. */
    onMonthsChange?: ((months: TwoMonths) => void) | undefined;
    /** What stands beside a range that lies in one month: the next month, or with "previous" the one before, for the past. */
    spareMonth?: "previous" | undefined;
    /**
     * "vertical": one month below the other. "auto": so only in a window that is too narrow for both. Without it they are side by side, and the days
     * of a week go down.
     */
    orientation?: "vertical" | "auto" | undefined;
}

const WEEKS = 6;
/** So wide are two months side by side, with a little room around them, in pixels. `calendar.css` has the sizes. */
const WIDTH = { normal: 490, large: 634 };

/** Two months, of which a range can be selected, also from one to the other. */
export class DualCalendar<OpenEnded extends boolean = false> extends CalendarBase<RangeValue<OpenEnded>, DualCalendarProps<OpenEnded>> {
    private readonly headers = [0, 1].map((index) => new MonthHeader((month) => this.goByUser(this.pushed(index, month))));
    private readonly blocks = [0, 1].map(() => document.createElement("div"));
    private readonly weeks = [0, 1].map(() => Array.from({ length: WEEKS }, () => new WeekRow()));
    private readonly names = document.createElement("div");
    private readonly weekdays = this.weekdayLabels();
    private readonly gap = document.createElement("div");
    private readonly switch = new SegmentedControl<Ends>({
        label: dateTexts.whichEnds,
        size: "small",
        items: (["from", "to", "range"] as const).map((value) => ({ value, label: texts[value] })),
        onChange: (ends) => this.onSwitch(ends),
    });
    /** What a click chooses. */
    private ends: Ends = "range";
    private shown: TwoMonths = ["", ""];
    protected override readonly isRange = true;

    constructor(props: DualCalendarProps<OpenEnded> = {}) {
        super(document.createElement("div"), props);
        this.check(this.props);
    }

    /** The two months that are shown. */
    get months(): TwoMonths {
        return [...this.shown];
    }

    protected override get isInColumns(): boolean {
        const { orientation, size } = this.props;
        return orientation === "auto" ? window.innerWidth >= WIDTH[size ?? "normal"] : orientation !== "vertical";
    }

    protected override get cells(): DayCell[] {
        return this.weeks.flat().flatMap((week) => week.days);
    }

    protected override check(props: DualCalendarProps<OpenEnded>): void {
        super.check(props);
        const { months } = props;
        if (months && !(months.length === 2 && months.every((month) => isDate(`${month}-01`)) && months[0] < months[1])) {
            throw new Error(`months: ${JSON.stringify(months)} must be two months, the earlier one first, like ["2026-03", "2026-04"].`);
        }
    }

    protected override checkValue(value: RangeValue<OpenEnded>, name: string, { openEnded }: DualCalendarProps<OpenEnded>): void {
        checkRange(value, name, openEnded);
    }

    protected override build(): void {
        const { root, headers, blocks, weeks, names, gap } = this;
        root.classList.add("pk-dual-calendar");
        names.className = "pk-calendar-weekdays";
        names.setAttribute("aria-hidden", "true"); // the name of each day has the weekday
        names.append(...this.weekdays);
        gap.className = "pk-calendar-gap";
        blocks.forEach((block, index) => {
            block.className = "pk-calendar-month";
            block.setAttribute("role", "grid");
            block.setAttribute("aria-multiselectable", "true");
            block.append(...weeks[index]!.map((week) => week.root));
            this.own(() => headers[index]!.dispose());
        });
        root.append(headers[0]!.root, headers[1]!.root, names, blocks[0]!, gap, blocks[1]!);
        this.ends = endsOf(this.range);
        this.shown = this.monthsToShow();
        const onResize = (): void => {
            if (this.isInColumns === root.hasAttribute("data-orientation")) this.show();
        };
        window.addEventListener("resize", onResize);
        this.own(() => window.removeEventListener("resize", onResize));
    }

    protected override onUpdate(changes: Partial<DualCalendarProps<OpenEnded>>): void {
        super.onUpdate(changes);
        if (!this.isGiven("months") && "value" in changes) this.props.months = undefined; // the value is newer
    }

    protected override followProps(before: DualCalendarProps<OpenEnded>, isOtherValue: boolean): void {
        const { range, shown, props } = this;
        const isCleared = range === null && before.value != null;
        if (isOtherValue || isCleared || !props.openEnded !== !before.openEnded) this.ends = endsOf(range);
        const isInView = range !== null && [range.from, range.to].every((date) => date === null || shown.includes(monthOf(date)));
        const isOutside = !shown.some((month) => hasDays(month, props));
        const areOtherMonths = props.months !== undefined && props.months.join() !== before.months?.join();
        if (areOtherMonths || isOutside || (isOtherValue && !isInView)) this.shown = this.monthsToShow();
    }

    // Months

    private monthsToShow(range = this.range): TwoMonths {
        const { props } = this;
        if (props.months && props.months.some((month) => hasDays(month, props))) return [...props.months];
        const start = range ? startOf(range) : today();
        const [first, second] = [start, range?.to ?? start].map((date) => monthInside(monthOf(date), props)) as TwoMonths;
        if (first < second) return [first, second];
        const next: TwoMonths = [first, shiftMonth(first, 1)];
        const previous: TwoMonths = [shiftMonth(first, -1), first];
        const fits = (months: TwoMonths): boolean => months[0] < months[1] && months.every((month) => hasDays(month, props));
        // A set end stands in its own month, with the open side beside it.
        const isOpen = range !== null && !isWhole(range);
        const goesBack = isOpen ? hasNoStart(range) : props.spareMonth === "previous";
        const [wanted, other] = goesBack ? [previous, next] : [next, previous];
        if (fits(wanted) || !fits(other)) return wanted[0] < wanted[1] ? wanted : other;
        return other;
    }

    /** One header goes to a month; the other month moves only when it has to. */
    private pushed(index: number, month: string): TwoMonths {
        const [first, second] = this.shown;
        const { min, max } = this.props;
        if (index === 0) {
            const next = max !== undefined && second > monthOf(max) ? monthOf(max) : second;
            return [month, next > month ? next : shiftMonth(month, 1)];
        }
        const previous = min !== undefined && first < monthOf(min) ? monthOf(min) : first;
        return [previous < month ? previous : shiftMonth(month, -1), month];
    }

    private goByUser(months: TwoMonths): void {
        if (months.join() === this.shown.join()) return;
        this.shown = months;
        this.props.months = [...months];
        this.show();
        this.props.onMonthsChange?.([...months]);
    }

    protected override goToValue(range: OpenDateRange): void {
        this.props.months = undefined;
        this.goByUser(this.monthsToShow(range));
    }

    protected override goToDay(date: string, from: string): string | undefined {
        const [first, second] = this.shown;
        const month = monthOf(date);
        if (month === first || month === second) return date;
        if (month > first && month < second) return date > from ? `${second}-01` : dateInMonth(first, 31); // the months between aren't there
        if (!hasDays(month, this.props)) return undefined;
        const areNeighbours = second === shiftMonth(first, 1);
        this.active = date;
        if (month < first) this.goByUser([month, areNeighbours ? shiftMonth(month, 1) : second]);
        else this.goByUser([areNeighbours ? shiftMonth(month, -1) : first, month]);
        return date;
    }

    /** A week that goes on in the other month ends here. */
    protected override edgeOfWeek(date: string, isLast: boolean): string {
        const edge = super.edgeOfWeek(date, isLast);
        const month = monthOf(date);
        return monthOf(edge) === month ? edge : isLast ? dateInMonth(month, 31) : `${month}-01`;
    }

    protected override firstStop(): string {
        const now = today();
        return this.shown.includes(monthOf(now)) ? now : `${this.shown[0]}-01`;
    }

    // One end or both

    private onSwitch(ends: Ends): void {
        const { range } = this;
        this.ends = ends;
        if (range === null) return;
        const { from, to } = range;
        const day = startOf(range);
        const next = ends === "from" ? { from: day, to: null } : ends === "to" ? { from: null, to: to ?? from } : isWhole(range) ? range : rangeToward(day, day, this.props);
        // When one day isn't enough for a range, the end stays, and with Shift the range grows from it.
        if (!next) return;
        this.anchorAt(next);
        this.choose(next as RangeValue<OpenEnded>, new Event("change"));
    }

    protected override rangeOfDay(date: string): OpenDateRange {
        return { from: this.ends === "to" ? null : date, to: this.ends === "from" ? null : date };
    }

    protected override get rulesOfDay(): RangeRules {
        return this.ends === "range" ? this.props : { ...this.props, minDays: undefined };
    }

    protected override choose(value: RangeValue<OpenEnded> | null, event: Event): void {
        this.ends = endsOf(value);
        super.choose(value, event);
        this.showSwitch(); // also for the same value
    }

    private showSwitch(): void {
        const { root, props } = this;
        const place = this.switch.mount();
        const isThere = props.openEnded ?? false;
        root.toggleAttribute("data-open-ended", isThere);
        if (!isThere) place.remove();
        else if (place.parentNode !== root) root.prepend(place);
        this.switch.update({ value: this.ends });
    }

    // What is shown

    protected override showDays(): void {
        const { root, props, shown, headers, blocks, gap, locale } = this;
        const { min, max } = props;
        setAttribute(root, "data-orientation", this.isInColumns ? undefined : "vertical");
        this.showSwitch();
        this.showWeekdays(this.weekdays);
        // Each header leaves a month for the other one.
        const ends = [
            { min, max: max && dateInMonth(shiftMonth(monthOf(max), -1), 31) },
            { min: min && `${shiftMonth(monthOf(min), 1)}-01`, max },
        ];
        shown.forEach((month, index) => {
            const { min: from, max: to } = ends[index]!;
            // When only one month is possible, both stay where they are.
            const isFixed = from !== undefined && to !== undefined && from > to;
            headers[index]!.show({ month, locale, min: isFixed ? `${month}-01` : from, max: isFixed ? `${month}-01` : to });
            blocks[index]!.setAttribute("aria-label", `${monthName(locale, Number(month.slice(5)))} ${Number(month.slice(0, 4))}`);
            this.showMonth(index, month);
        });
        const hasLeftOut = shown[1] !== shiftMonth(shown[0], 1);
        gap.toggleAttribute("data-torn", hasLeftOut);
        setAttribute(gap, "title", hasLeftOut ? dateTexts.monthsLeftOut : undefined);
    }

    /** Always six weeks. The empty ones are at the outer side, so that the months stand close together. */
    private showMonth(index: number, month: string): void {
        const first = `${month}-01`;
        const start = toDay(first) - ((weekdayOf(first) - this.weekStart + 7) % 7);
        const count = Math.ceil((toDay(dateInMonth(month, 31)) - start + 1) / 7);
        const empty = index === 0 && this.isInColumns ? WEEKS - count : 0;
        this.weeks[index]!.forEach((week, at) => {
            week.days.forEach((day, weekday) => {
                const date = fromDay(start + (at - empty) * 7 + weekday);
                this.paint(day, date !== undefined && monthOf(date) === month ? date : undefined);
            });
        });
    }
}

import { checkDate, dateInMonth, FIRST_DATE, fromDay, isDate, LAST_DATE, monthOf, shiftMonth, toDay, today } from "../../dates.js";
import { hasDays, monthInside } from "../../dayRules.js";
import { checkRange, startOf, type DateRange, type OpenDateRange } from "../../ranges.js";
import { CalendarBase, type CommonCalendarProps } from "./CalendarBase.js";
import { WeekRow, type DayCell } from "./DayCell.js";
import type { DayDrag } from "./DayDrag.js";
import { MonthHeader } from "./MonthHeader.js";
import { StripMotion } from "./StripMotion.js";

export type CalendarSelection = "day" | "range";

/** The value: a day is "2026-03-11", a range { from, to }. */
export type CalendarValue<Selection extends CalendarSelection> = Selection extends "range" ? DateRange : string;

export interface CalendarProps<Selection extends CalendarSelection = "day"> extends CommonCalendarProps<CalendarValue<Selection>> {
    /** "range": the user selects several days in a row. Without it, one day. */
    selection?: Selection | undefined;
    /** The month that is shown, "2026-03". Without it, that of the value, or this month. */
    month?: string | undefined;
    /** The user has gone to another month. */
    onMonthChange?: ((month: string) => void) | undefined;
    /** The weeks go on without an end, and the mouse wheel moves them. */
    scrollable?: boolean | undefined;
    /** "month": only the weeks that the month has, so the height changes. Without it there are always six. Not when it scrolls. */
    weeks?: "month" | undefined;
}

const WEEKS = 6;

/** One month, of which a day or a range can be selected, or a strip of weeks that scrolls. */
export class Calendar<Selection extends CalendarSelection = "day"> extends CalendarBase<CalendarValue<Selection>, CalendarProps<Selection>> {
    private readonly header = new MonthHeader((month) => this.goByUser(month));
    private readonly grid = document.createElement("div");
    private readonly weekdays = this.weekdayLabels();
    private readonly strip = document.createElement("div");
    private rows: WeekRow[] = [];
    /** The number of the week that a row shows. */
    private readonly weekOfRow = new Map<WeekRow, number>();
    private readonly motion = new StripMotion(this.strip, WEEKS, (isByUser) => this.onMotion(isByUser));
    private shownMonth = "";
    /** The keyboard goes to this day, which isn't in view yet. */
    private awaited: string | undefined;
    private isScrollingAtEdge = false;

    constructor(props: CalendarProps<Selection> = {}) {
        super(document.createElement("div"), props);
        this.check(this.props);
    }

    /** The month that is shown. */
    get month(): string {
        return this.shownMonth;
    }

    protected override get isRange(): boolean {
        return this.props.selection === "range";
    }

    protected override get cells(): DayCell[] {
        return this.rows.flatMap((row) => row.days);
    }

    protected override check(props: CalendarProps<Selection>): void {
        super.check(props);
        if (props.month !== undefined && !isDate(`${props.month}-01`)) {
            throw new Error(`month: ${JSON.stringify(props.month)} is no month. Write it like "2026-03".`);
        }
    }

    protected override checkValue(value: CalendarValue<Selection>, name: string, { selection }: CalendarProps<Selection>): void {
        if (selection === "range") checkRange(value as DateRange, name);
        else checkDate(value, name);
    }

    protected override build(): void {
        const { root, header, grid, strip, motion } = this;
        grid.className = "pk-calendar-grid";
        grid.setAttribute("role", "grid");
        const names = document.createElement("div");
        names.className = "pk-calendar-week";
        names.setAttribute("aria-hidden", "true"); // the name of each day has the weekday
        names.append(...this.weekdays);
        strip.className = "pk-calendar-weeks";
        strip.setAttribute("role", "rowgroup");
        grid.append(names, strip);
        root.append(header.root, grid);
        this.listen(grid, "wheel", (event) => {
            if (this.isScrollingAtEdge) event.preventDefault();
            else if (this.props.scrollable) motion.onWheel(event);
        });
        this.listen(strip, "pointerdown", (event) => this.props.scrollable && event.pointerType === "touch" && motion.onTouch(event));
        this.listen(strip, "focusin", (event) => this.bringIntoView((event.target as HTMLElement).dataset.date));
        this.own(() => header.dispose());
        this.own(() => motion.stop());
        this.setMonth(this.monthToShow());
    }

    protected override onUpdate(changes: Partial<CalendarProps<Selection>>): void {
        super.onUpdate(changes);
        if (!this.isGiven("month") && "value" in changes) this.props.month = undefined; // the value is newer
    }

    protected override followProps(before: CalendarProps<Selection>, isOtherValue: boolean): void {
        const { props, range, shownMonth } = this;
        const isInView = range !== null && monthOf(range.from!) <= shownMonth && monthOf(range.to!) >= shownMonth;
        const isOtherMonth = props.month !== undefined && props.month !== before.month;
        if (isOtherMonth || (isOtherValue && !isInView)) return this.setMonth(this.monthToShow());
        const { min, max, scrollable, weekStart } = props;
        const isSame = min === before.min && max === before.max && scrollable === before.scrollable && weekStart === before.weekStart;
        if (!isSame) this.setMonth(monthInside(shownMonth, props));
    }

    // Months

    private monthToShow(): string {
        const { month } = this.props;
        return monthInside(month ?? monthOf(this.range?.from ?? today()), this.props);
    }

    /** At once. */
    private setMonth(month: string): void {
        const { min, max } = this.props;
        const { motion } = this;
        this.shownMonth = month;
        motion.first = this.weekOf(`${monthOf(min ?? FIRST_DATE)}-01`);
        motion.last = Math.max(motion.first, this.weekOf(dateInMonth(monthOf(max ?? LAST_DATE), 31)) - WEEKS + 1);
        motion.jump(this.weekOf(`${month}-01`));
    }

    private goByUser(month: string): void {
        const isOther = month !== this.shownMonth;
        this.shownMonth = this.props.month = month;
        const top = this.weekOf(`${month}-01`);
        if (this.props.scrollable && top !== this.motion.goal) this.motion.go(top);
        if (!isOther) return;
        this.show();
        this.props.onMonthChange?.(month);
    }

    protected override goToValue(range: OpenDateRange): void {
        this.goByUser(monthOf(startOf(range)));
    }

    protected override goToDay(date: string, _from: string, goesToMonth: boolean): string | undefined {
        const month = monthOf(date);
        const isPossible = hasDays(month, this.props);
        if (this.props.scrollable) {
            const week = this.weekOf(date);
            const { first, last, goal } = this.motion;
            if (goesToMonth ? !isPossible : week < first || week >= last + WEEKS) return undefined;
            this.awaited = date;
            if (goesToMonth) this.goByUser(month);
            else if (week < goal || week >= goal + WEEKS) this.motion.go(week < goal ? week : week - WEEKS + 1, true);
            this.showRows(true); // so that the day is there
            this.awaited = undefined;
        } else if ((goesToMonth || !this.cellOf(date)) && isPossible) {
            this.active = date;
            this.goByUser(month);
        }
        return date;
    }

    protected override firstStop(): string {
        const now = today();
        return monthOf(now) === this.shownMonth ? now : `${this.shownMonth}-01`;
    }

    // Weeks have numbers, so that a strip can count them.

    private weekOf(date: string): number {
        return Math.floor((toDay(date) - this.firstDayOf(0)) / 7);
    }

    private firstDayOf(week: number): number {
        return week * 7 + this.weekStart - 4; // 1970-01-01 was a Thursday
    }

    // What is shown

    protected override showDays(): void {
        const { props, shownMonth, grid, strip, root } = this;
        this.header.show({ month: shownMonth, locale: this.locale, min: props.min, max: props.max });
        this.showWeekdays(this.weekdays);
        root.toggleAttribute("data-scrollable", props.scrollable ?? false);
        if (this.isRange) grid.setAttribute("aria-multiselectable", "true");
        else grid.removeAttribute("aria-multiselectable");
        if (props.scrollable) return this.showRows(true);

        const first = this.weekOf(`${shownMonth}-01`);
        const last = this.weekOf(dateInMonth(shownMonth, 31));
        while (this.rows.length > WEEKS) this.removeRow(this.rows.at(-1)!);
        while (this.rows.length < WEEKS) this.addRow();
        this.rows.forEach((row, index) => {
            row.root.hidden = props.weeks === "month" && first + index > last;
            row.root.style.removeProperty("--pk-at");
            this.showRow(row, first + index);
        });
        strip.append(...(this.isInOrder() ? [] : this.rows.map((row) => row.root)));
    }

    private isInOrder(): boolean {
        return this.rows.every((row, index) => this.strip.children[index] === row.root);
    }

    private addRow(): WeekRow {
        const row = new WeekRow();
        this.rows.push(row);
        this.strip.append(row.root);
        return row;
    }

    private removeRow(row: WeekRow): void {
        row.root.remove();
        this.weekOfRow.delete(row);
        this.rows.splice(this.rows.indexOf(row), 1);
    }

    private showRow(row: WeekRow, week: number): void {
        const { scrollable = false } = this.props;
        this.weekOfRow.set(row, week);
        const first = this.firstDayOf(week);
        row.days.forEach((day, index) => {
            const date = fromDay(first + index);
            this.paint(day, date, date !== undefined && monthOf(date) !== this.shownMonth, scrollable);
        });
    }

    /** The strip: the rows in view, and that of the day with the focus, which would lose it otherwise. */
    private showRows(isRepaint: boolean): void {
        const { strip, motion, weekOfRow } = this;
        const needed = new Set<number>();
        for (let week = Math.floor(motion.top); week < motion.top + WEEKS; week++) needed.add(week);
        if (this.awaited) needed.add(this.weekOf(this.awaited));
        if (this.active && strip.contains(document.activeElement)) needed.add(this.weekOf(this.active));
        const free = this.rows.filter((row) => !needed.has(weekOfRow.get(row) ?? NaN));
        const there = new Set(this.rows.filter((row) => !free.includes(row)).map((row) => weekOfRow.get(row)!));
        for (const row of this.rows) if (isRepaint && !free.includes(row)) this.showRow(row, weekOfRow.get(row)!);
        for (const week of needed) if (!there.has(week)) this.showRow(free.pop() ?? this.addRow(), week);
        for (const row of free) this.removeRow(row);
        for (const row of this.rows) {
            row.root.hidden = false;
            row.root.style.setProperty("--pk-at", String(weekOfRow.get(row)! - motion.top));
        }
    }

    private onMotion(isByUser: boolean): void {
        const month = isByUser ? this.monthInView() : this.shownMonth;
        const isOther = month !== this.shownMonth;
        this.shownMonth = month;
        if (isOther) this.props.month = month;
        if (isOther) this.show();
        else {
            this.beginPaint();
            this.showRows(false);
            if (this.cells.some((day) => day.hasText)) this.root.setAttribute("data-texts", "");
            this.showTabStop();
        }
        if (isOther) this.props.onMonthChange?.(month);
    }

    /** That of the first day 1 from the top, in a week of which at least half is in view. */
    private monthInView(): string {
        const first = fromDay(this.firstDayOf(Math.ceil(this.motion.top - 0.5))) ?? FIRST_DATE;
        return monthInside(first.endsWith("-01") ? monthOf(first) : shiftMonth(monthOf(first), 1), this.props);
    }

    /** Tab has gone to a day that the wheel has moved away. */
    private bringIntoView(date: string | undefined): void {
        const { motion } = this;
        if (!this.props.scrollable || !date) return;
        const week = this.weekOf(date);
        if (week <= motion.goal - 1) motion.go(week, true);
        else if (week >= motion.goal + WEEKS) motion.go(week - WEEKS + 1, true);
    }

    // Dragging a range

    protected override canDrag(event: PointerEvent): boolean {
        return !(this.props.scrollable && event.pointerType === "touch"); // the finger scrolls
    }

    protected override onDragged(drag: DayDrag): void {
        if (this.props.scrollable && !this.isScrollingAtEdge) {
            this.isScrollingAtEdge = true;
            this.motion.scrollAtEdge(() => drag.y, () => drag.look());
        }
    }

    protected override onDragEnd(): void {
        if (!this.isScrollingAtEdge) return;
        this.isScrollingAtEdge = false;
        this.motion.settle();
    }

    /** Beside the strip the nearest day counts, so that the range grows while it scrolls. */
    protected override dayAt(x: number, y: number): string | undefined {
        if (!this.props.scrollable) return super.dayAt(x, y);
        const { left, right, top, bottom } = this.strip.getBoundingClientRect();
        return super.dayAt(Math.min(right - 2, Math.max(left + 2, x)), Math.min(bottom - 2, Math.max(top + 2, y)));
    }
}

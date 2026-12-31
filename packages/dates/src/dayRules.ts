import { checkDate, monthOf, today, weekdayOf } from "./dates.js";

/**
 * Days that can't be chosen: a date, several days with both ends, days of the week (0 is Sunday), all days before or after today,
 * or a function.
 */
export type DisabledDays =
    | string
    | { from: string; to: string }
    | { weekdays: number[] }
    | "past"
    | "future"
    | ((date: string) => boolean);

export interface DayRules {
    /** The first and the last day that can be chosen. */
    min?: string | undefined;
    max?: string | undefined;
    disabledDays?: DisabledDays | DisabledDays[] | undefined;
}

/** Why a date can't be chosen. "text": it is no date, or isn't finished. "year": typed, and far away, without a min or max there. */
export type DateProblem = "text" | "year" | "min" | "max" | "disabled";

export function checkRules({ min, max, disabledDays }: DayRules): void {
    if (min !== undefined) checkDate(min, "min");
    if (max !== undefined) checkDate(max, "max");
    if (min !== undefined && max !== undefined && min > max) throw new Error(`min: ${min} is after max: ${max}`);
    for (const days of asArray(disabledDays)) {
        if (typeof days === "string" && days !== "past" && days !== "future") checkDate(days, "disabledDays");
        else if (typeof days === "object" && "from" in days) {
            checkDate(days.from, "disabledDays.from");
            checkDate(days.to, "disabledDays.to");
        }
    }
}

export function problemOf(date: string, { min, max, disabledDays }: DayRules): Exclude<DateProblem, "text" | "year"> | undefined {
    if (min !== undefined && date < min) return "min";
    if (max !== undefined && date > max) return "max";
    return asArray(disabledDays).some((days) => isIn(date, days)) ? "disabled" : undefined;
}

/** Whether the month has a day between min and max. */
export function hasDays(month: string, { min, max }: DayRules): boolean {
    return (min === undefined || month >= monthOf(min)) && (max === undefined || month <= monthOf(max));
}

/** The month itself, or the nearest one that has a day between min and max. */
export function monthInside(month: string, { min, max }: DayRules): string {
    if (min !== undefined && month < monthOf(min)) return monthOf(min);
    return max !== undefined && month > monthOf(max) ? monthOf(max) : month;
}

function isIn(date: string, days: DisabledDays): boolean {
    if (typeof days === "function") return days(date);
    if (days === "past") return date < today();
    if (days === "future") return date > today();
    if (typeof days === "string") return date === days;
    return "weekdays" in days ? days.weekdays.includes(weekdayOf(date)) : date >= days.from && date <= days.to;
}

function asArray(days: DisabledDays | DisabledDays[] | undefined): DisabledDays[] {
    return days === undefined ? [] : Array.isArray(days) ? days : [days];
}

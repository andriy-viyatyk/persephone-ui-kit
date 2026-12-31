import { checkDate, fromDay, toDay } from "./dates.js";
import { checkRules, problemOf, type DateProblem, type DayRules } from "./dayRules.js";

/** Both days belong to it, and `from` isn't after `to`. */
export interface DateRange {
    from: string;
    to: string;
}

/** One of the two may be `null`: from March 5 on, or until March 5. Never both. */
export interface OpenDateRange {
    from: string | null;
    to: string | null;
}

export interface RangeRules extends DayRules {
    /** How many days a range must and may have, with both ends. */
    minDays?: number | undefined;
    maxDays?: number | undefined;
    /** A range may go over days that can't be chosen, but not begin or end there. */
    spanDisabled?: boolean | undefined;
}

/** "order": it ends before it begins. "length": it has too few or too many days. */
export type RangeProblem = DateProblem | "order" | "length";

export function checkRange(value: OpenDateRange, name: string, isOpenEnded = false): void {
    if (typeof value !== "object") throw new Error(`${name}: ${JSON.stringify(value)} is no range. Write it like { from: "2026-03-11", to: "2026-03-20" }.`);
    if (value.from === null && value.to === null) throw new Error(`${name}: a range without any end is null`);
    if (!isOpenEnded || value.from !== null) checkDate(value.from, `${name}.from`);
    if (!isOpenEnded || value.to !== null) checkDate(value.to, `${name}.to`);
    if (isWhole(value) && value.from > value.to) throw new Error(`${name}: from ${value.from} is after to ${value.to}`);
}

export function checkRangeRules(rules: RangeRules): void {
    checkRules(rules);
    const { minDays = 1, maxDays = Infinity } = rules;
    if (!(minDays >= 1 && maxDays >= minDays)) throw new Error(`minDays: ${minDays} and maxDays: ${maxDays} don't fit together`);
}

/** It has both ends. */
export function isWhole(range: OpenDateRange): range is DateRange {
    return range.from !== null && range.to !== null;
}

/** It has no first day: until March 5. */
export function hasNoStart(range: OpenDateRange): boolean {
    return range.from === null;
}

/** What of a range the user chooses: one of its ends, or both. */
export type Ends = "from" | "to" | "range";

/** Which ends it has. `null` can still get both. */
export function endsOf(range: OpenDateRange | null): Ends {
    if (range === null || isWhole(range)) return "range";
    return hasNoStart(range) ? "to" : "from";
}

/** The first end that there is. */
export function startOf({ from, to }: OpenDateRange): string {
    return (from ?? to)!;
}

export function isSameRange(a: OpenDateRange | null, b: OpenDateRange | null): boolean {
    return a?.from === b?.from && a?.to === b?.to;
}

export function daysIn({ from, to }: DateRange): number {
    return toDay(to) - toDay(from) + 1;
}

/** With one end only this end counts. */
export function rangeProblemOf(range: OpenDateRange, rules: RangeRules): Exclude<RangeProblem, "text" | "year"> | undefined {
    if (!isWhole(range)) return problemOf(startOf(range), rules);
    const { from, to } = range;
    if (from > to) return "order";
    const atEnds = problemOf(from, rules) ?? problemOf(to, rules);
    if (atEnds) return atEnds;
    const { minDays = 1, maxDays = Infinity } = rules;
    const count = daysIn(range);
    if (count < minDays || count > maxDays) return "length";
    return rules.spanDisabled || lastBefore(from, to, rules) === to ? undefined : "disabled";
}

/**
 * The range that somebody gets who goes from one day toward another one: it ends earlier, where the rules want it.
 * `null` when there is none.
 */
export function rangeToward(anchor: string, toward: string, rules: RangeRules): DateRange | null {
    const { min = toward, max = toward, minDays = 1, maxDays = Infinity } = rules;
    if (problemOf(anchor, rules)) return null;
    let end = toward < min ? min : toward > max ? max : toward;
    if (Math.abs(toDay(end) - toDay(anchor)) >= maxDays) end = fromDay(toDay(anchor) + (maxDays - 1) * (end < anchor ? -1 : 1))!;
    end = lastBefore(anchor, end, rules);
    const range = end < anchor ? { from: end, to: anchor } : { from: anchor, to: end };
    return daysIn(range) < minDays ? null : range;
}

/** On the way from a day that can be chosen: the last one that can be reached. */
function lastBefore(start: string, end: string, rules: RangeRules): string {
    if (rules.disabledDays === undefined) return end;
    const first = toDay(start);
    const by = end < start ? -1 : 1;
    const length = Math.abs(toDay(end) - first);
    let result = start;
    for (let count = 1; count <= length; count++) {
        const date = fromDay(first + count * by)!;
        if (!problemOf(date, rules)) result = date;
        else if (!rules.spanDisabled) break;
    }
    return result;
}

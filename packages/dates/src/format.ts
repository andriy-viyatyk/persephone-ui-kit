import { checkDate, dateDefaults, isDate } from "./dates.js";
import { hasNoStart, isWhole, startOf, type DateRange, type OpenDateRange } from "./ranges.js";
import { dateTexts } from "./texts.js";

export type DatePart = "year" | "month" | "day";

/** A format such as "dd.MM.yyyy", taken apart. */
export interface DateFormat {
    /** In the order in which they are written. */
    parts: DatePart[];
    /** What stands before each part, and behind the last one: always four. */
    between: string[];
}

const PARTS: Record<string, DatePart> = { yyyy: "year", MM: "month", dd: "day" };
const known = new Map<string, DateFormat>();

export function readFormat(format: string): DateFormat {
    let result = known.get(format);
    if (result) return result;
    const parts = (format.match(/yyyy|MM|dd/g) ?? []).map((part) => PARTS[part]!);
    const between = format.split(/yyyy|MM|dd/);
    const isRight = parts.length === 3 && new Set(parts).size === 3 && between[1] && between[2] && !/[\p{L}\d]/u.test(between.join(""));
    if (!isRight) throw new Error(`format: "${format}" must have yyyy, MM and dd, with something between them that is no letter or digit.`);
    known.set(format, (result = { parts, between }));
    return result;
}

/** "" for `null`. */
export function formatDate(date: string | null, format: string = dateDefaults.format): string {
    if (date === null) return "";
    checkDate(date, "formatDate");
    const { parts, between } = readFormat(format);
    const texts: Record<DatePart, string> = { year: date.slice(0, 4), month: date.slice(5, 7), day: date.slice(8) };
    return parts.map((part, index) => between[index] + texts[part]).join("") + between[3];
}

/**
 * Reads a date that somebody has written: in the format, with one digit where two are usual, with other characters
 * between the parts, or with the year first. Two digits of a year are one of this century, and a time behind it is left
 * out. `null` when it is no date.
 */
export function parseDate(text: string, format: string = dateDefaults.format): string | null {
    const groups = withoutTimes(text).match(/\d+/g) ?? [];
    if (groups.length !== 3) return null;
    const parts: DatePart[] = groups[0]!.length === 4 ? ["year", "month", "day"] : readFormat(format).parts;
    const digits = Object.fromEntries(parts.map((part, index) => [part, groups[index]!])) as Record<DatePart, string>;
    const year = digits.year.length === 2 ? `20${digits.year}` : digits.year;
    const date = `${year}-${digits.month.padStart(2, "0")}-${digits.day.padStart(2, "0")}`;
    return isDate(date) ? date : null;
}

/** Between the two dates of a range. */
export const RANGE_SIGN = " – ";

/** "2026-03-11 – 2026-03-20", with one end "From 2026-03-11", and "" for `null`. */
export function formatRange(range: OpenDateRange | null, format: string = dateDefaults.format): string {
    if (range === null) return "";
    if (isWhole(range)) return formatDate(range.from, format) + RANGE_SIGN + formatDate(range.to, format);
    return (hasNoStart(range) ? dateTexts.toDate : dateTexts.fromDate).replace("{date}", formatDate(startOf(range), format));
}

/** Two dates with anything between them, or one, which is a range of one day. Read as in `parseDate`. */
export function parseRange(text: string, format: string = dateDefaults.format): DateRange | null {
    const dates = withoutTimes(text);
    const numbers = [...dates.matchAll(/\d+/g)];
    if (numbers.length !== 3 && numbers.length !== 6) return null;
    const middle = numbers[3]?.index ?? 0;
    const from = parseDate(middle ? dates.slice(0, middle) : dates, format);
    const to = middle ? parseDate(dates.slice(middle), format) : from;
    return from === null || to === null || from > to ? null : { from, to };
}

function withoutTimes(text: string): string {
    return text.replace(/[T\s,]+\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?(\s?[ap]\.?m\b\.?|z|[+-]\d{2}:?\d{2})?/gi, "");
}

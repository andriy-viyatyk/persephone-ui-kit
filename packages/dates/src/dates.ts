/**
 * Dates without a time and without a time zone, as texts: "2026-03-11". Such texts can be compared with < and >.
 * A month is "2026-03". For sums a date is the number of its day, so no time zone and no summer time can move it.
 */

/** What dates and times look like on the whole page. Change it once at the start: `dateDefaults.format = "dd.MM.yyyy"`. */
export const dateDefaults = {
    /** How dates are written and typed: yyyy, MM and dd, in any order, with something between them. */
    format: "yyyy-MM-dd",
    /** Times are written "14:30". `false`: "02:30 PM". */
    hours24: true,
    /** The first day of a week: 0 is Sunday, 1 Monday. */
    weekStart: 1,
    /** For the names of months and weekdays. */
    locale: "en",
    /** The day that counts as today. Without it, the date of the computer. */
    today: undefined as string | undefined,
};

const DAY = 86_400_000;
const FORM = /^(\d{4})-(\d\d)-(\d\d)$/;

export const FIRST_DATE = "0001-01-01";
export const LAST_DATE = "9999-12-31";
const FIRST_DAY = toDay(FIRST_DATE);
const LAST_DAY = toDay(LAST_DATE);

/** Whether it is a date in the form "2026-03-11" that exists. */
export function isDate(value: unknown): value is string {
    const parts = typeof value === "string" ? FORM.exec(value) : null;
    if (!parts) return false;
    const [year, month, day] = parts.slice(1).map(Number) as [number, number, number];
    return year > 0 && month >= 1 && month <= 12 && day >= 1 && day <= daysOfMonth(year, month);
}

/** Says in the error what was wrong: `name` is the option that the value was given to. */
export function checkDate(value: unknown, name: string): void {
    if (!isDate(value)) throw new Error(`${name}: ${JSON.stringify(value)} is no date. Write it like "2026-03-11".`);
}

export function daysOfMonth(year: number, month: number): number {
    if (month === 2) return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
    return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

/** The number of the day, counted from 1970-01-01. */
export function toDay(date: string): number {
    const at = new Date(0);
    at.setUTCFullYear(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8)));
    return at.getTime() / DAY;
}

/** `undefined` before the year 1 and after 9999. */
export function fromDay(day: number): string | undefined {
    return day < FIRST_DAY || day > LAST_DAY ? undefined : new Date(day * DAY).toISOString().slice(0, 10);
}

/** Today, as the calendars see it. */
export function today(): string {
    return dateDefaults.today ?? toDateString(new Date());
}

/** The date that a `Date` has on this computer. */
export function toDateString(at: Date): string {
    return dateOf(at.getFullYear(), at.getMonth() + 1, at.getDate());
}

export function dateOf(year: number, month: number, day: number): string {
    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** The first and the last date that there are end the way. */
export function addDays(date: string, days: number): string {
    checkDate(date, "addDays");
    return fromDay(Math.min(LAST_DAY, Math.max(FIRST_DAY, toDay(date) + days)))!;
}

/** The same day of another month, or its last one: a month after January 31 is February 28. */
export function addMonths(date: string, months: number): string {
    checkDate(date, "addMonths");
    const month = shiftMonth(monthOf(date), months);
    return dateInMonth(month, Number(date.slice(8)));
}

/** 0 is Sunday. */
export function weekdayOf(date: string): number {
    return (((toDay(date) + 4) % 7) + 7) % 7;
}

// Months

export function monthOf(date: string): string {
    return date.slice(0, 7);
}

/** This day of the month, or its last one. */
export function dateInMonth(month: string, day: number): string {
    const year = Number(month.slice(0, 4));
    const number = Number(month.slice(5));
    return dateOf(year, number, Math.min(day, daysOfMonth(year, number)));
}

export function shiftMonth(month: string, months: number): string {
    const count = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1 + months;
    const inside = Math.min(9999 * 12 + 11, Math.max(12, count));
    return dateOf(Math.floor(inside / 12), (inside % 12) + 1, 1).slice(0, 7);
}

// Names

const formats = new Map<string, Intl.DateTimeFormat>();

function nameIn(locale: string, date: string, options: Intl.DateTimeFormatOptions): string {
    const key = locale + JSON.stringify(options);
    let format = formats.get(key);
    if (!format) formats.set(key, (format = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" })));
    return format.format(toDay(date) * DAY);
}

/** "March". `month` is 1 to 12. */
export function monthName(locale: string, month: number, length: "long" | "short" = "long"): string {
    // Alone, not in a date: some languages have another form for that.
    return nameIn(locale, dateOf(2026, month, 1), { month: length });
}

/** "Monday". 0 is Sunday. */
export function weekdayName(locale: string, weekday: number, length: "long" | "short" = "long"): string {
    return nameIn(locale, dateOf(2026, 3, 1 + weekday), { weekday: length }); // 2026-03-01 is a Sunday
}

/** "Wednesday, March 11, 2026" */
export function longDate(locale: string, date: string): string {
    return nameIn(locale, date, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

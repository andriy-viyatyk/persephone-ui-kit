import { dateDefaults } from "./dates.js";

/**
 * Times of a day, as texts with 24 hours: "14:30". Such texts can be compared with < and >. For sums a time is the number
 * of minutes since midnight.
 */

/** The earliest and the latest time that can be chosen. */
export interface TimeRules {
    min?: string | undefined;
    max?: string | undefined;
}

/** Why a time can't be taken. "text": it is no time, or isn't finished. */
export type TimeProblem = "text" | "min" | "max";

export type Half = "AM" | "PM";

export const NOON = 12 * 60;
const FORM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Whether it is a time in the form "14:30". */
export function isTime(value: unknown): value is string {
    return typeof value === "string" && FORM.test(value);
}

/** Says in the error what was wrong: `name` is the option that the value was given to. */
export function checkTime(value: unknown, name: string): void {
    if (!isTime(value)) throw new Error(`${name}: ${JSON.stringify(value)} is no time. Write it with 24 hours, like "14:30".`);
}

export function checkTimeRules({ min, max }: TimeRules): void {
    if (min !== undefined) checkTime(min, "min");
    if (max !== undefined) checkTime(max, "max");
    if (min !== undefined && max !== undefined && min > max) throw new Error(`min: ${min} is after max: ${max}`);
}

export function timeProblemOf(time: string, { min, max }: TimeRules): Exclude<TimeProblem, "text"> | undefined {
    if (min !== undefined && time < min) return "min";
    return max !== undefined && time > max ? "max" : undefined;
}

/** The time itself, or the nearest one that is allowed. */
export function timeInside(time: string, { min, max }: TimeRules): string {
    if (min !== undefined && time < min) return min;
    return max !== undefined && time > max ? max : time;
}

/** Whether a time between the two, with both ends, is allowed. They are minutes since midnight. */
export function hasTimes(from: number, to: number, { min, max }: TimeRules): boolean {
    return (min === undefined || toMinutes(min) <= to) && (max === undefined || toMinutes(max) >= from);
}

export function toMinutes(time: string): number {
    return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}

export function timeOf(hour: number, minute: number): string {
    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** The time that a `Date` has on this computer. */
export function toTimeString(at: Date): string {
    return timeOf(at.getHours(), at.getMinutes());
}

// AM and PM

export function halfOf(hour: number): Half {
    return hour * 60 < NOON ? "AM" : "PM";
}

/** 12, 1, 2 to 11 */
export function hourInHalf(hour: number): number {
    return hour % 12 || 12;
}

/** The hour of the day for one that somebody has said. Without AM or PM 7 to 11 is the morning, 12 to 6 the afternoon. */
export function hourOfDay(hour: number, half: Half | undefined): number {
    if (hour === 0 || hour > 12) return hour;
    const isAfternoon = half ? half === "PM" : hour < 7 || hour === 12;
    return (hour % 12) + (isAfternoon ? 12 : 0);
}

// To a text and back

/** "14:30", or "02:30 PM". "" for `null`. */
export function formatTime(time: string | null, hours24: boolean = dateDefaults.hours24): string {
    if (time === null) return "";
    checkTime(time, "formatTime");
    if (hours24) return time;
    const hour = Number(time.slice(0, 2));
    return `${String(hourInHalf(hour)).padStart(2, "0")}${time.slice(2)} ${halfOf(hour)}`;
}

const WRITTEN = /^(\d{1,2})(?:\s*[:.]\s*(\d{2})(?:[:.]\d{2}(?:[.,]\d+)?)?)?\s*(?:([ap])\.?\s?m?\.?)?$/i;
const WITHOUT_SIGN = /^(\d{1,2})(\d{2})\s*(?:([ap])\.?\s?m?\.?)?$/i;

/**
 * Reads a time that somebody has written: "14:30", "2:30 pm", "230p", "2.30 p.m." or "9". Seconds are left out. `null`
 * when it is no time. Without `hours24` a time with neither AM nor PM is one that people mean: "2:30" is in the
 * afternoon, but "02:30" is the time in the night.
 */
export function parseTime(text: string, hours24: boolean = dateDefaults.hours24): string | null {
    const found = WRITTEN.exec(text.trim()) ?? WITHOUT_SIGN.exec(text.trim());
    if (!found) return null;
    const written = found[1]!;
    const hour = Number(written);
    const minute = Number(found[2] ?? 0);
    const half: Half | undefined = found[3] ? (/a/i.test(found[3]) ? "AM" : "PM") : undefined;
    if (hour > 23 || minute > 59) return null;
    if (half) {
        const at = hourOfDay(hour, half);
        return halfOf(at) === half ? timeOf(at, minute) : null; // not 14:30 AM
    }
    const isExact = hours24 || written.startsWith("0");
    return timeOf(isExact ? hour : hourOfDay(hour, undefined), minute);
}

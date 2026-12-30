import { daysOfMonth, FIRST_DATE, isDate, LAST_DATE, today } from "../../dates/dates.js";
import type { DayRules } from "../../dates/dayRules.js";
import { formatDate, formatRange, parseDate, parseRange, RANGE_SIGN, readFormat, type DatePart } from "../../dates/format.js";
import { FIRST_YEAR, LAST_YEAR } from "../calendar/MonthHeader.js";
import type { MaskPart, MaskProps } from "../masked-input/MaskedInput.js";

const HINTS: Record<DatePart, string> = { year: "yyyy", month: "mm", day: "dd" };
const PLACE: Record<DatePart, [number, number]> = { year: [0, 4], month: [5, 7], day: [8, 10] };

/** The parts of a date, as they stand in the mask. */
export function textsOf(date: string | null, format: string): string[] | undefined {
    return date === null ? undefined : readFormat(format).parts.map((part) => date.slice(...PLACE[part]));
}

/** `undefined` when the parts are no date, or it isn't finished. A year far away is a typing error, unless min or max is there. */
export function dateIn(texts: readonly string[], format: string, { min, max }: DayRules): string | undefined {
    const { parts } = readFormat(format);
    const text = (part: DatePart) => texts[parts.indexOf(part)]!;
    if (text("year").length !== 4) return undefined;
    const date = `${text("year")}-${text("month").padStart(2, "0")}-${text("day").padStart(2, "0")}`;
    const year = Number(text("year"));
    const first = Math.min(FIRST_YEAR, Number((min ?? "9999").slice(0, 4)));
    const last = Math.max(LAST_YEAR, Number((max ?? "0").slice(0, 4)));
    return isDate(date) && year >= first && year <= last ? date : undefined;
}

/** How a date is typed. */
export function dateMask(format: string): MaskProps {
    const { parts, between } = readFormat(format);
    /** The day that the user wants: after January 31, February 28, it is March 31 again. */
    let wantedDay = 0;
    const day = parts.indexOf("day");
    const month = parts.indexOf("month");
    const year = parts.indexOf("year");
    const all: Record<DatePart, MaskPart> = {
        year: {
            hint: HINTS.year,
            range: () => [1, 9999],
            isRound: false,
            start: () => Number(today().slice(0, 4)),
            complete: (text) => (text.length === 2 ? `20${text}` : text),
        },
        month: { hint: HINTS.month, range: () => [1, 12], isRound: true, start: () => Number(today().slice(5, 7)) },
        // A day that the typed month doesn't have can be typed: it is refused then, instead of becoming another one.
        day: { hint: HINTS.day, range: () => [1, 31], isRound: true, start: () => Number(today().slice(8)) },
    };
    return {
        parts: parts.map((part) => all[part]),
        between,
        settle(texts, changed) {
            if (changed === day) wantedDay = Number(texts[day]);
            else if (texts[day] !== "" && Number(texts[month]) > 0) {
                // Without a complete year February may have 29 days.
                const last = daysOfMonth(texts[year]!.length === 4 ? Number(texts[year]) : 2024, Number(texts[month]));
                texts[day] = String(Math.min(Math.max(wantedDay, Number(texts[day])), last)).padStart(2, "0");
            }
        },
        reset() {
            wantedDay = 0;
        },
        read(text) {
            const date = parseDate(text, format);
            wantedDay = 0;
            return textsOf(date, format);
        },
    };
}

const EVERY_YEAR: DayRules = { min: FIRST_DATE, max: LAST_DATE };

/** Two dates, one after the other. With `isOpenEnded` one of them may stay empty. */
export function rangeMask(format: string, isOpenEnded: () => boolean): MaskProps {
    const dates = [dateMask(format), dateMask(format)] as const;
    const [from, to] = dates;
    const count = from.parts.length;
    return {
        parts: [...from.parts, ...to.parts],
        between: [...from.between.slice(0, -1), from.between.at(-1)! + RANGE_SIGN + to.between[0]!, ...to.between.slice(1)],
        settle(texts, changed) {
            const start = changed < count ? 0 : count;
            const own = texts.slice(start, start + count);
            dates[start === 0 ? 0 : 1].settle(own, changed - start);
            texts.splice(start, count, ...own);
        },
        reset() {
            for (const date of dates) date.reset!();
        },
        read(text) {
            const range = parseRange(text, format);
            if (!range) return undefined;
            // Each mask forgets the day that was wanted before.
            const parts = [from.read(formatDate(range.from, format))!, to.read(formatDate(range.to, format))!];
            const sides = text.split(RANGE_SIGN.trim());
            if (isOpenEnded() && sides.length === 2) {
                // "2026-03-11 – yyyy-mm-dd", copied from such a field
                sides.forEach((side, index) => !/\d/.test(side) && parts[index]!.fill(""));
            }
            return parts.flat();
        },
        asText(texts) {
            const [first, last] = [texts.slice(0, count), texts.slice(count)].map((own) => dateIn(own, format, EVERY_YEAR));
            const isEmpty = (own: readonly string[]): boolean => own.every((text) => text === "");
            if (!isOpenEnded()) return undefined;
            if (first && isEmpty(texts.slice(count))) return formatRange({ from: first, to: null }, format);
            return last && isEmpty(texts.slice(0, count)) ? formatRange({ from: null, to: last }, format) : undefined;
        },
    };
}

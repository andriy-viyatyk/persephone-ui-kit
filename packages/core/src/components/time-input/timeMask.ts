import { halfOf, hourInHalf, hourOfDay, parseTime, type Half } from "../../dates/times.js";
import type { MaskPart, MaskProps } from "../masked-input/MaskedInput.js";

/** What stands in the field, also while it is typed. */
export interface TypedTime {
    /** 0 to 23 */
    hour: number | undefined;
    minute: number | undefined;
    /** With AM and PM. It may stand there before the hour. */
    half: Half | undefined;
}

const HOUR = 0;
const MINUTE = 1;
const HALF = 2;
/** Where the arrow keys and the dropdown begin. */
export const FIRST_HOUR = 8;

const pad = (value: number): string => String(value).padStart(2, "0");

/** The parts of a time, as they stand in the mask: hour and minute, and without 24 hours AM or PM. */
export function partsOf({ hour, minute, half }: TypedTime, hours24: boolean): string[] {
    const last = minute === undefined ? "" : pad(minute);
    if (hour === undefined) return hours24 ? ["", last] : ["", last, half ?? ""];
    return hours24 ? [pad(hour), last] : [pad(hourInHalf(hour)), last, halfOf(hour)];
}

/** What the parts say, also when a part is typed only half. */
export function timeIn(parts: readonly string[]): TypedTime {
    const half = (parts[HALF] || undefined) as Half | undefined;
    const number = (text: string | undefined): number | undefined => (text ? Number(text) : undefined);
    const hour = number(parts[HOUR]);
    const is24 = parts.length === 2;
    return { hour: hour === undefined || is24 ? hour : hourOfDay(hour, half), minute: number(parts[MINUTE]), half };
}

/** How a time is typed. */
export function timeMask(hours24: boolean): MaskProps {
    /** An hour that the user has typed, but not left yet. */
    let isTyped = false;
    /** Two digits of an hour, when the digits of the minute follow them without a sign: 130 is 1:30, not 13:0. */
    let row: { digits: string; half: string } | undefined;

    const hour: MaskPart = {
        hint: "hh",
        // With AM and PM hardly anybody types 20 to 23. So 2 is a whole hour, and 230 half past two.
        range: () => [0, hours24 ? 23 : 19],
        isRound: true,
        start: () => FIRST_HOUR,
    };
    const minute: MaskPart = { hint: "mm", range: () => [0, 59], isRound: true, start: () => 0 };
    const half: MaskPart = {
        hint: "--",
        range: () => [0, 0],
        isRound: true,
        start: () => 0,
        takesDigits: false,
        canEmpty: (texts) => texts[HOUR] === "" && texts[MINUTE] === "",
    };

    const setHour = (texts: string[], value: number): void => {
        texts[HOUR] = pad(hours24 ? value : hourInHalf(value));
        if (!hours24) texts[HALF] = halfOf(value);
    };
    const finishHour = (texts: string[], isFull: boolean): void => {
        if (!isTyped) return;
        isTyped = false;
        const digits = texts[HOUR]!;
        const before = texts[HALF] ?? "";
        const value = Number(digits);
        // A typed 12 is always noon: hardly anybody means midnight.
        setHour(texts, hours24 || value === 12 ? value : hourOfDay(value, (before || undefined) as Half | undefined));
        row = isFull && digits.length === 2 ? { digits, half: before } : undefined;
    };
    const finishMinute = (texts: string[]): void => {
        const text = texts[MINUTE]!;
        if (text.length === 1) {
            const [first, second] = row?.digits ?? "";
            if (row && first !== "0" && Number(second) < 6) {
                if (!hours24) texts[HALF] = row.half;
                setHour(texts, hours24 ? Number(first) : hourOfDay(Number(first), (row.half || undefined) as Half | undefined));
                texts[MINUTE] = second! + text;
            } else texts[MINUTE] = `0${text}`;
        }
        row = undefined;
    };
    const reset = (): void => {
        isTyped = false;
        row = undefined;
    };

    return {
        parts: hours24 ? [hour, minute] : [hour, minute, half],
        between: hours24 ? ["", ":", ""] : ["", ":", " ", ""],
        reset,
        settle(texts, changed) {
            if (changed === HOUR) {
                isTyped = texts[HOUR] !== "";
                row = undefined;
            }
            // AM or PM goes with the last of hour and minute.
            if (!hours24 && changed !== HALF && texts[HOUR] === "" && texts[MINUTE] === "") texts[HALF] = "";
        },
        finish(texts, index, isFull) {
            if (index === HOUR) finishHour(texts, isFull);
            if (index === MINUTE) finishMinute(texts);
        },
        finishAll(texts) {
            if (texts[HOUR] !== "" && texts[MINUTE] === "") texts[MINUTE] = "00";
            if (!hours24 && texts[HOUR] === "" && texts[MINUTE] === "") texts[HALF] = "";
        },
        step(texts, index, by) {
            if (index === MINUTE) return false;
            const { hour, half } = timeIn(texts);
            if (index === HALF) {
                if (hour === undefined) texts[HALF] = half === "AM" ? "PM" : "AM";
                else setHour(texts, (hour + 12) % 24);
                return true;
            }
            // The whole day around, so AM becomes PM at noon.
            if (hour !== undefined) setHour(texts, (hour + by + 24) % 24);
            else {
                setHour(texts, FIRST_HOUR + (half === "PM" ? 12 : 0));
                if (texts[MINUTE] === "") texts[MINUTE] = "00";
            }
            return true;
        },
        key(texts, index, character) {
            if (!/[ap]/i.test(character)) {
                if (texts[MINUTE] === "") row = undefined; // 13:0 is 13:00
                return undefined;
            }
            if (hours24) return undefined;
            const isInHour = index === HOUR && texts[HOUR] !== "";
            finishHour(texts, false);
            finishMinute(texts);
            const { hour } = timeIn(texts);
            const half = character.toLowerCase() === "a" ? "AM" : "PM";
            if (hour === undefined) texts[HALF] = half;
            else setHour(texts, (hour % 12) + (half === "PM" ? 12 : 0));
            return isInHour ? MINUTE : index;
        },
        read(text) {
            const time = parseTime(text, hours24);
            if (time === null) return undefined;
            reset();
            return partsOf({ hour: Number(time.slice(0, 2)), minute: Number(time.slice(3)), half: undefined }, hours24);
        },
    };
}

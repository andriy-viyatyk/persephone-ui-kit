/**
 * The value of the built-in filter: a condition such as `{ op: "contains", text: "desk" }`. Reading one from what a page
 * wrote, testing rows with it, and its text in the filter bar. Everything after `readCondition` knows only the full form.
 */
import { addDays, formatDate, isDate, RANGE_SIGN, toDateString, type OpenDateRange } from "@persephone-ui/dates";
import { columnDisplayValue, dayOnly, formatDisplayValue, numberIn, readDate, valueLabel, valueTest } from "./cellValue.js";
import { describe, fail } from "./errors.js";
import { FILTER_OPS, filterOpLabel, inputOf, isFilterOp, isNegative } from "./filterOps.js";
import { daysOf, periodOf } from "./filterPresets.js";
import { isValuelessOption, optionFilterValues, optionValue, searchWords } from "./gridUtils.js";
import { gridTexts } from "./texts.js";
import type { Column, DisplayFormat, DisplayOption, Filter, FilterCondition, FilterPeriod } from "./types.js";

/** What of a column a condition depends on. */
export type ConditionColumn = Pick<Column<any>, "displayFormat" | "filterPresets">;

/** With both ends numbers, or both days. */
type RangeCondition = Extract<FilterCondition, { from: unknown }>;

// Reading

/**
 * The full form of a condition, or `undefined` when nothing would be filtered: no value, no text. Short forms are a list,
 * `["open"]`, for `in`, a text for `contains`, and `{ from, to }` for `range`. `where` names the value in the message when it is wrong.
 */
export function readCondition(value: unknown, where: string, column: ConditionColumn = {}): FilterCondition | undefined {
    const { displayFormat } = column;
    if (value === undefined || value === null) return undefined;
    if (Array.isArray(value)) return withValues("in", value, displayFormat);
    if (typeof value === "string") return readText({ op: "contains", text: value }, where);
    if (typeof value !== "object" || value instanceof Date) {
        fail(
            `\`${where}\` must be a condition such as { op: "contains", text: "desk" }, or an array of the values to ` +
                `keep, such as ["open", "closed"], but was ${describe(value)}. Omit it to remove the filter.`,
        );
    }
    const given = value as Record<string, unknown>;
    // { text } alone was always allowed.
    const op = given.op ?? ("from" in given || "to" in given || "period" in given ? "range" : "contains");
    if (!isFilterOp(op)) {
        fail(
            `\`${where}.op\` must be one of ${FILTER_OPS.map((one) => `"${one}"`).join(", ")}, but was ` +
                `${typeof op === "string" ? JSON.stringify(op) : describe(op)}.`,
        );
    }
    switch (inputOf(op)) {
        case "values":
            if (!Array.isArray(given.values)) {
                fail(`\`${where}.values\` must be an array, such as ["open", "closed"], but was ${describe(given.values)}.`);
            }
            return withValues(op as "in", given.values, displayFormat);
        case "texts": {
            const { texts } = given;
            if (!Array.isArray(texts) || !texts.every((text) => typeof text === "string")) {
                fail(`\`${where}.texts\` must be an array of strings, such as ["north", "south"], but was ${describe(texts)}.`);
            }
            const lines = texts.map((text) => text.trim()).filter(Boolean);
            return lines.length ? ({ op, texts: lines, ...readEmpty(given, op, where) } as FilterCondition) : undefined;
        }
        case "text":
            return readText({ ...given, op }, where);
        case "range":
            return readRange({ ...given, op }, where, column);
        case "nothing":
            return { op } as FilterCondition;
    }
}

function withValues(op: "in" | "notIn", values: readonly unknown[], displayFormat?: DisplayFormat): FilterCondition | undefined {
    if (!values.length) return undefined;
    return {
        op,
        values: values.map((option: any): DisplayOption => {
            if (option !== null && typeof option === "object" && "value" in option) return option;
            // The option "(undefined)" after a trip through JSON: it has its name, but no value.
            if (isValuelessOption(option)) return { ...option, value: undefined };
            return { value: option, label: valueLabel(option, displayFormat) };
        }),
    };
}

function readText(given: Record<string, unknown>, where: string): FilterCondition | undefined {
    const { op, text } = given;
    if (typeof text !== "string") {
        fail(`\`${where}.text\` must be a string, but was ${describe(text)}. Omit the value to remove the filter.`);
    }
    const trimmed = text.trim();
    return trimmed ? ({ op, text: trimmed, ...readEmpty(given, op as "contains", where) } as FilterCondition) : undefined;
}

function readRange(given: Record<string, unknown>, where: string, column: ConditionColumn): FilterCondition | undefined {
    const { op, period } = given;
    if (period !== undefined && period !== null && typeof period !== "string") {
        fail(`\`${where}.period\` must be the id of a period, such as "last-month", but was ${describe(period)}.`);
    }
    const known = period ? periodOf(period as string, column) : undefined;
    const { from = null, to = null } = (known ? daysOf(known) : given) as { from?: unknown; to?: unknown };
    if (from === null && to === null) {
        if (period) fail(`\`${where}.period\` is "${period}", which is none of the periods of this column, and there is no \`from\` or \`to\`.`);
        return undefined;
    }
    const ends = [from, to].map((end) => (end instanceof Date && !Number.isNaN(end.getTime()) ? toDateString(end) : end));
    const areAll = (isRight: (end: unknown) => boolean) => ends.every((end) => end === null || isRight(end));
    if (!areAll(Number.isFinite) && !areAll(isDate)) {
        const wrong = ends.map((end) => (typeof end === "string" ? JSON.stringify(end) : typeof end === "number" || end === null ? String(end) : describe(end)));
        fail(
            `\`${where}\` must have two numbers, { from: 100, to: 250 }, or two days, { from: "2026-03-11", to: "2026-03-20" }, ` +
                `of which one may be null, but had from ${wrong[0]} and to ${wrong[1]}.`,
        );
    }
    const [first, last] = ends as [string, string] | [number, number];
    if (first !== null && last !== null && first > last) fail(`\`${where}\`: from ${first} is after to ${last}.`);
    return { op, from: first, to: last, ...(period && { period }), ...readEmpty(given, op as "range", where) } as FilterCondition;
}

/** Only written when it differs from what the condition does anyway, so that the same filter always looks the same. */
function readEmpty({ empty }: Record<string, unknown>, op: FilterCondition["op"], where: string): { empty?: boolean } {
    if (empty === undefined || empty === null) return {};
    if (typeof empty !== "boolean") fail(`\`${where}.empty\` must be true or false, but was ${describe(empty)}.`);
    return empty === isNegative(op) ? {} : { empty };
}

/** Whether rows without a value pass. */
export function takesEmpty(condition: { op: FilterCondition["op"]; empty?: boolean }): boolean {
    return condition.empty ?? isNegative(condition.op);
}

// Testing rows

/** What the cell reads as. Nothing, or only spaces, is "empty". */
function shownText<R>(row: R, column: Column<R> | undefined, key: string): string {
    return formatDisplayValue(column ? columnDisplayValue(column, row) : (row as any)?.[key]);
}

export function isBlank<R>(row: R, column: Column<R> | undefined, key: string): boolean {
    return shownText(row, column, key).trim() === "";
}

/** A test for the rows, prepared once for all of them. `undefined`: every row passes. */
export function rowTest<R>(filter: Filter, column: Column<R> | undefined): ((row: R) => boolean) | undefined {
    const definition = column?.filter;
    const { columnKey: key, value, type } = filter;
    if (definition) {
        // A filter of the page's own sees the whole row. Without `match` the page filters by itself.
        if (value === undefined || value === null || !definition.match) return undefined;
        return (row) => definition.match!(value, row, column!);
    }
    if (type !== undefined && !isBuiltInType(type)) return undefined; // its definition went with the column
    // Read here too: `filterRows` is for applications as well, which write the short forms.
    const condition = readCondition(value, "value", { displayFormat: filter.displayFormat, filterPresets: column?.filterPresets });
    return condition && conditionTest(condition, column, key, column ? column.displayFormat : filter.displayFormat);
}

export function isBuiltInType(type: string): boolean {
    return type === "options" || type === "text";
}

function conditionTest<R>(condition: FilterCondition, column: Column<R> | undefined, key: string, displayFormat?: DisplayFormat): (row: R) => boolean {
    const { op } = condition;
    if ("values" in condition) {
        const isOne = valueTest(condition.values.map(optionValue));
        // A cell with several values has one of them, or none.
        const has: (row: R) => boolean =
            column?.filterValues || column?.formatValue
                ? (row) => optionFilterValues(row, column, key).some(isOne)
                : (row) => isOne((row as any)[key]);
        return op === "in" ? has : (row) => !has(row);
    }
    if ("from" in condition) return rangeTest(condition, column, key, displayFormat);
    if (!("text" in condition || "texts" in condition)) {
        return op === "blank" ? (row) => isBlank(row, column, key) : (row) => !isBlank(row, column, key);
    }
    const matches = textTest(condition);
    const keepsEmpty = takesEmpty(condition);
    const isNot = isNegative(op);
    return (row) => {
        const text = shownText(row, column, key).toLowerCase();
        return text.trim() === "" ? keepsEmpty : matches(text) !== isNot;
    };
}

/** For a text in small letters. */
function textTest(condition: Extract<FilterCondition, { text: string } | { texts: string[] }>): (text: string) => boolean {
    if ("texts" in condition) {
        const lines = condition.texts.map(searchWords);
        return (text) => lines.some((words) => words.every((word) => text.includes(word)));
    }
    const { op } = condition;
    const needle = condition.text.toLowerCase();
    if (op === "equals") return (text) => text === needle;
    if (op === "startsWith") return (text) => text.startsWith(needle);
    const words = searchWords(needle);
    return (text) => words.every((word) => text.includes(word));
}

function rangeTest<R>(condition: RangeCondition, column: Column<R> | undefined, key: string, displayFormat?: DisplayFormat): (row: R) => boolean {
    const isInside = typeof (condition.from ?? condition.to) === "number" ? numberTest(condition as { from: number | null; to: number | null }) : dayTest(condition as OpenDateRange);
    // Otherwise the cell shows something that was made from the value.
    const isShown = !column?.formatValue && displayFormat !== "date" && displayFormat !== "dateTime";
    const isNot = isNegative(condition.op);
    const keepsEmpty = takesEmpty(condition);
    const test = (row: R): boolean | undefined => {
        if (column?.filterValues) {
            const results = column.filterValues(row).map((value) => isInside(value, isShown));
            return results.includes(true) || (results.includes(false) ? false : undefined);
        }
        const value = (row as any)?.[key];
        return value === undefined && column?.formatValue ? isInside(column.formatValue(column, row), true) : isInside(value, isShown);
    };
    return (row) => {
        const result = test(row);
        // Only what can't be read is looked at again: the text of a date takes long to make.
        return result === undefined && isBlank(row, column, key) ? keepsEmpty : (result ?? false) !== isNot;
    };
}

/** `undefined`: it is no number. */
function numberTest({ from, to }: { from: number | null; to: number | null }): (value: unknown) => boolean | undefined {
    const [first, last] = [from ?? -Infinity, to ?? Infinity];
    return (value) => {
        const number = typeof value === "bigint" ? Number(value) : numberIn(value);
        return number === undefined || Number.isNaN(number) ? undefined : number >= first && number <= last;
    };
}

/** A day, which a time may follow. */
const DAY_FIRST = /^\d{4}-\d\d-\d\d(?!\d)/;

/**
 * `undefined`: it is no date. A number is a moment, as `Date.now()` gives it. `isShown`: a text stands in the cell as it is, so its day is
 * the one that the user reads there, and not that of the computer's time zone.
 */
function dayTest({ from, to }: OpenDateRange): (value: unknown, isShown: boolean) => boolean | undefined {
    const midnight = (date: string) => new Date(`${date}T00:00:00`).getTime();
    const start = from === null ? -Infinity : midnight(from);
    const next = to === null ? null : addDays(to, 1);
    const end = next === null || next === to ? Infinity : midnight(next); // no day comes after 9999-12-31
    return (value, isShown) => {
        if (typeof value === "string" && (isShown ? DAY_FIRST : dayOnly).test(value)) {
            const day = value.slice(0, 10);
            return (from === null || day >= from) && (to === null || day <= to);
        }
        const at = typeof value === "number" ? value : readDate(value)?.getTime();
        return at === undefined || Number.isNaN(at) ? undefined : at >= start && at < end;
    };
}

// Its text in the filter bar

/** Characters of the values in a tag. What doesn't fit is in the tooltip. */
const MAX_LENGTH = 32;

/** `short` is for a tag: "Open, Waiting +2". `full` has all values. */
export function conditionText(condition: FilterCondition, column: ConditionColumn = {}): { short: string; full: string } {
    const { op } = condition;
    const { displayFormat } = column;
    if ("values" in condition) {
        const say = (values: string) => (op === "in" ? values : gridTexts.filterNot(values));
        const labels = condition.values.map((option) => optionText(option, displayFormat));
        return { short: say(shortList(labels)), full: say(labels.join(", ")) };
    }
    const withEmpty = (text: string) => {
        const { empty } = condition as { empty?: boolean };
        return empty === undefined ? text : empty ? gridTexts.filterOrEmpty(text) : gridTexts.filterNotEmpty(text);
    };
    if ("from" in condition) {
        const range = rangeText(condition, column);
        // The name of a period begins with a capital letter, so it needs quotes within a sentence.
        const text = withEmpty(op === "range" ? range : gridTexts.filterNot(periodIn(condition, column) ? gridTexts.filterQuoted(range) : range));
        return { short: text, full: text };
    }
    if (!("text" in condition || "texts" in condition)) return { short: filterOpLabel(op), full: filterOpLabel(op) };
    const say = (list: string) => withEmpty(`${filterOpLabel(op)} ${list}`);
    const quoted = ("texts" in condition ? condition.texts : [condition.text]).map((text) => gridTexts.filterQuoted(text));
    return { short: say(shortList(quoted)), full: say(quoted.join(", ")) };
}

function periodIn(condition: RangeCondition, column: ConditionColumn): FilterPeriod | undefined {
    return "period" in condition && condition.period ? periodOf(condition.period, column) : undefined;
}

/** "Last month", "100 – 250", "from 2026-03-05". A day looks as it does in the field where it was entered. */
function rangeText(condition: RangeCondition, column: ConditionColumn): string {
    const { from, to } = condition;
    const period = periodIn(condition, column);
    if (period) return period.label;
    const say = (end: string | number) => (typeof end === "number" ? String(end) : formatDate(end));
    if (from === null) return gridTexts.filterTo(say(to!));
    if (to === null) return gridTexts.filterFrom(say(from));
    return from === to ? say(from) : say(from) + RANGE_SIGN + say(to);
}

/** The name of a value, also of one that a page has given without a name. */
export function optionText(option: DisplayOption, displayFormat?: DisplayFormat): string {
    // Written anew, because a filter from the storage has the text of another language or time zone.
    const label = option.value instanceof Date ? formatDisplayValue(option.value, displayFormat) : option.label;
    return (label ?? valueLabel(option.value, displayFormat)) || gridTexts.emptyValue;
}

function shortList(labels: readonly string[]): string {
    const [first = "", ...others] = labels;
    let text = first.length > MAX_LENGTH ? `${first.slice(0, MAX_LENGTH - 1)}…` : first;
    let shown = 1;
    for (const label of others) {
        if (text.length + label.length + 2 > MAX_LENGTH) break;
        text += `, ${label}`;
        shown++;
    }
    return shown < labels.length ? `${text} +${labels.length - shown}` : text;
}

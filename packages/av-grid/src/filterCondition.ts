/**
 * The value of the built-in filter: a condition such as `{ op: "contains", text: "desk" }`. Reading one from what a page
 * wrote, testing rows with it, and its text in the filter bar. Everything after `readCondition` knows only the full form.
 */
import { columnDisplayValue, formatDisplayValue, valueLabel, valueTest } from "./cellValue.js";
import { describe, fail } from "./errors.js";
import { FILTER_OPS, filterOpLabel, inputOf, isFilterOp, isNegative } from "./filterOps.js";
import { isValuelessOption, optionFilterValues, optionValue, searchWords } from "./gridUtils.js";
import { gridTexts } from "./texts.js";
import type { Column, DisplayFormat, DisplayOption, Filter, FilterCondition } from "./types.js";

// Reading

/**
 * The full form of a condition, or `undefined` when nothing would be filtered: no value, no text. Short forms are a list,
 * `["open"]`, for `in`, and a text for `contains`. `where` names the value in the message when it is wrong.
 */
export function readCondition(value: unknown, where: string, displayFormat?: DisplayFormat): FilterCondition | undefined {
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
    const op = given.op ?? "contains"; // { text } alone was always allowed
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
    const condition = readCondition(value, "value", filter.displayFormat);
    return condition && conditionTest(condition, column, key);
}

export function isBuiltInType(type: string): boolean {
    return type === "options" || type === "text";
}

function conditionTest<R>(condition: FilterCondition, column: Column<R> | undefined, key: string): (row: R) => boolean {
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

// Its text in the filter bar

/** Characters of the values in a tag. What doesn't fit is in the tooltip. */
const MAX_LENGTH = 32;

/** `short` is for a tag: "Open, Waiting +2". `full` has all values. */
export function conditionText(condition: FilterCondition, displayFormat?: DisplayFormat): { short: string; full: string } {
    const { op } = condition;
    if ("values" in condition) {
        const say = (values: string) => (op === "in" ? values : gridTexts.filterNot(values));
        const labels = condition.values.map((option) => optionText(option, displayFormat));
        return { short: say(shortList(labels)), full: say(labels.join(", ")) };
    }
    if (!("text" in condition || "texts" in condition)) return { short: filterOpLabel(op), full: filterOpLabel(op) };
    const say = (list: string) => {
        const text = `${filterOpLabel(op)} ${list}`;
        if (condition.empty === undefined) return text;
        return condition.empty ? gridTexts.filterOrEmpty(text) : gridTexts.filterNotEmpty(text);
    };
    const quoted = ("texts" in condition ? condition.texts : [condition.text]).map((text) => `"${text}"`);
    return { short: say(shortList(quoted)), full: say(quoted.join(", ")) };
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

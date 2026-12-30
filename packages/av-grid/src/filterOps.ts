import { gridTexts } from "./texts.js";
import type { Column, FilterOp } from "./types.js";

/** What the user enters for a condition. */
export type FilterInput = "values" | "text" | "texts" | "range" | "nothing";

interface FilterOpInfo {
    input: FilterInput;
    /** It says what a row must not have, so a row without a value passes too. */
    isNegative?: boolean;
}

/** All conditions of the built-in filter. Their order is that of the menu, and a line stands where the group changes. */
const OPS: Record<FilterOp, FilterOpInfo> = {
    in: { input: "values" },
    notIn: { input: "values", isNegative: true },
    contains: { input: "text" },
    notContains: { input: "text", isNegative: true },
    containsAny: { input: "texts" },
    notContainsAny: { input: "texts", isNegative: true },
    startsWith: { input: "text" },
    equals: { input: "text" },
    range: { input: "range" },
    notRange: { input: "range", isNegative: true },
    blank: { input: "nothing" },
    notBlank: { input: "nothing" },
};

export const FILTER_OPS = Object.keys(OPS) as readonly FilterOp[];

/** What the cells of a column are, for its filter. */
export type FilterKind = "text" | "number" | "date" | "boolean";

/** The conditions for each kind, in the order of the menu. */
const OF_KIND: Record<FilterKind, readonly FilterOp[]> = {
    text: FILTER_OPS.filter((op) => OPS[op].input !== "range"),
    number: ["in", "notIn", "range", "notRange", "blank", "notBlank"],
    date: ["range", "notRange", "in", "notIn", "blank", "notBlank"],
    boolean: ["in", "blank", "notBlank"],
};

export function isFilterOp(op: unknown): op is FilterOp {
    return typeof op === "string" && Object.hasOwn(OPS, op);
}

export const inputOf = (op: FilterOp): FilterInput => OPS[op].input;

export const isNegative = (op: FilterOp): boolean => OPS[op].isNegative ?? false;

/** "is any of", as the popover shows it. */
export const filterOpLabel = (op: FilterOp): string => gridTexts.filterOps[op];

/** Whether the menu has a line above `op`. */
export function startsGroup(op: FilterOp, previous: FilterOp | undefined): boolean {
    const groupOf = (one: FilterOp) => (inputOf(one) === "texts" ? "text" : inputOf(one));
    return previous !== undefined && groupOf(op) !== groupOf(previous);
}

/** What the column says, and without that what its cells look like. */
export function filterKindOf(column: Column<any> | undefined): FilterKind {
    const { filterType, dataType, displayFormat } = column ?? {};
    if (filterType === "text" || filterType === "number" || filterType === "date") return filterType as FilterKind;
    if (dataType === "boolean" || dataType === "number") return dataType;
    return displayFormat === "date" || displayFormat === "dateTime" ? "date" : "text";
}

/** The conditions that a column offers. */
export function opsOf(column: Column<any> | undefined): readonly FilterOp[] {
    return column?.filterOps ?? OF_KIND[filterKindOf(column)];
}

/** What a filter opens with, when nothing is set. */
export function defaultOpOf(column: Column<any> | undefined): FilterOp {
    if (column?.filterOps) return column.filterOps[0]!;
    switch (filterTypeOf(column)) {
        case "text":
            return "contains";
        case "number":
        case "date":
            return "range";
        default:
            return "in";
    }
}

/** The `filterType` that the column has, or gets by itself. */
export function filterTypeOf(column: Column<any> | undefined): string {
    return column?.filterType ?? (filterKindOf(column) === "date" ? "date" : "options");
}

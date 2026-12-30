import { gridTexts } from "./texts.js";
import type { Column, FilterOp } from "./types.js";

/** What the user enters for a condition. */
export type FilterInput = "values" | "text" | "texts" | "nothing";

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
    blank: { input: "nothing" },
    notBlank: { input: "nothing" },
};

export const FILTER_OPS = Object.keys(OPS) as readonly FilterOp[];

const LISTED: readonly FilterOp[] = ["in", "notIn", "blank", "notBlank"];
const YES_NO: readonly FilterOp[] = ["in", "blank", "notBlank"];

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

/** The conditions that a column offers. */
export function opsOf(column: Column<any> | undefined): readonly FilterOp[] {
    if (column?.filterOps) return column.filterOps;
    if (column?.filterType === "text") return FILTER_OPS;
    if (column?.dataType === "boolean") return YES_NO;
    const { dataType, displayFormat } = column ?? {};
    return dataType === "number" || displayFormat === "date" || displayFormat === "dateTime" ? LISTED : FILTER_OPS;
}

/** What a filter opens with, when nothing is set. */
export function defaultOpOf(column: Column<any> | undefined): FilterOp {
    return column?.filterOps?.[0] ?? (column?.filterType === "text" ? "contains" : "in");
}

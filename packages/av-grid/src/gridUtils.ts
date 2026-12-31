/**
 * The search words, and the small questions asked about columns, sorts and the options of a filter. What a single value
 * reads as, sorts as and equals is in `cellValue.ts`, and which rows pass in `filterRows.ts`.
 */

import { recordsToCsv } from "./core/csv.js";
import { columnDisplayValue } from "./cellValue.js";
import type {
    Column,
    SortColumn,
} from "./types.js";

/** The option values and row matching share this projection for multi-valued columns. */
export function optionFilterValues<R>(row: R, column: Column<R> | undefined, key: string): readonly unknown[] {
    if (column?.filterValues) {
        const values = column.filterValues(row);
        return Array.isArray(values) ? values : [];
    }
    return [column?.formatValue ? column.formatValue(column, row) : (row as any)?.[key]];
}

/**
 * The value one entry of an options filter selects.
 *
 * An entry is normally a `DisplayOption`, but `filterRows` and `setFilters` are public and a
 * hand-written call may pass bare values. An option that says what it is called and has no `value`
 * is the option `(undefined)` after a trip through JSON, which drops such a property.
 */
export function optionValue(option: any): unknown {
    if (option === null || typeof option !== "object" || option instanceof Date) return option;
    if ("value" in option) return option.value;
    return isValuelessOption(option) ? undefined : option;
}

const OPTION_FIELDS = new Set(["label", "italic", "count"]);

export function isValuelessOption(option: any): boolean {
    return (
        option !== null &&
        typeof option === "object" &&
        typeof option.label === "string" &&
        Object.keys(option).every((field) => OPTION_FIELDS.has(field))
    );
}

const NO_WORDS: string[] = [];

/**
 * The words of a search string, lowercased — the one definition of what a word is.
 *
 * Both halves of the search read this: `filterRows` decides which rows survive, and
 * `highlightMarkup` decides what is painted in the accent colour inside them. They have to
 * agree, or a row is kept for a word the cell then does not mark.
 *
 * Split on any whitespace rather than on `" "` alone — a search pasted from elsewhere can
 * carry a tab or a newline, and splitting on the space only would have made the whole thing
 * one word that matches nothing.
 *
 * Returns the *same empty array* for every empty search, so the common case — no search —
 * allocates nothing however often it is asked.
 */
export function searchWords(searchString: string | undefined): string[] {
    if (!searchString) return NO_WORDS;
    const words = searchString.toLowerCase().split(/\s+/).filter(Boolean);
    return words.length ? words : NO_WORDS;
}

/**
 * What a column is called where its place in the grid doesn't say which one it is, such as in the list of columns or in a filter: its name, or, when
 * that is empty, its key in brackets.
 */
export function shownName(name: string | undefined, key: PropertyKey): string {
    const text = name ?? String(key);
    return text.trim() === "" ? `(${String(key)})` : text;
}

/**
 * Gather same-`group` columns together, stably: each group stays anchored where it first
 * appears, ungrouped columns keep their positions relative to the groups around them. Returns
 * the **same array** when nothing moves, so change detection by identity keeps working.
 *
 * This is normalization, not validation — an interleaved group order is the author's model of
 * "the order was prepared as a view, fix the accidents", so mixing is repaired rather than
 * raised on.
 */
export function gatherByGroup<T extends { group?: string }>(columns: T[]): T[] {
    const buckets: T[][] = [];
    const byGroup = new Map<string, T[]>();

    for (const col of columns) {
        const group = col.group;
        if (group === undefined) {
            buckets.push([col]);
        } else {
            const existing = byGroup.get(group);
            if (existing) existing.push(col);
            else {
                const bucket = [col];
                byGroup.set(group, bucket);
                buckets.push(bucket);
            }
        }
    }

    const out = buckets.flat();
    const moved = out.some((col, i) => col !== columns[i]);
    return moved ? out : columns;
}

/**
 * The sort as a list, whichever arity the state holds. `[]` for unsorted. The one place the
 * `SortColumn | readonly SortColumn[]` union is unpacked — every internal reader goes through
 * this instead of branching on `Array.isArray` itself.
 */
export function sortAsList(
    sort: SortColumn | readonly SortColumn[] | undefined,
): readonly SortColumn[] {
    if (sort === undefined) return EMPTY_SORT;
    return Array.isArray(sort) ? sort : [sort as SortColumn];
}

const EMPTY_SORT: readonly SortColumn[] = [];

/**
 * Element-by-element equality of two sort states. This guard is what makes `sort={sort}`
 * through the React wrapper terminate — the echoed value compares equal and the setter
 * returns early. Compare *values*, never identities: the host's array is rebuilt every render.
 */
export function sortEquals(
    a: SortColumn | readonly SortColumn[] | undefined,
    b: SortColumn | readonly SortColumn[] | undefined,
): boolean {
    const left = sortAsList(a);
    const right = sortAsList(b);
    return (
        left.length === right.length &&
        left.every(
            (s, i) => s.key === right[i].key && s.direction === right[i].direction,
        )
    );
}

/**
 * The same columns, in the same order? Each pair is compared property by property and not deeper:
 * `render` and the other hooks are functions, so their identity is all there is to compare.
 *
 * `ColumnsModel.setColumns` reports a change by this. It is to `onColumnsChange` what `sortEquals`
 * is to `onSortChange`: without it, a host that sends the reported columns back never stops.
 */
export function columnsEqual<R>(
    a: readonly Column<R>[],
    b: readonly Column<R>[],
): boolean {
    return a.length === b.length && a.every((column, i) => sameColumn(column, b[i]));
}

function sameColumn(a: Record<string, any>, b: Record<string, any>): boolean {
    if (a === b) return true;
    return (
        Object.keys(a).every((key) => Object.is(a[key], b[key])) &&
        Object.keys(b).every((key) => key in a || b[key] === undefined)
    );
}

/**
 * Left pinning is one question split in two — this one is **geometry**: is the column in the
 * left sticky band? Both spellings put it there. Everything positional asks this: the engine's
 * `stickyLeft` count, the `data-pinned` attribute, `draggable` (a sticky column cannot be
 * dragged out of the band, nor another dragged in), the reorder band hit-test.
 *
 * Whether the column is *data* is the other question — `isChromeColumn` below. Until task 53
 * the two were deliberately fused ("`pinned: "left"` is exactly `isStatusColumn`"); a consumer's
 * identity column — sticky, first, but resizable, focusable, copied — is what split them.
 */
export function isPinnedLeft(column: {
    isStatusColumn?: boolean;
    pinned?: "left" | "right";
}): boolean {
    return column.isStatusColumn === true || column.pinned === "left";
}

/**
 * The **behavior** half of left pinning: is this column chrome — the selection checkbox, a row
 * number — rather than data? Chrome is not focusable, not editable, not copied, has no filter
 * funnel and no resize grip. Only `isStatusColumn: true` means chrome; a column that is merely
 * `pinned: "left"` is a data column that happens to be sticky, like `pinned: "right"` always was.
 */
export function isChromeColumn(column: { isStatusColumn?: boolean }): boolean {
    return column.isStatusColumn === true;
}

/** Can a value be entered into this column, in a grid that is editable? Not into chrome. */
export function isEditableColumn(column: {
    readonly?: boolean;
    isStatusColumn?: boolean;
}): boolean {
    return !column.readonly && !isChromeColumn(column);
}

/** Length of the trailing `pinned: "right"` run — the engine's `stickyRight` count. */
export function trailingPinnedRight(
    columns: readonly { pinned?: "left" | "right" }[],
): number {
    let count = 0;
    for (let i = columns.length - 1; i >= 0 && columns[i].pinned === "right"; i--) {
        count++;
    }
    return count;
}

export function rowsToCsvText<R>(
    rows?: readonly R[],
    columns?: Column<R>[],
    withHeaders?: boolean,
    tabDelimiter?: boolean | string,
): string | undefined {
    if (!rows?.length || !columns?.length) return undefined;

    const names = columns.map((c) => c.name ?? String(c.key));
    // Keyed by index, not by name: two columns may share a name — and a computed column has no
    // row property at all — so the name is not a usable identity. The labels go to `headerNames`.
    const keys = columns.map((_, i) => String(i));

    const records = rows.map((row) =>
        columns.reduce<{ [key: string]: any }>((acc, c, i) => {
            acc[keys[i]] = columnDisplayValue(c, row);
            return acc;
        }, {}),
    );

    return recordsToCsv(records, keys, {
        header: withHeaders,
        headerNames: names,
        delimiter: tabDelimiter === true ? "\t" : (tabDelimiter as string),
    });
}

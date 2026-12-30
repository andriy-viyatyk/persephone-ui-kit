/** Which rows the search and the filters leave. */
import { columnDisplayValue, formatDisplayValue } from "./cellValue.js";
import { rowTest } from "./filterCondition.js";
import { searchWords } from "./gridUtils.js";
import type { Column, Filter } from "./types.js";

function searchStringMatch<R>(
    row: R,
    columns: Column<R>[],
    searchLower?: string,
): boolean {
    if (searchLower) {
        return columns.some((c) => {
            // The text on screen, not the raw property: a computed column — one with a
            // `formatValue` and no row property behind it — is on screen, so a search that
            // could not match it was a search the user could see failing. Deferred from task
            // 13 to here because it puts a host callback inside the row loop; measured on the
            // board rather than assumed, and it only runs while a search is active.
            const value = formatDisplayValue(columnDisplayValue(c, row));

            return value !== "" && value.toLowerCase().includes(searchLower);
        });
    }
    return true;
}

/**
 * Narrow `rows` to those matching every word of `searchString` and every applied `filter`.
 *
 * Returns the *same array* when there is nothing to apply, which is what lets `setRows()` on
 * an unfiltered 100k-row grid avoid copying anything.
 *
 * `columns` is what the search runs over; `filterColumns`, when given, is what each filter's
 * column is looked up in, and defaults to `columns`. The grid passes its visible columns as the
 * first and its full column set as the second, so a filter on a `hidden` column still resolves
 * to its column — and matches by that column's `formatValue` or `filter` definition — while the
 * search stays over what is on screen.
 */
export function filterRows<R>(
    rows: readonly R[],
    columns: Column<R>[],
    searchString?: string,
    filters?: Filter[],
    filterColumns: readonly Column<R>[] = columns,
): readonly R[] {
    if (!searchString?.length && !filters?.length) {
        return rows;
    }
    const words = searchWords(searchString);
    // Each filter with its column, prepared once and not for each row.
    const tests = (filters ?? [])
        .map((filter) => rowTest<R>(filter, filterColumns.find((c) => String(c.key) === filter.columnKey)))
        .filter((test) => test !== undefined);

    return rows.filter(
        (row) =>
            row &&
            words.every((word) => searchStringMatch(row, columns, word)) &&
            tests.every((test) => test(row)),
    );
}

/** Where a column stands and how wide it is. No search and no filter depends on it. */
const LAYOUT_FIELDS: ReadonlySet<string> = new Set<keyof Column>(["width", "hidden"]);

/**
 * Everything the columns say to a `filterRows` with these arguments, written out flat: while it is
 * the same, item by item, the same rows pass. With neither a search nor a filter it always is.
 *
 * All that a column says and not a list of fields, because `formatValue` and a filter's `match` are
 * handed the whole column. Written out, because a host may change a column object in place.
 */
export function filterInputs<R>(
    columns: readonly Column<R>[],
    searchString?: string,
    filters?: readonly Filter[],
    filterColumns: readonly Column<R>[] = columns,
): unknown[] {
    // By key, because a row passes or not whichever column is searched first.
    const searched = searchWords(searchString).length
        ? [...columns].sort((a, b) => (String(a.key) < String(b.key) ? -1 : 1))
        : [];
    const filtered = (filters ?? []).map(({ columnKey }) =>
        filterColumns.find((c) => String(c.key) === columnKey),
    );
    // Two lists: hiding a filtered column takes it out of the search and not out of the filter.
    return [searched.length, ...[...searched, ...filtered].flatMap(columnFacts)];
}

function columnFacts<R>(column: Column<R> | undefined): unknown[] {
    const facts = Object.entries(column ?? {}).filter(([name]) => !LAYOUT_FIELDS.has(name));
    return [facts.length, ...facts.flat()];
}

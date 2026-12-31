/**
 * Records as delimited text and back, on top of `toCsv` and `parseCsv` of `core`, which know the
 * quoting. Here is what the grid adds: columns by name, a header, and how it reads the clipboard.
 */

import { parseCsv, toCsv } from "@persephone-ui/core";

export interface CsvStringifyOptions {
    /** Emit a header row of the column names. Default `true`. */
    header?: boolean;
    /**
     * Header labels, when they are not the property names.
     *
     * Without this, the property read off each record and the label written above it are the
     * same string — which breaks as soon as two columns share a name, because the second one
     * reads the first one's property. The grid's copy path therefore keys its records by
     * column *index* and passes the labels here.
     */
    headerNames?: Array<string | undefined>;
    /** Field separator. Default `","`; the grid's clipboard path passes `"\t"`. */
    delimiter?: string;
    /** Line separator. Default `"\n"`. */
    rowDelimiter?: string;
}

/**
 * Serialize records to delimited text, taking one field per entry in `columns`.
 *
 * `columns` are property names read off each record; an `undefined` entry becomes the
 * literal column name `"undefined"`, which is what the reference did and what a few callers
 * rely on for unnamed columns.
 */
export function recordsToCsv(
    records: readonly unknown[],
    columns: Array<string | undefined>,
    options: CsvStringifyOptions = {},
): string {
    const {
        header = true,
        headerNames,
        delimiter = ",",
        rowDelimiter = "\n",
    } = options;
    const names = columns.map(String);
    const rows = records.map((record) => {
        const source = (record ?? {}) as Record<string, unknown>;
        return names.map((name) => source[name]);
    });
    if (header) rows.unshift((headerNames ?? names).map(String));
    return toCsv(rows, { delimiter, lineBreak: rowDelimiter });
}

/**
 * The cells of a tab-separated clipboard text, one array per line.
 *
 * A blank line is a row here: it is how a copied column writes its blank cell, and dropping it
 * would move every value below it up. `csvToRecords` keeps the lenient reading for its callers.
 */
export function clipboardToRecords(text: string): string[][] {
    return parseCsv(text, { delimiter: "\t", keepEmptyLines: true });
}

export function csvToRecords(
    csv: string,
    withColumns: true,
    delimiter?: string,
    onError?: (err: unknown) => void,
): Record<string, string>[];
export function csvToRecords(
    csv: string,
    withColumns?: false,
    delimiter?: string,
    onError?: (err: unknown) => void,
): string[][];
export function csvToRecords(
    csv: string,
    withColumns?: boolean,
    delimiter?: string,
    onError?: (err: unknown) => void,
): string[][] | Record<string, string>[];
export function csvToRecords(
    csv: string,
    withColumns = false,
    delimiter = "\t",
    onError?: (err: unknown) => void,
): string[][] | Record<string, string>[] {
    try {
        if (!csv?.trim()) {
            return [];
        }

        const rows = parseCsv(csv, { delimiter });
        if (!withColumns) {
            return rows;
        }

        const [header, ...body] = rows;
        if (!header) return [];

        return body.map((cells) => {
            const record: Record<string, string> = {};
            header.forEach((name, i) => {
                record[name] = cells[i] ?? "";
            });
            return record;
        });
    } catch (e) {
        console.error(e);
        onError?.(e);
        return [];
    }
}

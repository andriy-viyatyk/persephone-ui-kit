export interface CsvFormat {
    /** Between the cells: `","` by default, `"\t"` for the clipboard. */
    delimiter?: string;
    /** Behind each line, also the last one. `"\n"` by default. */
    lineBreak?: string;
}

/**
 * Rows of cells as CSV. With `delimiter: "\t"` the text can be pasted into Excel and the grid: they divide a pasted text at
 * tabs, not at commas. A cell without a value is empty, and so is an invalid number or date. A `Date` is written as ISO, an object as JSON.
 */
export function toCsv(rows: readonly (readonly unknown[])[], { delimiter = ",", lineBreak = "\n" }: CsvFormat = {}): string {
    // Quotes only where they are needed: most texts are read by people too.
    const isSpecial = (text: string) => ['"', delimiter, "\r", "\n", lineBreak].some((sign) => sign && text.includes(sign));
    const write = (cell: unknown) => {
        const text = textOf(cell);
        return isSpecial(text) ? `"${text.replaceAll('"', '""')}"` : text;
    };
    return rows.map((row) => row.map(write).join(delimiter) + lineBreak).join("");
}

function textOf(value: unknown): string {
    if (value === null || value === undefined) return "";
    if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString();
    if (typeof value !== "object") return String(value);
    try {
        return JSON.stringify(value);
    } catch {
        return String(value);
    }
}

export interface CsvReading {
    /** `","` by default, `"\t"` for the clipboard. */
    delimiter?: string;
    /** An empty line is a row with one empty cell, as in a copied column. Otherwise it is left out. */
    keepEmptyLines?: boolean;
}

/**
 * The cells of a CSV text, row by row. It reads what it can: rows may have different lengths, and a quote in the middle of
 * a cell is a quote.
 */
export function parseCsv(text: string, { delimiter = ",", keepEmptyLines = false }: CsvReading = {}): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = "";
    let isInQuotes = false;
    /** A quote opens a cell only at its beginning. */
    let isStarted = false;

    const endCell = () => {
        row.push(cell);
        cell = "";
        isStarted = false;
    };
    const endRow = () => {
        endCell();
        if (keepEmptyLines || row.length > 1 || row[0] !== "") rows.push(row);
        row = [];
    };

    // A file may begin with a byte order mark, which isn't a part of the first cell.
    for (let at = text.startsWith("\uFEFF") ? 1 : 0; at < text.length; at++) {
        const sign = text[at]!;
        if (isInQuotes) {
            if (sign !== '"') cell += sign;
            else if (text[at + 1] === '"') cell += text[++at];
            else isInQuotes = false;
        } else if (sign === '"' && !isStarted) {
            isInQuotes = true;
            isStarted = true;
        } else if (delimiter && text.startsWith(delimiter, at)) {
            endCell();
            at += delimiter.length - 1;
        } else if (sign === "\r" || sign === "\n") {
            endRow();
            if (sign === "\r" && text[at + 1] === "\n") at++;
        } else {
            cell += sign;
            isStarted = true;
        }
    }
    // A line break at the end closes the last row; no other one follows it.
    const isClosed = rows.length > 0 && row.length === 0 && !isStarted;
    if (!keepEmptyLines || !isClosed) endRow();
    return rows;
}

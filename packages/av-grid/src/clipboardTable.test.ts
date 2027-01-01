import { toCsv } from "@persephone-ui/core";
import { describe, expect, it } from "vitest";
import { clipboardToRecords } from "./clipboardTable.js";

describe("clipboardToRecords", () => {
    it("keeps a blank line as a row, and drops only the line ending that closes the text", () => {
        expect(clipboardToRecords("a1\r\n\r\na3\r\n")).toEqual([["a1"], [""], ["a3"]]);
        expect(clipboardToRecords("a1\n\n")).toEqual([["a1"], [""]]);
        expect(clipboardToRecords("\na2")).toEqual([[""], ["a2"]]);
        expect(clipboardToRecords("a1")).toEqual([["a1"]]);
    });

    it("reads blank text as blank cells", () => {
        expect(clipboardToRecords("\n")).toEqual([[""]]);
        expect(clipboardToRecords("\t\n\t\n")).toEqual([
            ["", ""],
            ["", ""],
        ]);
    });

    it("counts a quoted empty cell at the very end", () => {
        expect(clipboardToRecords('a1\n""')).toEqual([["a1"], [""]]);
    });

    it("reads what a copy writes, with Excel's awkward cases", () => {
        const rows = [
            ["plain", 'has "quotes"'],
            ["has\ttab", "has\nnewline"],
            ["", "trailing space "],
        ];
        expect(clipboardToRecords(toCsv(rows, { delimiter: "\t" }))).toEqual(rows);
    });
});

import { describe, expect, test } from "vitest";
import { parseCsv, toCsv } from "./csv.js";

// Records, the header and the clipboard are tested with the grid: packages/av-grid/src/core/csv.test.ts
describe("toCsv", () => {
    test("quotes only where they are needed", () => {
        expect(toCsv([["a b", "a,b", 'say "hi"', "one\ntwo", "a\tb"]])).toBe('a b,"a,b","say ""hi""","one\ntwo",a\tb\n');
        expect(toCsv([["a,b", "a\tb"]], { delimiter: "\t", lineBreak: "\r\n" })).toBe('a,b\t"a\tb"\r\n');
    });
    test("values that aren't texts", () => {
        const date = new Date("2026-08-08T12:00:00.000Z");
        expect(toCsv([[1.5, true, null, undefined, NaN, date, [1, "a"]]])).toBe('1.5,true,,,,2026-08-08T12:00:00.000Z,"[1,""a""]"\n');
    });
    test("an invalid date is an empty cell, as an invalid number is", () => expect(toCsv([[new Date("never"), 1]])).toBe(",1\n"));
    test("nothing", () => expect(toCsv([])).toBe(""));
});

describe("parseCsv", () => {
    test("reads what toCsv writes", () => {
        const rows = [["", 'a "b" c', "x,y"], ['"', "\r\n", " "], ["одне", "\t", ""]];
        for (const delimiter of [",", "\t", ";", "||"]) expect(parseCsv(toCsv(rows, { delimiter }), { delimiter })).toEqual(rows);
    });
    test("empty lines", () => {
        expect(parseCsv("a\n\nb\r\n")).toEqual([["a"], ["b"]]);
        expect(parseCsv("a\n\nb\r\n", { keepEmptyLines: true })).toEqual([["a"], [""], ["b"]]);
        expect(parseCsv("")).toEqual([]);
    });
    test("a byte order mark isn't a part of the first cell", () => {
        expect(parseCsv('\uFEFF"a,b",c\n\uFEFFd')).toEqual([["a,b", "c"], ["\uFEFFd"]]);
        expect(parseCsv("\uFEFF")).toEqual([]);
    });
    test("broken quotes", () => {
        expect(parseCsv('5" pipe,"a" b,"open')).toEqual([['5" pipe', "a b", "open"]]);
    });
});

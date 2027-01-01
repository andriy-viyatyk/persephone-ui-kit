import { dateDefaults } from "@persephone-ui/dates";
import { afterEach, describe, expect, it } from "vitest";
import { conditionText, readCondition } from "./filterCondition.js";
import { FILTER_OPS, inputOf, isNegative } from "./filterOps.js";
import { filterRows } from "./filterRows.js";
import { gridTexts } from "./texts.js";
import type { Column, FilterCondition } from "./types.js";

afterEach(() => (dateDefaults.today = undefined));

const read = (value: unknown) => readCondition(value, "value");

describe("readCondition", () => {
    it.each<[string, unknown, FilterCondition | undefined]>([
        ["a list", ["open", null], { op: "in", values: [{ value: "open", label: "open" }, { value: null, label: "(null)" }] }],
        ["options", [{ value: 1, label: "One" }], { op: "in", values: [{ value: 1, label: "One" }] }],
        ["bare values", { op: "notIn", values: ["open"] }, { op: "notIn", values: [{ value: "open", label: "open" }] }],
        ["a text", " desk ", { op: "contains", text: "desk" }],
        ["a text without op", { text: "desk" }, { op: "contains", text: "desk" }],
        ["the default of empty", { op: "contains", text: "a", empty: false }, { op: "contains", text: "a" }],
        ["the default of empty, with not", { op: "notContains", text: "a", empty: true }, { op: "notContains", text: "a" }],
        ["another empty", { op: "notContains", text: "a", empty: false }, { op: "notContains", text: "a", empty: false }],
        ["texts", { op: "containsAny", texts: ["a ", "", "b"] }, { op: "containsAny", texts: ["a", "b"] }],
        ["a range", { from: 5, to: 9, op: "range" }, { op: "range", from: 5, to: 9 }],
        ["a range without op", { from: 5 }, { op: "range", from: 5, to: null }],
        ["a range of days", { op: "notRange", to: "2026-03-11", empty: false }, { op: "notRange", from: null, to: "2026-03-11", empty: false }],
        ["days as Date", { from: new Date(2026, 2, 1), to: new Date(2026, 2, 2, 23) }, { op: "range", from: "2026-03-01", to: "2026-03-02" }],
        ["a range without ends", { op: "range", from: null, to: null }, undefined],
        ["a period of nobody, with its days", { op: "range", from: "2026-03-01", to: null, period: "mine" }, { op: "range", from: "2026-03-01", to: null, period: "mine" }],
        ["blank with more", { op: "blank", text: "x", empty: true }, { op: "blank" }],
        ["nothing", undefined, undefined],
        ["an empty list", [], undefined],
        ["no values", { op: "notIn", values: [] }, undefined],
        ["an empty text", "  ", undefined],
        ["empty texts", { op: "containsAny", texts: [" "] }, undefined],
    ])("%s", (_what, value, full) => {
        expect(read(value)).toEqual(full);
        expect(read(full)).toEqual(full);
    });

    it.each<[unknown, RegExp]>([
        [5, /`value` must be a condition .* but was a number/],
        [new Date(0), /must be a condition/],
        [{ op: "like", text: "x" }, /`value\.op` must be one of "in", .*"notBlank", but was "like"/],
        [{ op: "in", text: "x" }, /`value\.values` must be an array/],
        [{ op: "contains", text: 5 }, /`value\.text` must be a string/],
        [{ op: "containsAny", texts: "x" }, /`value\.texts` must be an array of strings/],
        [{ op: "range", from: 9, to: 5 }, /from 9 is after to 5/],
        [{ op: "range", from: 9, to: "2026-03-11" }, /`value` must have two numbers.*had from 9 and to "2026-03-11"/],
        [{ op: "range", from: "2026-02-30", to: null }, /two days/],
        [{ op: "range", from: NaN, to: 3 }, /had from NaN/],
        [{ op: "range", period: "last-week" }, /"last-week", which is none of the periods/],
        [{ op: "contains", text: "x", empty: 1 }, /`value\.empty` must be true or false/],
    ])("%j is refused, with what to write", (value, message) => {
        expect(() => read(value)).toThrow(message);
    });
});

describe("the rows that a condition leaves", () => {
    const names = ["North desk", "Desk of the north", "Office", "Officer", "", "  ", null, undefined];
    const rows = names.map((name, id) => ({ id, name }));
    const found = (value: unknown, column?: Partial<Column<any>>) =>
        filterRows(rows, [{ key: "name", ...column } as Column<any>], undefined, [{ columnKey: "name", value }]).map((row) => row.id);
    const all = rows.map((row) => row.id);
    const empty = [4, 5, 6, 7];

    it.each<[FilterCondition, number[]]>([
        [{ op: "contains", text: "desk NORTH" }, [0, 1]],
        [{ op: "contains", text: "off" }, [2, 3]],
        [{ op: "startsWith", text: "north d" }, [0]],
        [{ op: "equals", text: "office" }, [2]],
        [{ op: "containsAny", texts: ["north the", "officer"] }, [1, 3]],
    ])("%j", (condition, ids) => {
        expect(found(condition)).toEqual(ids);
        expect(found({ ...condition, empty: true })).toEqual([...ids, ...empty]);
    });

    it.each<["notContains" | "notContainsAny", object, number[]]>([
        ["notContains", { text: "north" }, [2, 3]],
        ["notContainsAny", { texts: ["north the", "officer"] }, [0, 2]],
    ])("%s keeps rows without a value, unless it is told not to", (op, entered, ids) => {
        expect(found({ op, ...entered })).toEqual([...ids, ...empty]);
        expect(found({ op, ...entered, empty: false })).toEqual(ids);
    });

    it("blank and notBlank share all rows", () => {
        expect(found({ op: "blank" })).toEqual(empty);
        expect(found({ op: "notBlank" })).toEqual([0, 1, 2, 3]);
    });

    it("the list keeps the kinds of empty apart", () => {
        expect(found([""])).toEqual([4]);
        expect(found([null])).toEqual([6]);
        expect(found({ op: "notIn", values: ["Office", undefined] })).toEqual([0, 1, 3, 4, 5, 6]);
    });

    it("a text is looked for in what the cell shows, a value in a computed column too", () => {
        const column = { formatValue: (_: unknown, row: any) => `#${row.id}` };
        expect(found("#3", column)).toEqual([3]);
        expect(found(["#3"], column)).toEqual([3]);
        expect(found({ op: "blank" }, column)).toEqual([]);
        expect(found({ op: "equals", text: new Date(2026, 0, 2).toLocaleDateString() }, { formatValue: undefined })).toEqual([]);
    });

    it("no condition leaves all", () => {
        for (const value of [undefined, [], "", { op: "notIn", values: [] }]) expect(found(value)).toEqual(all);
    });

    it("a cell with several values has one of them, or none", () => {
        const tagged = [["a", "b"], ["b"], [], ["c"]].map((tags, id) => ({ id, tags }));
        const column = { key: "tags", filterValues: (row: any) => row.tags, formatValue: (_: unknown, row: any) => row.tags.join(", ") };
        const ids = (value: unknown) => filterRows(tagged, [column], undefined, [{ columnKey: "tags", value }]).map((row) => row.id);
        expect(ids(["a", "c"])).toEqual([0, 3]);
        expect(ids({ op: "notIn", values: ["a", "c"] })).toEqual([1, 2]);
        expect(ids({ op: "blank" })).toEqual([2]);
    });

    describe("a range", () => {
        const ids = (values: unknown[], value: unknown, column?: Partial<Column<any>>) =>
            filterRows(values.map((v, id) => ({ id, v })), [{ key: "v", ...column } as Column<any>], undefined, [{ columnKey: String(column?.key ?? "v"), value }]).map((row) => row.id);

        it("of numbers has both ends, reads texts, and doesn't take what is no number", () => {
            const values = [5, "7", 9.5, 10, 0, "n/a", "", null, undefined, NaN, 8n];
            expect(ids(values, { from: 5, to: 9.5 })).toEqual([0, 1, 2, 10]);
            expect(ids(values, { from: null, to: 5 })).toEqual([0, 4]);
            expect(ids(values, { op: "range", from: 8, to: null, empty: true })).toEqual([2, 3, 6, 7, 8, 10]);
            expect(ids(values, { op: "notRange", from: 5, to: 9.5 })).toEqual([3, 4, 5, 6, 7, 8, 9]);
            expect(ids(values, { op: "notRange", from: 5, to: 9.5, empty: false })).toEqual([3, 4, 5, 9]);
        });

        it("of days has all of the last day, whatever the cells hold", () => {
            const values = ["2026-03-10", "2026-03-11", new Date(2026, 2, 11, 23, 59), new Date(2026, 2, 12), "2026-03-11T12:00:00", new Date(2026, 2, 11, 8).getTime(), "soon", null, new Date(NaN)];
            expect(ids(values, { from: "2026-03-11", to: "2026-03-11" }, { displayFormat: "date" })).toEqual([1, 2, 4, 5]);
            expect(ids(values, { from: "2026-03-12", to: null })).toEqual([3]);
            expect(ids(values, { op: "notRange", from: "2026-03-11", to: null })).toEqual([0, 6, 7, 8]);
        });

        it("of days finds the last day that there is, which data has for “no end”, also with a time", () => {
            const values = ["9999-12-31", "9999-12-31T00:00:00", new Date("9999-12-31T00:00:00"), "2026-03-11T00:00:00"];
            const column = { displayFormat: "date" } as const;
            expect(ids(values, { from: "9999-12-31", to: "9999-12-31" }, column)).toEqual([0, 1, 2]);
            expect(ids(values, { from: "2026-01-01", to: "9999-12-31" }, column)).toEqual([0, 1, 2, 3]);
        });

        it("of days goes by the day that the cell shows", () => {
            // East or west of Greenwich, one of the two is on another day there.
            const values = ["2026-03-10T23:30:00Z", "2026-03-11T00:30:00Z", "2026-03-11T23:30:00Z", "2026-03-12T00:30:00Z", "2026-03-11 14:00", "2026-03-110"];
            const day = { from: "2026-03-11", to: "2026-03-11" };
            const isLocal = (value: string) => new Date(value).toDateString() === new Date(2026, 2, 11).toDateString();
            const local = values.flatMap((value, id) => (isLocal(value) ? [id] : []));
            expect(ids(values, day)).toEqual([1, 2, 4]);
            expect(ids(values, { op: "notRange", ...day })).toEqual([0, 3, 5]);
            expect(ids(values, { from: "2026-03-12", to: null })).toEqual([3]);
            expect(ids(values, day, { displayFormat: "dateTime" })).toEqual(local);
            expect(ids(values, day, { formatValue: (_c, row) => new Date(row.v).toLocaleDateString() })).toEqual(local);
            expect(ids(values, day, { key: "none", formatValue: (_c, row) => row.v })).toEqual([1, 2, 4]);
            expect(ids(values.map((value) => ["x", value]), day, { filterValues: (row) => row.v })).toEqual([1, 2, 4]);
        });

        it("looks at the value and not at its text, and at all values of a cell", () => {
            expect(ids([1200, 90], { from: 100 }, { formatValue: (_c, row) => `${row.v / 1000} kB` })).toEqual([0]);
            expect(ids([1, 2], { from: 2 }, { key: "none", formatValue: (_c, row) => String(row.v) })).toEqual([1]);
            expect(ids([[1, 50], [2, 3], []], { from: 40 }, { filterValues: (row) => row.v })).toEqual([0]);
            expect(ids([[1, 50], [2, 3], []], { op: "notRange", from: 40, to: null }, { filterValues: (row) => row.v, formatValue: (_c, row) => row.v.join() })).toEqual([1, 2]);
        });

        it("of a period moves with the day of today", () => {
            const values = ["2026-01-31", "2026-02-01", "2026-02-28", "2026-03-01"];
            const value = { op: "range", from: "2026-01-01", to: "2026-01-31", period: "last-month" };
            dateDefaults.today = "2026-03-31";
            expect(ids(values, value)).toEqual([1, 2]);
            dateDefaults.today = "2026-02-01";
            expect(ids(values, value)).toEqual([0]);
        });
    });

    it("the filter of a column that is gone, and was its own, leaves all", () => {
        expect(filterRows(rows, [], undefined, [{ columnKey: "name", type: "range", value: { op: "in", values: ["Office"] } }])).toHaveLength(8);
    });
});

describe("the text of a condition", () => {
    const text = (value: unknown) => conditionText(read(value)!);

    it.each<[unknown, string]>([
        [["open", "waiting"], "open, waiting"],
        [{ op: "notIn", values: ["open"] }, "not open"],
        [["", null], "(empty), (null)"],
        [{ op: "startsWith", text: "a b" }, 'starts with "a b"'],
        [{ op: "containsAny", texts: ["a", "b"] }, 'contains any of "a", "b"'],
        [{ op: "contains", text: "a", empty: true }, 'contains "a", or empty'],
        [{ op: "notContains", text: "a", empty: false }, 'doesn\'t contain "a", not empty'],
        [{ op: "blank" }, "is empty"],
        [{ from: 100, to: 250 }, "100 – 250"],
        [{ from: 100, to: null }, "from 100"],
        [{ from: null, to: "2026-03-11" }, "to 2026-03-11"],
        [{ from: "2026-03-11", to: "2026-03-11" }, "2026-03-11"],
        [{ op: "notRange", from: 1, to: 2, empty: false }, "not 1 – 2, not empty"],
        [{ op: "range", period: "last-month" }, "Last month"],
        [{ op: "notRange", period: "last-month" }, 'not "Last month"'],
    ])("%j", (value, short) => {
        expect(text(value)).toEqual({ short, full: short });
    });

    it("puts a text, and a period that is left out, into the quotes of the language", () => {
        const { filterQuoted } = gridTexts;
        gridTexts.filterQuoted = (one) => `«${one}»`;
        try {
            expect(text({ op: "containsAny", texts: ["a", "b"] }).full).toBe("contains any of «a», «b»");
            expect(text({ op: "notRange", period: "last-month" }).full).toBe("not «Last month»");
            expect(text({ op: "range", period: "last-month" }).full).toBe("Last month");
            expect(text(["open"]).full).toBe("open");
        } finally {
            gridTexts.filterQuoted = filterQuoted;
        }
    });

    it("counts what has no room, and has all for the tooltip", () => {
        const values = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot"];
        expect(text(values)).toEqual({ short: "alpha, bravo, charlie, delta +2", full: values.join(", ") });
        expect(text(["x".repeat(40), "b"]).short).toBe(`${"x".repeat(31)}… +1`);
    });

    it("writes a date from its value, because a stored label can be of another language", () => {
        const date = new Date(2026, 0, 2);
        expect(conditionText({ op: "in", values: [{ value: date, label: "old" }] }, { displayFormat: "date" }).short).toBe(date.toLocaleDateString());
    });
});

it("every condition has its text and its input", () => {
    expect(FILTER_OPS.filter(isNegative)).toEqual(["notIn", "notContains", "notContainsAny", "notRange"]);
    expect(FILTER_OPS.map(inputOf)).not.toContain(undefined);
});

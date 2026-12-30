import { describe, expect, it } from "vitest";
import { conditionText, readCondition } from "./filterCondition.js";
import { FILTER_OPS, inputOf, isNegative } from "./filterOps.js";
import { filterRows } from "./filterRows.js";
import type { Column, FilterCondition } from "./types.js";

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
    ])("%j", (value, short) => {
        expect(text(value)).toEqual({ short, full: short });
    });

    it("counts what has no room, and has all for the tooltip", () => {
        const values = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot"];
        expect(text(values)).toEqual({ short: "alpha, bravo, charlie, delta +2", full: values.join(", ") });
        expect(text(["x".repeat(40), "b"]).short).toBe(`${"x".repeat(31)}… +1`);
    });

    it("writes a date from its value, because a stored label can be of another language", () => {
        const date = new Date(2026, 0, 2);
        expect(conditionText({ op: "in", values: [{ value: date, label: "old" }] }, "date").short).toBe(date.toLocaleDateString());
    });
});

it("every condition has its text and its input", () => {
    expect(FILTER_OPS.filter(isNegative)).toEqual(["notIn", "notContains", "notContainsAny"]);
    expect(FILTER_OPS.map(inputOf)).not.toContain(undefined);
});

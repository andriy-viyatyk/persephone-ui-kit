import { dateDefaults } from "@persephone-ui/dates";
import { afterEach, describe, expect, it, vi } from "vitest";
import { daysOf, periodOf, periodsOf, validateFilterPresets, valuePresetsOf } from "./filterPresets.js";
import type { FilterPreset } from "./types.js";

afterEach(() => {
    dateDefaults.today = undefined;
    vi.restoreAllMocks();
});

describe("the periods", () => {
    it.each<[string, string, string, string]>([
        ["2026-03-31", "last-7-days", "2026-03-25", "2026-03-31"],
        ["2026-03-01", "last-7-days", "2026-02-23", "2026-03-01"],
        ["2026-01-15", "last-30-days", "2025-12-17", "2026-01-15"],
        ["2026-02-10", "this-month", "2026-02-01", "2026-02-28"],
        ["2028-02-29", "this-month", "2028-02-01", "2028-02-29"],
        ["2026-12-31", "this-month", "2026-12-01", "2026-12-31"],
        ["2026-03-31", "last-month", "2026-02-01", "2026-02-28"],
        ["2028-03-30", "last-month", "2028-02-01", "2028-02-29"],
        ["2026-01-01", "last-month", "2025-12-01", "2025-12-31"],
        ["2028-02-29", "this-year", "2028-01-01", "2028-12-31"],
        ["2026-12-15", "next-30-days", "2026-12-15", "2027-01-13"],
    ])("on %s, %s", (today, id, from, to) => {
        dateDefaults.today = today;
        expect(daysOf(periodOf(id, undefined)!)).toEqual({ from, to });
    });

    const mine = { id: "sprint", label: "Sprint", value: { from: "2026-03-02", to: "2026-03-13" } };
    const rows = { label: "My projects", values: ["a"] };

    it.each<[string, FilterPreset[] | undefined, number]>([
        ["none given", undefined, 6],
        ["left out", [], 0],
        ["own ones", [mine], 1],
        ["only rows for the list", [rows], 6],
    ])("%s", (_what, filterPresets, count) => expect(periodsOf({ filterPresets })).toHaveLength(count));

    it("a built-in one is known when the column has others", () => {
        expect(periodOf("last-month", { filterPresets: [mine] })?.label).toBe("Last month");
        expect(periodOf("sprint", { filterPresets: () => [mine, rows] })?.label).toBe("Sprint");
        expect(valuePresetsOf({ filterPresets: [mine, rows] })).toEqual([rows]);
    });

    it("a function that fails leaves the built-in ones, with a warning", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        expect(periodsOf({ filterPresets: () => [{ label: "x" }] as any })).toHaveLength(6);
        expect(warn).toHaveBeenCalled();
    });
});

it.each<[unknown, RegExp]>([
    [{}, /must be an array/],
    [[{ values: [] }], /\[0\] must be an object with a `label`/],
    [[{ label: "a" }], /must have `values`.*or `id`/],
    [[{ label: "a", values: "x" }], /values must be an array/],
    [[{ label: "a", id: "", value: {} }], /id must be a text/],
    [[{ label: "a", id: "x", value: {} }, { label: "b", id: "x", value: {} }], /"x" twice/],
    [[{ label: "a", id: "x", value: "today" }], /value must be/],
])("%j is refused", (presets, message) => expect(() => validateFilterPresets(presets, "it")).toThrow(message));

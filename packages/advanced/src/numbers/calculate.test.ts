import { describe, expect, it } from "vitest";
import { calculate, isSum } from "./calculate.js";

describe("calculate", () => {
    it.each<[string, number]>([
        ["12", 12],
        [" 1200 * 1.2 ", 1440],
        ["2 + 3 * 4 - 6 / 2", 11],
        ["10-3-2", 5],
        ["100/5/2", 10],
        ["0.1+0.2", 0.3],
        ["1200*1.1", 1320],
        ["-5", -5],
        ["5*-2", -10],
        ["7−2×3÷6", 6],
        [".5+,5", 1],
        ["5.", 5],
        ["1e3+1", 1001],
        ["1,200", 1200],
        ["1,200.50", 1200.5],
        ["1.200,50", 1200.5],
        ["1.234.567", 1234567],
        ["0,25", 0.25],
        ["0,125", 0.125],
        ["-0,250", -0.25],
        ["00,123", 0.123],
        ["0,001*1000", 1],
        ["10,125", 10125],
        ["1 200", 1200],
        ["1.200", 1.2],
    ])("%s", (text, result) => expect(calculate(text)).toBe(result));

    it.each(["", "  ", "-", "5+", "5*/2", "abc", "5 apples", "1.2.3", "1,2,3", "12,34.5", "0,125.5", "0,125,300", "0.125.300", "1/0", "0/0", "(1+2)", "alert(1)", "e5"])("%j is no number", (text) =>
        expect(calculate(text)).toBeUndefined(),
    );

    it("a single number stays exactly as it is", () => {
        expect(calculate("9007199254740991")).toBe(9007199254740991);
        expect(calculate("0.30000000000000004")).toBe(0.30000000000000004);
    });
});

it.each<[string, boolean]>([["12", false], ["-12", false], ["1e-5", false], ["1,200.5", false], ["5-", true], ["5 - 2", true], ["-5*2", true], ["1e-5+1", true]])(
    "isSum(%j) is %s",
    (text, expected) => expect(isSum(text)).toBe(expected),
);

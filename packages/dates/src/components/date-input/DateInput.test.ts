// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { dateTexts } from "../../texts.js";
import { DateInput, type DateInputProps } from "./DateInput.js";
import { DateRangeInput, type DateRangeInputProps } from "./DateRangeInput.js";

const fields: (DateInput | DateRangeInput<boolean>)[] = [];

/** The field in the page, with the first part of the date selected. */
function mounted<Field extends DateInput | DateRangeInput<boolean>>(field: Field) {
    fields.push(field);
    document.body.append(field.mount());
    const input = field.root.querySelector("input")!;
    input.focus();
    const press = (...keys: string[]) => {
        for (const key of keys) input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    };
    const type = (digits: string) => {
        for (const data of digits) input.dispatchEvent(new InputEvent("beforeinput", { inputType: "insertText", data, bubbles: true, cancelable: true }));
    };
    const why = () => input.getAttribute("aria-description");
    return { field, input, press, type, why };
}
const date = (props: DateInputProps = {}) => mounted(new DateInput(props));
const range = (props: DateRangeInputProps<boolean> = {}) => mounted(new DateRangeInput<boolean>({ openEnded: true, ...props }));

afterEach(() => {
    for (const field of fields.splice(0)) field.dispose();
    document.body.replaceChildren();
});

describe("a year far away", () => {
    it("is refused with this reason, and not as a date that isn't complete", () => {
        const onProblem = vi.fn();
        const { field, press, type, why } = date({ onProblem });
        type("99991231");
        press("Enter");
        expect(field.value).toBeNull();
        expect(onProblem).toHaveBeenCalledExactlyOnceWith("year");
        expect(why()).toBe(dateTexts.yearFarAway.replace("{from}", "1900").replace("{to}", "2100"));
        press("ArrowLeft", "ArrowLeft");
        type("2026");
        expect(field.problem).toBeUndefined();
        press("Enter");
        expect(field.value).toBe("2026-12-31");
    });

    it("is one that min and max allow, and before min it is too early", () => {
        const { field, press, type } = date({ min: "1800-01-01", max: "9999-12-31" });
        type("99991231");
        press("Enter");
        expect(field.value).toBe("9999-12-31");
        press("Home");
        type("17991231");
        press("Enter");
        expect([field.value, field.problem]).toEqual(["9999-12-31", "min"]);
    });

    it("stays when the page has given it", () => {
        const { field, press } = date({ value: "9999-12-31" });
        press("Enter");
        expect([field.value, field.problem]).toEqual(["9999-12-31", undefined]);
    });

    it("is refused in a range too, and a date that doesn't exist is still none", () => {
        const { field, press, type } = range();
        type("18500101");
        press("Enter");
        expect([field.value, field.problem]).toEqual([null, "year"]);
        press("Home");
        type("20260231");
        press("Enter");
        expect([field.value, field.problem]).toEqual([null, "text"]);
    });
});

describe("the arrow keys", () => {
    it("bring back the day that the month before didn't have", () => {
        const { input, press } = date({ value: "2026-03-31" });
        press("ArrowRight", "ArrowDown");
        expect(input.value).toBe("2026-02-28");
        press("ArrowUp");
        expect(input.value).toBe("2026-03-31");
        press("ArrowUp", "ArrowUp");
        expect(input.value).toBe("2026-05-31");
    });

    it("do so for February 29, and in the second date of a range", () => {
        const leap = date({ value: "2024-02-29" });
        leap.press("ArrowUp");
        expect(leap.input.value).toBe("2025-02-28");
        leap.press("ArrowDown");
        expect(leap.input.value).toBe("2024-02-29");
        const { input, press } = range({ value: { from: "2026-01-05", to: "2026-03-31" } });
        press("End", "ArrowLeft", "ArrowDown", "ArrowUp");
        expect(input.value).toBe("2026-01-05 – 2026-03-31");
    });

    it("keep a day that was chosen since, or taken when the field was left", () => {
        const { input, press } = date({ value: "2026-03-31" });
        press("ArrowRight", "ArrowDown", "ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp");
        expect(input.value).toBe("2026-03-27");
        const other = date({ value: "2026-03-31" });
        other.press("ArrowRight", "ArrowDown", "Enter", "ArrowUp");
        expect(other.input.value).toBe("2026-03-28");
    });
});

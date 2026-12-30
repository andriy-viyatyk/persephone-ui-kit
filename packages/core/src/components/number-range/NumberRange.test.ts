// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { NumberRange, type NumberRangeProps } from "./NumberRange.js";

const ranges: NumberRange[] = [];
function create(props: NumberRangeProps = {}) {
    const onChange = vi.fn();
    const onProblem = vi.fn();
    const range = new NumberRange({ onChange, onProblem, ...props });
    document.body.append(range.mount());
    ranges.push(range);
    const [from, to] = range.root.querySelectorAll<HTMLInputElement>(".pk-input") as unknown as [HTMLInputElement, HTMLInputElement];
    const keys = (text: string) => {
        for (const key of text.split(" ")) range.root.querySelector<HTMLElement>(`[data-key="${key}"]`)!.click();
    };
    const choose = (index: number) => {
        const radio = range.root.querySelectorAll<HTMLInputElement>("[type=radio]")[index]!;
        radio.checked = true;
        radio.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const type = (input: HTMLInputElement, text: string) => {
        input.focus();
        input.value = text;
        input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    const press = (input: HTMLInputElement, key: string) => input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    return { range, from, to, keys, choose, type, press, onChange, onProblem };
}

afterEach(() => {
    ranges.splice(0).forEach((range) => range.dispose());
    document.body.innerHTML = "";
});

describe("the calculator", () => {
    it("writes into the field that was used last", () => {
        const { range, from, to, keys } = create();
        keys("1 2 0 × 4 =");
        expect(from.value).toBe("480");
        to.focus();
        keys("9 9 9 back 0");
        expect(range.value).toEqual({ from: 480, to: 990 });
        expect(document.activeElement).toBe(to);
    });

    it("begins a new number after a result, but goes on with a sign", () => {
        const { from, keys } = create();
        keys("2 + 3 =");
        keys("7");
        expect(from.value).toBe("7");
        keys("+ 1 = − 2 =");
        expect(from.value).toBe("6");
    });

    it("puts right what makes no sense", () => {
        const { from, keys } = create();
        keys("× 5 + ×");
        expect(from.value).toBe("5×");
        keys("− 2 =");
        expect(from.value).toBe("-10");
        keys("clear 1 . 5 . 2");
        expect(from.value).toBe("1.52");
    });

    it("deletes only one character of a result", () => {
        const { from, keys } = create();
        keys("1 0 0 + 2 3 = back");
        expect(from.value).toBe("12");
    });

    it("begins with a minus for a negative number", () => {
        const { range, keys } = create();
        keys("− 5");
        expect(range.value).toEqual({ from: -5, to: null });
    });
});

describe("typing", () => {
    it("tells every range at once, also of a sum, and shows the result later", () => {
        const { from, type, press, onChange } = create();
        type(from, "1200*1.2");
        expect(onChange.mock.lastCall).toEqual([{ from: 1440, to: null }]);
        expect(from.value).toBe("1200*1.2");
        press(from, "=");
        expect(from.value).toBe("1440");
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("the first Enter works a sum out, the second one takes it", () => {
        const onEnter = vi.fn();
        const { from, type, press } = create({ onEnter });
        type(from, "5*5");
        press(from, "Enter");
        expect([from.value, onEnter.mock.calls.length]).toEqual(["25", 0]);
        press(from, "Enter");
        expect(onEnter).toHaveBeenCalledTimes(1);
    });

    it("says at once what is wrong, but marks it only when the field is left", () => {
        const onEnter = vi.fn();
        const { range, from, to, type, press, onProblem } = create({ value: { from: 5, to: 9 }, onEnter });
        type(from, "5+");
        expect(range.problem).toBe("text");
        expect(from.hasAttribute("aria-invalid")).toBe(false);
        press(from, "Enter");
        expect(onEnter).not.toHaveBeenCalled();
        from.blur();
        expect([from, to].map((input) => input.getAttribute("aria-invalid"))).toEqual(["true", null]);
        expect(range.value).toEqual({ from: 5, to: 9 });
        type(from, "50");
        expect([range.problem, from.hasAttribute("aria-invalid")]).toEqual(["order", true]);
        type(to, "80");
        expect(from.hasAttribute("aria-invalid")).toBe(false);
        expect(onProblem.mock.calls.map(([problem]) => problem)).toEqual(["text", "order", undefined]);
        expect(range.value).toEqual({ from: 50, to: 80 });
    });

    it("an emptied field is an open end, two are nothing", () => {
        const { from, to, type, onChange } = create({ value: { from: 5, to: 9 } });
        type(from, "");
        type(to, " ");
        expect(onChange.mock.calls).toEqual([[{ from: null, to: 9 }], [null]]);
    });
});

describe("From, To, Range", () => {
    it("shows the fields that count, and keeps the other number", () => {
        const { range, from, to, choose, onChange } = create({ value: { from: 5, to: 9 } });
        choose(1);
        expect([from.hidden, to.hidden, range.value]).toEqual([true, false, { from: null, to: 9 }]);
        choose(2);
        expect(range.value).toEqual({ from: 5, to: 9 });
        expect(onChange).toHaveBeenCalledTimes(2);
    });

    it("the number goes along to the other end", () => {
        const { range, from, to, choose, keys } = create({ value: { from: 5, to: null } });
        expect(to.hidden).toBe(true);
        choose(1);
        expect(range.value).toEqual({ from: null, to: 5 });
        choose(2);
        expect([from.value, to.value]).toEqual(["", "5"]);
        keys("1");
        expect(range.value).toEqual({ from: 1, to: 5 });
    });
});

describe("the page", () => {
    it("changes the value, and leaves what is typed when it writes the same", () => {
        const { range, from, type } = create();
        type(from, "2+3");
        range.update({ value: { from: 5, to: null } });
        expect(from.value).toBe("2+3");
        range.update({ value: { from: 1, to: 2 }, extent: { from: 0, to: 40 } });
        expect([from.value, from.placeholder]).toEqual(["1", "0"]);
    });

    it.each([{ from: null, to: null }, { from: 5, to: 1 }, { from: NaN, to: 1 }, { from: "1" as unknown as number, to: 2 }])("%j is refused", (value) => {
        expect(() => new NumberRange({ value })).toThrow(/value/);
    });
});

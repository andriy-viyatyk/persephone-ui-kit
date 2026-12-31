// @vitest-environment happy-dom
import { expect, test } from "vitest";
import { SegmentedControl } from "./SegmentedControl.js";

const items = () => [{ value: "a", label: "A" }, { value: "b", label: "B" }, { value: "c", label: "C" }];
const focused = () => (document.activeElement as HTMLInputElement).value;

test("new items don't take the focus away from the chosen one", () => {
    const control = new SegmentedControl({ items: items(), value: "b" });
    document.body.replaceChildren(control.mount());
    control.focus();
    expect(focused()).toBe("b");
    control.update({ items: items() });
    expect(focused()).toBe("b");
    control.update({ items: items(), value: "c" });
    expect(focused()).toBe("c");
});

test("new items don't take the focus from another element", () => {
    const control = new SegmentedControl({ items: items(), value: "b" });
    const button = document.createElement("button");
    document.body.replaceChildren(control.mount(), button);
    button.focus();
    control.update({ items: items() });
    expect(document.activeElement).toBe(button);
});

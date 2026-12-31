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

test("segments that are still there stay the same elements", () => {
    const control = new SegmentedControl({ items: items(), value: "b" });
    document.body.replaceChildren(control.mount());
    const [a, b, c] = control.root.children;
    control.update({ items: [{ value: "c", label: "C" }, { value: "a", label: "Other", tooltip: "Another one" }, { value: "d", label: "D" }] });
    expect([...control.root.children].slice(0, 2)).toEqual([c, a]);
    expect(control.root.contains(b!)).toBe(false);
    expect([...control.root.children].map((segment) => segment.textContent)).toEqual(["C", "Other", "D"]);
    expect((a as HTMLElement).title).toBe("Another one");
});

test("a click between two updates isn't lost, and a refused choice is put back", () => {
    const chosen: string[] = [];
    const control: SegmentedControl = new SegmentedControl({
        items: items(),
        value: "a",
        onChange: (value) => {
            chosen.push(value);
            control.update({ items: items(), value: "a" });
        },
    });
    document.body.replaceChildren(control.mount());
    const pressed = control.root.querySelectorAll("input")[1]!;
    control.update({ items: items(), value: "a" });
    expect(pressed.isConnected).toBe(true);
    pressed.click();
    expect(chosen).toEqual(["b"]);
    expect(control.value).toBe("a");
    expect(control.root.querySelector<HTMLInputElement>("input:checked")!.value).toBe("a");
});

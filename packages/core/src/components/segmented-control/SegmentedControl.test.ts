// @vitest-environment happy-dom
import { expect, test, vi } from "vitest";
import { startTooltips } from "../tooltip/tooltip.js";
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

test("onChange gets the segment, also one that came with an update", () => {
    const onChange = vi.fn();
    const control = new SegmentedControl({ items: items(), value: "a", onChange });
    document.body.replaceChildren(control.mount());
    const other = { value: "b", label: "Other" };
    control.update({ items: [items()[0]!, other] });
    control.root.querySelectorAll("input")[1]!.click();
    expect(onChange).toHaveBeenCalledWith("b", other);
});

test("a segment has a name, and its tooltip may be a function", async () => {
    const control = new SegmentedControl({ items: [{ value: "a", icon: "sun", name: "light", tooltip: "Light" }, { value: "b", label: "B", tooltip: () => "made" }] });
    document.body.replaceChildren(control.mount());
    const [a, b] = control.root.children as unknown as HTMLElement[];
    expect([a!.dataset.name, a!.title, a!.querySelector("input")!.getAttribute("aria-label")]).toEqual(["light", "Light", "Light"]);
    expect([b!.dataset.name, b!.title, b!.querySelector("input")!.getAttribute("aria-label")]).toEqual([undefined, "", null]);
    expect(await tooltipAt(b!)).toBe("made");
    control.update({ items: [{ value: "a", icon: "sun" }, { value: "b", label: "B" }] });
    expect(a!.dataset.name).toBeUndefined();
    expect(await tooltipAt(b!)).toBeUndefined();
});

async function tooltipAt(element: HTMLElement): Promise<string | undefined> {
    vi.useFakeTimers();
    const stop = startTooltips();
    element.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await vi.advanceTimersByTimeAsync(1000);
    const text = document.querySelector(".pk-tooltip")?.textContent;
    stop();
    vi.useRealTimers();
    return text;
}

// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from "vitest";
import { TabBar, type TabBarProps } from "./TabBar.js";

const tabs = (...names: string[]) => names.map((name) => ({ value: name, label: name }));

afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

/** Tabs of 100 pixels in a bar of 300; happy-dom does no layout. */
function show(props: TabBarProps) {
    const bar = new TabBar(props);
    const scroller = () => bar.root.querySelector<HTMLElement>(".pk-tab-bar-tabs")!;
    const rows = () => [...bar.root.querySelectorAll(".pk-tab-row")];
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(26);
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockImplementation(() => Math.max(300, rows().length * 100));
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
        const index = rows().indexOf(this.closest(".pk-tab-row")!);
        return index < 0 ? new DOMRect(0, 0, 300, 26) : new DOMRect(index * 100 - scroller().scrollLeft, 0, 100, 26);
    });
    document.body.append(bar.mount());
    const tab = (name: string) => [...bar.root.querySelectorAll<HTMLElement>("[role=tab]")].find((one) => one.textContent === name)!;
    const press = (name: string, key: string, ctrlKey = false) =>
        tab(name).dispatchEvent(new KeyboardEvent("keydown", { key, ctrlKey, bubbles: true, cancelable: true }));
    const drag = (type: string, name: string, clientX: number) => {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX });
        Object.assign(event, { dataTransfer: { effectAllowed: "", dropEffect: "" } });
        tab(name).closest(".pk-tab")!.dispatchEvent(event);
    };
    return { bar, scroller, press, drag, all: bar.root.querySelector<HTMLElement>('[data-name="all-tabs"]')! };
}

test("left and right select, up and down don't", () => {
    const onChange = vi.fn();
    const { bar, press } = show({ items: tabs("a", "b", "c"), value: "a", onChange });
    press("a", "ArrowDown");
    expect(bar.value).toBe("a");
    press("a", "ArrowRight");
    expect(onChange).toHaveBeenCalledWith("b", expect.objectContaining({ value: "b" }));
    expect(document.activeElement?.textContent).toBe("b");
    press("b", "ArrowLeft");
    press("a", "ArrowLeft");
    expect(bar.value).toBe("c");
});

test("the button with all tabs is there when they don't fit", () => {
    const { bar, all } = show({ items: tabs("a", "b", "c") });
    bar.update({ value: "a" });
    expect(all.hidden).toBe(true);
    bar.update({ items: tabs("a", "b", "c", "d"), value: "b" });
    expect(all.hidden).toBe(false);
    bar.update({ items: tabs("a", "b", "c"), value: "a" });
    expect(all.hidden).toBe(true);
});

test("the selected tab comes into view, and a part of the one beside it", () => {
    const { bar, scroller } = show({ items: tabs("a", "b", "c", "d", "e", "f"), value: "a" });
    bar.update({ value: "d" });
    expect(scroller().scrollLeft).toBe(124);
    scroller().scrollLeft = 0;
    bar.update({ items: tabs("a", "b", "c", "d", "e", "f") });
    expect(scroller().scrollLeft).toBe(0);
});

test("only with onMove a tab can be moved, with the mouse and with the keyboard", () => {
    const names = () => bar.items.map(({ label }) => label).join("");
    const { bar, press, drag } = show({ items: tabs("a", "b", "c"), value: "a" });
    const movable = () => [...bar.root.querySelectorAll<HTMLElement>(".pk-tab")].filter((tab) => tab.draggable).length;
    expect(movable()).toBe(0);
    press("a", "ArrowRight", true);
    expect(names()).toBe("abc");

    const onMove = vi.fn();
    bar.update({ onMove });
    expect(movable()).toBe(3);
    press("a", "ArrowRight", true);
    expect(names()).toBe("bac");
    // Now b, a, c: the left half of a tab is the place before it, the right half the one after it.
    drag("dragstart", "c", 250);
    drag("dragover", "a", 120);
    expect(bar.root.querySelector('[data-drop="before"]')?.textContent).toBe("a");
    drag("dragover", "b", 90);
    expect(bar.root.querySelector('[data-drop="after"]')?.textContent).toBe("b");
    drag("drop", "b", 10);
    expect(names()).toBe("cba");
    expect(onMove).toHaveBeenLastCalledWith(bar.items, expect.objectContaining({ value: "c" }));
});

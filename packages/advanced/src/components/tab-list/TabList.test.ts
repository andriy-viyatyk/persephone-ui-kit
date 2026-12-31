// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from "vitest";
import { TabList, type TabListProps } from "./TabList.js";

const tabs = (...names: string[]) => names.map((name) => ({ value: name, label: name }));

afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

/** Tabs of 30 pixels in a list of 90; happy-dom does no layout. */
function show(props: TabListProps) {
    const list = new TabList(props);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(90);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
        const index = [...list.root.querySelectorAll(".pk-tab-row")].indexOf(this);
        return index < 0 ? new DOMRect(0, 0, 200, 90) : new DOMRect(0, index * 30 - list.root.scrollTop, 200, 30);
    });
    document.body.append(list.mount());
    const click = (name: string) => [...list.root.querySelectorAll<HTMLElement>("[role=tab]")].find((tab) => tab.textContent === name)!.click();
    return { list, click };
}

test("the list scrolls to another selected tab, and not when the page gives the same one again", () => {
    const names = ["a", "b", "c", "d", "e", "f"];
    const { list } = show({ items: tabs(...names), value: "a" });
    list.root.scrollTop = 60;
    list.update({ items: tabs(...names), value: "a" });
    expect(list.root.scrollTop).toBe(60);
    list.update({ value: "f" });
    expect(list.root.scrollTop).toBe(90);
});

test("when the selected tab is gone, the next one is selected, unless the page says which one", () => {
    const onChange = vi.fn();
    const { list } = show({ items: tabs("a", "b", "c"), value: "b", onChange });
    list.update({ items: tabs("a", "c"), value: "b" });
    expect(onChange).not.toHaveBeenCalled();
    list.update({ items: tabs("a", "b", "c") });
    list.update({ items: tabs("a", "c") });
    expect(onChange).toHaveBeenCalledWith("c", expect.objectContaining({ value: "c" }));
});

test("the page can put back a tab that it refuses", () => {
    const { list, click } = show({ items: tabs("a", "b"), value: "a" });
    click("b");
    expect(list.value).toBe("b");
    list.update({ value: "a" });
    expect(list.value).toBe("a");
});

test("without a selected tab the value is null, and focus goes to the first one", () => {
    const { list } = show({ items: tabs("a", "b") });
    expect(list.value).toBeNull();
    list.focus();
    expect(document.activeElement?.textContent).toBe("a");
    list.update({ value: "b" });
    list.focus();
    expect(document.activeElement?.textContent).toBe("b");
    list.update({ value: null });
    expect(list.value).toBeNull();
});

test("tabs and their buttons have names, and an icon of the page", () => {
    const own = document.createElement("i");
    const onClick = vi.fn();
    const onCloseItem = vi.fn();
    const item = { value: "a", label: "A", name: "first", buttons: [{ icon: own, label: "Mute", name: "mute", onClick }] };
    const { list } = show({ items: [item], onCloseItem });
    expect(list.root.querySelector('[role=tab][data-name="first"]')?.textContent).toBe("A");
    const button = list.root.querySelector<HTMLElement>('[data-name="mute"]')!;
    expect(button.firstChild).toBe(own);
    button.click();
    expect(onClick).toHaveBeenCalledWith(item);
    list.root.querySelector<HTMLElement>(".pk-tab-close")!.click();
    expect(onCloseItem).toHaveBeenCalledWith(item);
});

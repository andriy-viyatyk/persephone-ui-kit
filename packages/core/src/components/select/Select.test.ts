// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { ListItem } from "../list/ListBase.js";
import { MultiSelect } from "./MultiSelect.js";
import { Select } from "./Select.js";

const items = (): ListItem[] => ["a", "b", "c"].map((name) => ({ value: name, label: name.toUpperCase() }));

beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
});
afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

const press = (element: Element, key: string) => element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

test("the open list keeps the row that the arrow keys have reached, when the page gives its state again", () => {
    const onChange = vi.fn();
    const select = new Select({ items: items(), value: "a", onChange });
    document.body.append(select.mount());
    const input = select.root.querySelector("input")!;
    select.open();
    press(input, "ArrowDown");
    press(input, "ArrowDown");
    select.update({ items: items(), value: "a", onChange, placeholder: "Letter" });
    press(input, "Enter");
    expect(onChange).toHaveBeenCalledWith("c", expect.objectContaining({ value: "c" }));
});

test("a choice that the page refuses is put back", () => {
    const select: Select = new Select({ items: items(), value: "a", onChange: () => select.update({ value: "a" }) });
    document.body.append(select.mount());
    select.open();
    press(select.root.querySelector("input")!, "ArrowDown");
    press(select.root.querySelector("input")!, "Enter");
    expect(select.value).toBe("a");
    expect(select.root.querySelector("input")!.value).toBe("A");
});

test("the items are loaded again only for another function", async () => {
    const load = vi.fn(() => Promise.resolve(items()));
    const select = new Select({ items: load, value: "b" });
    document.body.append(select.mount());
    const text = () => select.root.querySelector("input")!.value;
    await vi.waitFor(() => expect(text()).toBe("B"));
    select.update({ items: load, value: "b", size: "small" });
    expect(load).toHaveBeenCalledTimes(1);
    expect(text()).toBe("B");
});

test("the field has the focus after its list, also when the user was writing in another one before", () => {
    const other = document.createElement("input");
    const select = new MultiSelect({ items: items() });
    document.body.append(other, select.mount());
    other.focus();
    select.root.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    select.focus();
    select.root.click();
    expect(select.isOpen).toBe(true);
    expect(document.activeElement).not.toBe(select.root);
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(select.isOpen).toBe(false);
    expect(document.activeElement).toBe(select.root);
});

test("what is disposed doesn't open", () => {
    for (const select of [new Select({ items: items() }), new MultiSelect({ items: items() })]) {
        document.body.append(select.mount());
        select.dispose();
        select.open();
        expect(select.isOpen).toBe(false);
    }
});

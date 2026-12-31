// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { List, type ListProps } from "./List.js";
import type { ListItem } from "./ListBase.js";
import { MultiList } from "./MultiList.js";

const named = (...names: string[]): ListItem[] => names.map((name) => ({ value: name, label: name }));

/** happy-dom does no layout; with these sizes all rows are drawn. */
beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
});
afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

/** Says where the keyboard is, and counts how often the list goes to its value. */
class Names extends List {
    went = 0;

    get at(): ListItem["value"] | undefined {
        return this.shown[this.active]?.value;
    }

    protected override goToStart(): void {
        if (this.startIndex() >= 0) this.went++;
        super.goToStart();
    }
}

function show(props: ListProps<ListItem>) {
    const list = new Names(props);
    document.body.append(list.mount());
    list.went = 0;
    const box = list.root.querySelector("[role=listbox]")!;
    const press = (key: string) => box.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    const row = (label: string) => [...list.root.querySelectorAll<HTMLElement>(".pk-list-item")].find((one) => one.textContent === label);
    return { list, press, row };
}

describe("List.update", () => {
    it("stays where the user is, when the value is the same", () => {
        const { list, press } = show({ items: named("a", "b", "c", "d"), value: "a" });
        press("ArrowDown");
        press("ArrowDown");
        list.update({ items: named("a", "b", "c", "d"), value: "a" });
        list.update({ value: "a", compact: true });
        expect(list.at).toBe("c");
        expect(list.went).toBe(0);
        list.update({ value: "b" });
        expect(list.at).toBe("b");
        expect(list.went).toBe(1);
    });

    it("puts back a value that the page refuses", () => {
        const { list, row } = show({ items: named("a", "b"), value: "a" });
        row("b")!.click();
        expect(list.value).toBe("b");
        list.update({ value: "a" });
        expect(list.value).toBe("a");
        expect(list.at).toBe("a");
    });

    it("goes to a value whose row comes later, once", () => {
        const { list } = show({ value: "c", items: [], loading: true });
        list.update({ loading: false });
        expect(list.at).toBeUndefined();
        list.update({ items: named("a", "b", "c") });
        expect(list.at).toBe("c");
        list.update({ items: named("a", "b", "c", "d") });
        expect(list.went).toBe(1);
    });

    it("doesn't go there any more when the user is somewhere else by now", () => {
        for (const leave of ["ArrowDown", "wheel"]) {
            const { list, press } = show({ value: "c", items: named("a", "b") });
            if (leave === "wheel") list.root.dispatchEvent(new WheelEvent("wheel"));
            else press(leave);
            list.update({ items: named("a", "b", "c") });
            expect(list.went).toBe(0);
        }
    });

    it("shows items that were changed in place after refresh, and a new array at once", async () => {
        const items = named("a");
        const { list, row } = show({ items });
        items.push(...named("b"));
        list.refresh();
        await vi.waitFor(() => expect(row("b")).toBeDefined());
        items.push(...named("c"));
        list.update({ items: [...items] });
        await vi.waitFor(() => expect(row("c")).toBeDefined());
    });
});

it("a MultiList takes a value that was given before it was mounted", () => {
    const list = new MultiList({ items: named("a", "b") });
    list.update({ value: ["b"] });
    document.body.append(list.mount());
    const checked = [...list.root.querySelectorAll('[aria-checked="true"]')].map((row) => row.textContent);
    expect(checked).toEqual(["b"]);
});

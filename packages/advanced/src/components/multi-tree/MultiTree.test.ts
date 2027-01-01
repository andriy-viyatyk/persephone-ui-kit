// @vitest-environment happy-dom
import { moveItem, type TreeItem } from "@persephone-ui/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MultiTree } from "./MultiTree.js";

const folder = (value: string, ...items: string[]) => ({ value, label: value, hasItems: true, items: items.map((name) => ({ value: name, label: name })) });
const items: TreeItem[] = [folder("a", "a1", "a2", "a3"), folder("b", "b1"), folder("c", "c1", "c2")];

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

class Files extends MultiTree {
    dragged(value: string) {
        return this.draggedWith(this.itemWith(value)!).map((item) => item.value);
    }
}

function show(props: ConstructorParameters<typeof MultiTree>[0] = {}) {
    const onSelectedChange = vi.fn();
    const onChange = vi.fn();
    const tree = new Files({ items, expanded: ["a", "b"], onSelectedChange, onChange, ...props });
    document.body.append(tree.mount());
    const row = (label: string) => [...tree.root.querySelectorAll(".pk-list-item")].find((one) => one.textContent === label)!;
    const send = (label: string, type: string, more: MouseEventInit = {}) => row(label).dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...more }));
    const key = (name: string, more: KeyboardEventInit = {}) =>
        tree.root.querySelector("[role=tree]")!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...more }));
    return { tree, onSelectedChange, onChange, row, key, send, click: (label: string, more?: MouseEventInit) => send(label, "click", more) };
}

describe("MultiTree", () => {
    it("goes to an item with a click, and only selects with Ctrl and Shift", async () => {
        const { tree, click, onChange, row } = show();
        click("a1");
        click("b1", { ctrlKey: true });
        expect(tree.selected).toEqual(["a1", "b1"]);
        expect(onChange).toHaveBeenCalledTimes(1);
        click("a1", { ctrlKey: true });
        expect(tree.selected).toEqual(["b1"]);
        click("a3", { shiftKey: true });
        expect(tree.selected).toEqual(["a1", "a2", "a3"]);
        await vi.waitFor(() => expect(row("a2").getAttribute("aria-selected")).toBe("true"));
        click("b");
        expect(tree.selected).toEqual(["b"]);
        expect(tree.value).toBe("b");
    });

    it("selects with the keyboard", () => {
        const { tree, key } = show({ value: "a1" });
        key("ArrowDown", { shiftKey: true });
        key("ArrowDown", { shiftKey: true });
        expect(tree.selected).toEqual(["a1", "a2", "a3"]);
        key("ArrowUp", { shiftKey: true });
        expect(tree.selected).toEqual(["a1", "a2"]);
        key("ArrowDown");
        key("ArrowDown");
        key(" ");
        expect(tree.selected).toEqual(["a1", "a2", "b"]);
        key("a", { ctrlKey: true });
        expect(tree.selected).toEqual(["a", "a1", "a2", "a3", "b", "b1", "c"]);
    });

    it("keeps the selection for a menu on it, and selects another row first", () => {
        const { tree, send } = show({ selected: ["a1", "a2"] });
        send("a2", "contextmenu", { button: 2 });
        expect(tree.selected).toEqual(["a1", "a2"]);
        send("b1", "contextmenu", { button: 2 });
        expect(tree.selected).toEqual(["b1"]);
    });

    it("clears what is in a branch that is closed", () => {
        const { tree, onSelectedChange } = show({ selected: ["a1", "b1", "later"] });
        tree.collapse("a");
        expect(tree.selected).toEqual(["later", "b1"]);
        expect(onSelectedChange).toHaveBeenLastCalledWith(["later", "b1"], [expect.objectContaining({ value: "b1" })]);
        expect(tree.selectedItems).toHaveLength(1);
    });

    it("follows the page", () => {
        const { tree, onSelectedChange } = show({ selected: ["a1", "a2"] });
        tree.update({ value: "a2" });
        expect(tree.selected).toEqual(["a1", "a2"]);
        tree.update({ value: "c2" });
        expect(tree.selected).toEqual(["c2"]);
        expect(onSelectedChange).not.toHaveBeenCalled();
    });

    it("drags what is selected, without what is in a dragged branch", () => {
        const { tree } = show({ selected: ["b1", "a", "a2"] });
        expect(tree.dragged("b1")).toEqual(["a", "b1"]);
        expect(tree.dragged("c")).toEqual(["c"]);
    });
});

describe("moveItem", () => {
    const [a, b, c] = items as [TreeItem, TreeItem, TreeItem];
    const first = a.items![0]!;
    it("moves several items together", () => {
        const drop = { item: first, items: [first, c], target: b, place: "inside" as const };
        expect(moveItem(items, drop)).toEqual([folder("a", "a2", "a3"), { ...b, items: [...b.items!, first, c] }]);
        expect(moveItem(items, { item: a, items: [a, b], target: c, place: "after" })).toEqual([c, a, b]);
        expect(moveItem(items, { item: a, items: [a, b], target: b, place: "after" })).toBe(items);
    });
});

describe("MultiTree.update", () => {
    it("has the selection of the user as its present one, so the page can put back an old one", () => {
        const selected = ["a1"];
        const { tree, click } = show({ selected });
        click("a2", { ctrlKey: true });
        tree.update({ selected });
        expect(tree.selected).toEqual(["a1"]);
        tree.update({ value: "b1" });
        expect(tree.selected).toEqual(["b1"]);
        tree.update({ selected });
        expect(tree.selected).toEqual(["a1"]);
    });

    it("keeps the selection that the page gives together with another value", () => {
        const selected = ["a1", "a2"];
        const { tree } = show({ selected, value: "a1" });
        tree.update({ selected, value: "b1" });
        expect(tree.selected).toEqual(["a1", "a2"]);
    });

    it("takes a selection that was given before it was mounted", () => {
        const tree = new Files({ items, expanded: ["a"] });
        tree.update({ selected: ["a3"] });
        document.body.append(tree.mount());
        expect(tree.selected).toEqual(["a3"]);
    });

    it("selects the branch of a row “No items” before its menu", async () => {
        const { tree, send, row } = show({ items: [...items, folder("empty")], expanded: ["empty"] });
        await vi.waitFor(() => expect(row("empty")).toBeDefined());
        const note = [...tree.root.querySelectorAll(".pk-list-section")].find((one) => one.textContent === "No items")!;
        send("a", "click");
        note.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 }));
        expect(tree.selected).toEqual(["empty"]);
    });
});

it("a key is for the selected items, or for the outlined one, when the arrows have gone to another", () => {
    const { tree, send } = show({ items, expanded: ["a"] });
    const values = () => tree.keyItems.map(({ value }) => value);
    const press = (key: string) => tree.root.querySelector("[role=tree]")!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    const click = (name: string, ctrlKey = false) => {
        send(name, "pointerdown");
        send(name, "click", { ctrlKey });
    };
    click("a1");
    click("a2", true);
    expect(values()).toEqual(["a1", "a2"]);
    press("ArrowDown");
    expect(values()).toEqual(["a3"]);
    press("ArrowUp");
    expect(values()).toEqual(["a1", "a2"]);
    click("a2", true); // taken out of the selection, and not outlined
    expect(values()).toEqual(["a1"]);
});

it("when the focus comes back, a key isn't for an item that Ctrl and a click have taken out of the selection", () => {
    const { tree, click } = show();
    click("a1");
    click("b1", { ctrlKey: true });
    click("a1", { ctrlKey: true });
    const box = tree.root.querySelector<HTMLElement>("[role=tree]")!;
    vi.spyOn(box, "matches").mockImplementation((selector) => selector === ":focus-visible");
    box.focus();
    expect(tree.keyItems.map(({ value }) => value)).toEqual(["b1"]);
});

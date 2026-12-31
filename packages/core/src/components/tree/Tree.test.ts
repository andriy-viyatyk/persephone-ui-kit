// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Tree, type TreeItem, type TreeProps } from "./Tree.js";

const folder = (value: string, ...items: string[]): TreeItem => ({ value, label: value, hasItems: true, items: items.map((name) => ({ value: name, label: name })) });
const folders = () => [folder("a", "a1", "a2"), folder("b", "b1"), folder("empty")];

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

class Folders extends Tree {
    searches = 0;

    get at(): TreeItem["value"] | undefined {
        return this.shown[this.active]?.value;
    }

    protected override find(words: string[]): TreeItem[] {
        this.searches++;
        return super.find(words);
    }
}

function show(props: TreeProps<TreeItem>) {
    const tree = new Folders(props);
    document.body.append(tree.mount());
    const row = (label: string) => [...tree.root.querySelectorAll<HTMLElement>(".pk-list-item, .pk-list-section")].find((one) => one.textContent === label)!;
    return { tree, row, rows: () => tree["shown"].map(({ label }) => label) };
}

describe("Tree.update", () => {
    it("leaves a branch closed that the user has closed around the selected item", () => {
        const { tree } = show({ items: folders(), value: "a1" });
        expect(tree.expanded).toEqual(["a"]);
        tree.collapse("a");
        tree.update({ items: folders(), value: "a1" });
        expect(tree.expanded).toEqual([]);
        tree.update({ value: "b1" });
        expect(tree.expanded).toEqual(["b"]);
    });

    it("opens the branches around a value whose item comes later", () => {
        const { tree } = show({ items: [folder("b", "b1")], value: "a2" });
        expect(tree.expanded).toEqual([]);
        tree.update({ items: folders() });
        expect(tree.expanded).toEqual(["a"]);
        expect(tree.at).toBe("a2");
    });

    it("goes to a value in a branch that loads its items", async () => {
        const { tree } = show({
            items: [{ value: "a", label: "a", hasItems: true }],
            expanded: ["a"],
            value: "a2",
            loadItems: () => Promise.resolve(folder("a", "a1", "a2").items!),
        });
        expect(tree.at).toBeUndefined();
        await vi.waitFor(() => expect(tree.at).toBe("a2"));
    });

    it("has the open branches of the user as its present ones", () => {
        const expanded = ["a"];
        const { tree } = show({ items: folders(), expanded });
        tree.collapse("a");
        tree.expand("b");
        tree.update({ expanded });
        expect(tree.expanded).toEqual(["a"]);
    });

    it("with all open, a branch that comes later is open too, also when the user has closed one", () => {
        const { tree } = show({ items: folders(), expanded: "all" });
        tree.collapse("a");
        tree.update({ items: [...folders(), folder("c", "c1")] });
        expect(tree.expanded).toEqual(["b", "empty", "c"]);
        tree.update({ expanded: "all" });
        expect(tree.expanded).toEqual(["a", "b", "empty", "c"]);
    });

    it("works out its rows once", () => {
        const { tree } = show({ items: folders() });
        tree.searches = 0;
        tree.update({ items: folders(), value: "a1" });
        expect(tree.searches).toBe(1);
    });
});

it("the row “No items” stands for its branch", async () => {
    const menu = vi.fn(() => []);
    const { tree, row } = show({ items: folders(), expanded: ["empty"], menu });
    await vi.waitFor(() => expect(row("No items")).toBeDefined());
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 });
    let found: TreeItem | undefined;
    tree.root.addEventListener("contextmenu", (one) => (found = tree.itemOf(one)), { once: true });
    row("No items").dispatchEvent(event);
    expect(found?.value).toBe("empty");
    expect(menu).toHaveBeenCalledWith(expect.objectContaining({ value: "empty" }));
});

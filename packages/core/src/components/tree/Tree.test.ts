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

describe("where the keyboard is in a tree", () => {
    const search = (tree: Tree, text: string) => {
        const input = tree.root.querySelector("input")!;
        input.value = text;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        return input;
    };

    it("a search goes to what it has found, and not to the selected folder around it", () => {
        const onOpen = vi.fn();
        const { tree, rows } = show({ items: folders(), value: "a", search: true, onOpen });
        const input = search(tree, "a2");
        expect(rows()).toEqual(["a", "a2"]);
        expect(tree.at).toBe("a2");
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
        expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ value: "a2" }));
        // It is found itself.
        tree.update({ value: "a" });
        search(tree, "a");
        expect(tree.at).toBe("a");
    });

    it("goes to the folder when that is closed around it, by the user or by the page", () => {
        const { tree, row } = show({ items: folders(), expanded: ["a", "b"] });
        row("a2").click();
        tree.collapse("a");
        expect(tree.at).toBe("a");
        tree.expand("a");
        row("a2").click();
        tree.collapseAll();
        expect(tree.at).toBe("a");
        tree.expand("a");
        row("a2").click();
        tree.update({ expanded: ["b"] });
        expect(tree.at).toBe("a");
    });

    it("stays at the place of a file that is gone", () => {
        const { tree, row } = show({ items: folders(), expanded: ["a", "b"] });
        row("a1").click();
        tree.update({ items: [folder("a", "a2"), folder("b", "b1")] });
        expect(tree.at).toBe("a2");
        tree.update({ items: [folder("a"), folder("b", "b1")] });
        expect(tree.at).toBe("b");
    });
});

describe("a value that comes twice", () => {
    it("is shown once, and the rest of the tree with it", () => {
        const error = vi.spyOn(console, "error").mockImplementation(() => {});
        const items = [folder("a", "a1", "a2"), folder("b", "a1", "b1"), folder("a", "c1")];
        const { tree, row, rows } = show({ items, expanded: "all" });
        expect(rows()).toEqual(["a", "a1", "a2", "b", "b1"]);
        expect(row("b1").getAttribute("aria-setsize")).toBe("1");
        tree.update({ items: [...items] });
        expect(error.mock.calls.map(([text]) => text.match(/"(.*)"/)[1])).toEqual(["a1", "a"]);
    });

    it("an item in itself has an end", () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const item: TreeItem = { value: "a", label: "a" };
        item.items = [item, { value: "b", label: "b" }];
        expect(show({ items: [item], expanded: "all" }).rows()).toEqual(["a", "b"]);
    });
});

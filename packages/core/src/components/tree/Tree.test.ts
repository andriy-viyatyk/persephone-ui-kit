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

/** The page has the items, as `say` puts them. */
function showLoading(props: Partial<TreeProps<TreeItem>> = {}) {
    const loadItems = vi.fn((_branch: TreeItem): void => {});
    const branch = (more: Partial<TreeItem> = {}): TreeItem => ({ value: "a", label: "a", hasItems: true, ...more });
    const shown = show({ items: [branch()], loadItems, ...props });
    const say = (more?: Partial<TreeItem>) => shown.tree.update({ items: [branch(more)] });
    /** The rows are drawn in the next frame. */
    const isBusy = (expected: boolean) => vi.waitFor(() => expect(shown.row("a").getAttribute("aria-busy") === "true").toBe(expected));
    const asked = async () => {
        await new Promise((done) => setTimeout(done));
        return loadItems.mock.calls.length;
    };
    return { ...shown, branch, say, isBusy, asked, loadItems };
}
const inner = [{ value: "a1", label: "a1" }];

describe("a page that loads the items itself", () => {
    it("is asked once, and says how it goes", async () => {
        const { tree, rows, say, isBusy, asked } = showLoading();
        tree.expand("a");
        await isBusy(true);
        expect(await asked()).toBe(1);
        await isBusy(true);
        say({ loading: true });
        await isBusy(true);
        expect(rows()).toEqual(["a"]);
        say({ items: inner });
        await isBusy(false);
        expect(rows()).toEqual(["a", "a1"]);
        expect(await asked()).toBe(1);
    });

    it("may answer at once, and the rows are worked out once for each answer", async () => {
        const { tree, rows, say, asked, loadItems } = showLoading();
        loadItems.mockImplementation(() => say({ loading: true }));
        tree.searches = 0;
        tree.expand("a");
        expect(await asked()).toBe(1);
        say({ items: inner });
        expect(tree.searches).toBe(3); // it is opened, being loaded, loaded
        expect(rows()).toEqual(["a", "a1"]);
    });

    it("is asked again when it gives its items and says nothing about the branch, also in a search", async () => {
        const { tree, say, asked } = showLoading({ search: true, items: [{ value: "a", label: "a", hasItems: true }] });
        const input = tree.root.querySelector("input")!;
        input.value = "a";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        tree.expand("a");
        expect(await asked()).toBe(1);
        say({ loading: true });
        say(); // what was being loaded was dropped
        expect(await asked()).toBe(2);
        say({ items: inner });
        expect(tree.expanded).toEqual([]);
        expect(await asked()).toBe(2);
    });

    it("isn't asked for what it brings at the same moment, nor after the end", async () => {
        const { tree, say, asked } = showLoading({ expanded: ["a"] });
        say({ items: inner });
        expect(await asked()).toBe(0);
        say();
        tree.dispose();
        expect(await asked()).toBe(0);
    });

    it("says why it couldn't, and is asked again by the button", async () => {
        const { tree, row, rows, say, isBusy, asked } = showLoading();
        tree.expand("a");
        await asked();
        say({ error: "Access denied" });
        expect(rows()).toEqual(["a", "Couldn't be loaded"]);
        await isBusy(false);
        await vi.waitFor(() => tree.root.querySelector<HTMLElement>("[data-name=try-again]")!.click());
        expect(await asked()).toBe(2);
        await isBusy(true);
        expect(rows()).toEqual(["a"]);
        say({ loading: true });
        say({ error: "Access denied" });
        expect(rows()).toEqual(["a", "Couldn't be loaded"]);
        expect(row("a")).toBeDefined();
    });

    it("is asked again when the branch is opened again after an error", async () => {
        const { tree, rows, say, asked } = showLoading();
        tree.expand("a");
        await asked();
        say({ error: "" });
        expect(rows()).toEqual(["a", "Couldn't be loaded"]);
        tree.collapse("a");
        expect(await asked()).toBe(1);
        tree.expand("a");
        expect(await asked()).toBe(2);
    });

    it("keeps the old items below the error", async () => {
        const { tree, rows, say, isBusy, asked } = showLoading({ expanded: ["a"] });
        await asked();
        say({ items: inner, loading: true });
        await isBusy(true);
        expect(rows()).toEqual(["a", "a1"]);
        say({ items: inner, error: "Access denied" });
        expect(rows()).toEqual(["a", "Couldn't be loaded", "a1"]);
        tree.collapse("a");
        tree.expand("a");
        expect(await asked()).toBe(1); // there is something to see, and the button
        say({ items: [], loading: true });
        expect(rows()).toEqual(["a", "No items"]);
    });

    it("needs no loadItems when it loads by itself", async () => {
        const { rows, say, isBusy } = showLoading({ loadItems: undefined, expanded: ["a"] });
        expect(rows()).toEqual(["a", "No items"]);
        say({ loading: true });
        expect(rows()).toEqual(["a"]);
        await isBusy(true);
    });
});

describe("Tree.loadItems", () => {
    it("keeps the old items when they can't be loaded again", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const loadItems = vi.fn(() => Promise.resolve(inner));
        const { tree, rows } = show({ items: [{ value: "a", label: "a", hasItems: true }], expanded: ["a"], loadItems });
        await vi.waitFor(() => expect(rows()).toEqual(["a", "a1"]));
        loadItems.mockImplementation(() => Promise.reject(new Error("no")));
        tree.reload("a");
        await vi.waitFor(() => expect(rows()).toEqual(["a", "Couldn't be loaded", "a1"]));
        loadItems.mockImplementation(() => Promise.resolve(inner));
        tree.reload("a");
        await vi.waitFor(() => expect(rows()).toEqual(["a", "a1"]));
    });

    it("loads again what is changed while an older answer is on its way", async () => {
        const answers: ((names: string[]) => void)[] = [];
        const { tree, rows } = show({
            items: [{ value: "a", label: "a", hasItems: true }],
            expanded: ["a"],
            loadItems: () => new Promise((done) => answers.push((names) => done(names.map((name) => ({ value: name, label: name }))))),
        });
        await vi.waitFor(() => expect(answers).toHaveLength(1));
        tree.reload("a");
        await vi.waitFor(() => expect(answers).toHaveLength(2));
        answers[1]!(["a1", "a2"]);
        await vi.waitFor(() => expect(rows()).toEqual(["a", "a1", "a2"]));
        answers[0]!(["a1"]);
        await new Promise((done) => setTimeout(done));
        expect(rows()).toEqual(["a", "a1", "a2"]);
    });

    it("is asked once by a rejection without a reason", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const loadItems = vi.fn(() => Promise.reject());
        const { rows } = show({ items: [{ value: "a", label: "a", hasItems: true }], expanded: ["a"], loadItems });
        await vi.waitFor(() => expect(rows()).toEqual(["a", "Couldn't be loaded"]));
        expect(loadItems).toHaveBeenCalledTimes(1);
    });

    it("goes on when the page gives the same branches meanwhile, and isn't called for a heading", async () => {
        const items = (): TreeItem[] => [{ value: "h", label: "h", section: true }, { value: "a", label: "a", hasItems: true }];
        const loadItems = vi.fn((_branch: TreeItem) => Promise.resolve(inner));
        const { tree, rows } = show({ items: items(), expanded: ["a"], loadItems });
        tree.update({ items: items() });
        await vi.waitFor(() => expect(rows()).toEqual(["h", "a", "a1"]));
        expect(loadItems.mock.calls.map(([{ value }]) => value)).toEqual(["a"]);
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
        const onOpenItem = vi.fn();
        const { tree, rows } = show({ items: folders(), value: "a", search: true, onOpenItem });
        const input = search(tree, "a2");
        expect(rows()).toEqual(["a", "a2"]);
        expect(tree.at).toBe("a2");
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
        expect(onOpenItem).toHaveBeenCalledWith(expect.objectContaining({ value: "a2" }));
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

it("the keyboard is outlined at the next file when one is gone, but not at a folder that the mouse closes", () => {
    const { tree, row } = show({ items: folders(), expanded: ["a"] });
    const click = (name: string) => {
        row(name).dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        row(name).click();
    };
    tree.focus();
    click("a1");
    tree.collapse("a");
    expect([tree.at, tree.keyItem]).toEqual(["a", undefined]);
    tree.expand("a");
    click("a1");
    tree.update({ items: [folder("a", "a2")] });
    expect(tree.keyItem?.value).toBe("a2");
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

describe("a branch that stays open", () => {
    class Roots extends Tree {
        protected override staysOpen(branch: TreeItem): boolean {
            return branch.value.toString().startsWith("root");
        }
    }
    /** What stands before the icon: an arrow, its empty place, or nothing. */
    const arrows = (items: TreeItem[]) => {
        const tree = new Roots({ label: "x", items });
        document.body.append(tree.mount());
        const row = tree.root.querySelector(".pk-list-item")!;
        return row.querySelector<HTMLElement>(".pk-list-arrow")?.dataset.shows;
    };

    it("has no place for an arrow when it holds all others", () => {
        expect(arrows([folder("root", "a")])).toBeUndefined();
        expect(arrows([folder("root", "a"), folder("root2", "b")])).toBeUndefined();
    });
    it("has it empty beside others, so that the icons are in line", () => {
        expect(arrows([folder("root", "a"), folder("b", "b1")])).toBe("nothing");
        expect(arrows([folder("root", "a"), { value: "file", label: "file" }])).toBe("nothing");
    });
});

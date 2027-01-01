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

describe("The label of a row", () => {
    it("is one line, also when the text has many", () => {
        const { row } = show({ items: [{ value: 1, label: "First line\r\n\n  - second\n" }, { value: 2, label: "two  spaces" }] });
        expect(row("First line - second")).toBeDefined();
        expect(row("two  spaces")).toBeDefined();
    });
});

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

describe("where the keyboard is", () => {
    it("stays at the place of an item that is gone or has another value", () => {
        const { list, press } = show({ items: named("a", "b", "c", "d") });
        for (const _ of "abc") press("ArrowDown");
        list.update({ items: named("a", "b", "c2", "d") });
        expect(list.at).toBe("c2");
        list.update({ items: named("a", "b", "d") });
        expect(list.at).toBe("d");
        list.update({ items: named("a", "b") });
        expect(list.at).toBe("b");
        press("ArrowUp");
        expect(list.at).toBe("a");
    });

    it("goes by the rows around it when there are others above too, and past what can't be chosen", () => {
        const { list, press } = show({ items: named("a", "b", "c") });
        press("End");
        list.update({ items: [...named("x", "y", "a", "b"), { value: "s", label: "s", section: true }, ...named("d")] });
        expect(list.at).toBe("d");
        press("Home");
        list.update({ items: named("y", "a") });
        expect(list.at).toBe("y");
    });

    it("begins anew when all items are others, and goes on when the list was only empty for a moment", () => {
        const { list, press } = show({ items: named("a", "b", "c") });
        press("End");
        list.update({ items: [] });
        list.update({ items: named("a", "b", "c") });
        expect(list.at).toBe("c");
        list.update({ items: named("x", "y") });
        expect(list.at).toBeUndefined();
    });

    it("doesn't touch what is selected", () => {
        const onChange = vi.fn();
        const { list, row } = show({ items: named("a", "b", "c"), onChange });
        row("b")!.click();
        list.update({ items: named("a", "c") });
        expect(list.at).toBe("c");
        expect(list.value).toBe("b");
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("is seen at the next item, when the one that was clicked is gone: Enter is for that now", () => {
        const onOpenItem = vi.fn();
        const { list, press, row } = show({ items: named("a", "b", "c"), onOpenItem });
        list.focus();
        row("b")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        row("b")!.click();
        list.update({ items: named("a", "b", "c", "d") });
        expect(list.keyItem).toBeUndefined();
        list.update({ items: named("a", "c", "d"), value: null });
        expect(list.keyItem?.value).toBe("c");
        press("Enter");
        expect(onOpenItem).toHaveBeenCalledWith(expect.objectContaining({ value: "c" }));
    });

    it("isn't outlined there while the focus is elsewhere", () => {
        const { list, row } = show({ items: named("a", "b", "c") });
        row("b")!.click();
        (document.activeElement as HTMLElement).blur();
        list.update({ items: named("a", "c") });
        expect(list.at).toBe("c");
        expect(list.keyItem).toBeUndefined();
    });

    describe("when the focus comes back", () => {
        const comesBack = (list: MultiList) => {
            const box = list.root.querySelector<HTMLElement>("[role=listbox]")!;
            vi.spyOn(box, "matches").mockImplementation((selector) => selector === ":focus-visible");
            box.focus();
            return list.keyItem?.value;
        };
        const show = () => {
            const list = new MultiList({ items: named("a", "b", "c", "d"), value: ["a", "c", "d"] });
            document.body.append(list.mount());
            const click = (label: string) => [...list.root.querySelectorAll<HTMLElement>(".pk-list-item")].find((one) => one.textContent === label)!.click();
            return { list, click };
        };

        it("is at a selected item, and not at the one that a click has taken out", () => {
            const { list, click } = show();
            click("a");
            expect(list.value).toEqual(["c", "d"]);
            expect(comesBack(list)).toBe("c");
        });

        it("stays where a key has gone, and where a click was when nothing is selected", () => {
            const { list, click } = show();
            click("a");
            list.root.querySelector("[role=listbox]")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
            expect(comesBack(list)).toBe("b");
            const other = show();
            for (const name of ["d", "c", "a"]) other.click(name);
            expect(comesBack(other.list)).toBe("a");
        });
    });

    it("keyItem is the outlined one: after a key, not after a click", () => {
        const { list, press, row } = show({ items: named("a", "b") });
        expect(list.keyItem).toBeUndefined();
        press("ArrowDown");
        press("ArrowDown");
        expect(list.keyItem?.value).toBe("b");
        row("a")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        row("a")!.click();
        expect(list.at).toBe("a");
        expect(list.keyItem).toBeUndefined();
    });
});

describe("the focus", () => {
    const withButtons = (...names: string[]): ListItem[] =>
        named(...names).map((item) => ({ ...item, trailing: () => Object.assign(document.createElement("button"), { textContent: "x" }) }));

    it("goes to the list when a button in a row gets it, or stays in the search", () => {
        const { list } = show({ items: withButtons("a", "b"), search: true });
        const box = list.root.querySelector("[role=listbox]");
        const search = list.root.querySelector("input")!;
        const button = list.root.querySelector<HTMLElement>(".pk-list-trailing button")!;
        button.focus();
        expect(document.activeElement).toBe(box);
        search.focus();
        button.focus();
        expect(document.activeElement).toBe(search);
    });

    it("stays while the list is empty or loading, when Tab leaves it out", () => {
        const { list } = show({ items: named("a") });
        const box = list.root.querySelector<HTMLElement>("[role=listbox]")!;
        box.focus();
        for (const without of [{ items: [] }, { loading: true }]) {
            list.update(without);
            expect(box.tabIndex).toBe(-1);
            expect(document.activeElement).toBe(box);
            list.update({ items: named("a"), loading: false });
            expect(box.tabIndex).toBe(0);
        }
    });
});

it("keeps the element that a function returns each time in the row of its item", async () => {
    const button = document.createElement("button");
    const board: ListItem = { value: "board", label: "board", trailing: () => button };
    const { list } = show({ items: [] });
    const others = named(..."abcdefgh");
    // Its row element is out of use, gets another item and comes back in all orders that the engine has.
    for (let step = 0; step < 60; step++) {
        const items = others.slice(0, (step * 7) % 9);
        if (step % 5 > 0) items.splice((step * 5) % (items.length + 1), 0, board);
        list.update({ items });
        await vi.waitFor(() => expect(list.root.querySelectorAll(".pk-list-item")).toHaveLength(items.length), { interval: 5 });
        const row = [...list.root.querySelectorAll(".pk-list-item")].find((one) => one.textContent === "board");
        expect(row?.contains(button) ?? false).toBe(items.includes(board));
    }
});

it("a drag has no text of its own, and has what the page gives", () => {
    const start = (onDragStart?: ListProps<ListItem>["onDragStart"]) => {
        const { row } = show({ items: named("a"), draggable: true, onDragStart });
        const event = new DragEvent("dragstart", { bubbles: true, cancelable: true });
        Object.defineProperty(event, "dataTransfer", { value: new DataTransfer() });
        row("a")!.dispatchEvent(event);
        document.dispatchEvent(new PointerEvent("pointermove"));
        document.body.replaceChildren();
        return event.dataTransfer!.getData("text/plain");
    };
    expect(start()).toBe("");
    expect(start((item, event) => event.dataTransfer!.setData("text/plain", item.label))).toBe("a");
});

it("a row has the name of its item, and loses it with another item", () => {
    const { list, row } = show({ items: [{ value: "a", label: "a", name: "first" }, { value: "b", label: "b" }] });
    expect(row("a")!.dataset.name).toBe("first");
    list.update({ items: [{ value: "a", label: "a" }] });
    expect(row("a")!.dataset.name).toBeUndefined();
});

it("with maxRows: Infinity it is as high as its rows", () => {
    const { list } = show({ items: named("a", "b"), maxRows: Infinity });
    expect(list.root.querySelector<HTMLElement>(".pk-list-rows")!.style.maxHeight).toBe("none");
    expect(list.root.hasAttribute("data-grows")).toBe(true);
    list.update({ maxRows: 2 });
    expect(list.root.querySelector<HTMLElement>(".pk-list-rows")!.style.maxHeight).toBe("56px");
});

describe("what a screen reader says for a row", () => {
    const by = (row: HTMLElement, attribute: string) => row.ownerDocument.getElementById(row.getAttribute(attribute) ?? "")?.textContent;
    const buttons = () => {
        const element = document.createElement("span");
        element.innerHTML = "<button>Edit</button><button>Delete</button>";
        return element;
    };

    it.each([(props: { items: ListItem[] }) => new List(props), (props: { items: ListItem[] }) => new MultiList(props)])("is its label, then a text at its end, and not its buttons", (make) => {
        const icon = document.createElement("i");
        icon.textContent = "*";
        const items = [
            { value: "group", label: "Group", section: true, trailing: "2" },
            { value: "a", label: "Mail", icon, trailing: "12" },
            { value: "b", label: "Notes", trailing: buttons },
            { value: "c", label: "Trash" },
        ];
        const list = make({ items });
        document.body.append(list.mount());
        const [group, mail, notes, trash] = [...list.root.querySelectorAll<HTMLElement>(".pk-list-section, .pk-list-item")];
        expect([mail, notes, trash].map((row) => by(row!, "aria-labelledby"))).toEqual(["Mail", "Notes", "Trash"]);
        expect(by(mail!, "aria-describedby")).toBe("12");
        for (const row of [notes, trash, group]) expect(row!.hasAttribute("aria-describedby")).toBe(false);
        expect(group!.hasAttribute("aria-labelledby")).toBe(false);
    });

    it("follows when a row gets another item", async () => {
        const { list } = show({ items: [{ value: "a", label: "Mail", trailing: "12" }] });
        list.update({ items: [{ value: "a", label: "Post", trailing: buttons }] });
        const post = list.root.querySelector<HTMLElement>(".pk-list-item")!;
        await vi.waitFor(() => expect(by(post, "aria-labelledby")).toBe("Post"));
        expect(post.hasAttribute("aria-describedby")).toBe(false);
    });
});

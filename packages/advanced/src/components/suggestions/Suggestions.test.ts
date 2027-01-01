// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Suggestions, type SuggestionsProps } from "./Suggestions.js";

const items = () => ["harbour", "airport", "old harbour"].map((name) => ({ value: name, label: name }));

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

function show(props: Partial<SuggestionsProps> = {}) {
    const input = document.createElement("input");
    document.body.append(input);
    input.focus();
    const suggestions = new Suggestions({ input, items: items(), ...props });
    const press = (key: string) => {
        const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
        input.dispatchEvent(event);
        return event;
    };
    const type = (text: string) => {
        input.value = text;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        suggestions.open();
    };
    // The rows are drawn a moment later.
    const list = () => suggestions["list"];
    const rows = () => list()?.["shown"].map(({ label }) => label);
    const active = () => list()?.["shown"][list()!["active"]]?.label;
    return { suggestions, input, press, type, rows, active };
}

test("what is typed is searched, and nothing found closes it", () => {
    const { suggestions, type, rows } = show();
    suggestions.open();
    expect(rows()).toEqual(["harbour", "airport", "old harbour"]);
    type("harb");
    expect(rows()).toEqual(["harbour", "old harbour"]);
    type("harbx");
    expect(suggestions.isOpen).toBe(false);
    type("air");
    expect(rows()).toEqual(["airport"]);
});

test("words of the page take the place of those in the input", () => {
    const { suggestions, input, rows } = show({ words: () => [] });
    input.value = "https://example.org/";
    suggestions.open();
    expect(rows()).toHaveLength(3);
});

test("Enter is for the field, until the user goes to an item, and again when arrow up has left the first one", () => {
    const onPick = vi.fn();
    const { suggestions, press, active } = show({ onPick });
    suggestions.open();
    expect(suggestions.isAtItem).toBe(false);
    press("ArrowDown");
    press("ArrowDown");
    expect(active()).toBe("airport");
    press("ArrowUp");
    expect(active()).toBe("harbour");
    press("ArrowUp");
    expect([suggestions.isAtItem, active()]).toEqual([false, undefined]);
    press("Enter");
    expect(onPick).not.toHaveBeenCalled();
    press("ArrowDown");
    press("Enter");
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ value: "harbour" }));
    expect(suggestions.isOpen).toBe(true); // the page says what comes next
});

test("a key of the page that is handled already does nothing in the list", () => {
    const onPick = vi.fn();
    const { suggestions, press, input } = show({ onPick });
    input.addEventListener("keydown", (event) => event.preventDefault());
    suggestions.open();
    press("ArrowDown");
    expect(suggestions.isAtItem).toBe(false);
});

test("takesFirst: Enter takes the first one that is found, and “Nothing found” stands there", () => {
    const onPick = vi.fn();
    const { suggestions, press, type } = show({ onPick, takesFirst: true });
    type("old");
    press("Enter");
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ value: "old harbour" }));
    type("xyz");
    expect(suggestions.isOpen).toBe(true);
    press("ArrowUp");
    expect(suggestions.root.textContent).toContain("Nothing found");
});

test("the item that is in the field already is marked, and the first arrow goes on from it", () => {
    const { suggestions, active } = show({ value: "airport" });
    suggestions.open();
    expect(suggestions.root.querySelector("[aria-selected=true]")?.textContent).toBe("airport");
    expect(suggestions.isAtItem).toBe(false);
    expect(suggestions.goToValue()).toBe(true);
    expect(active()).toBe("airport");
    expect(suggestions.goToValue()).toBe(false);
});

test("other items are shown at once; without any it closes, and doesn't open", () => {
    const reasons: string[] = [];
    const { suggestions, rows } = show({ onClose: (reason) => reasons.push(reason) });
    suggestions.open();
    suggestions.update({ items: items().slice(1) });
    expect(rows()).toEqual(["airport", "old harbour"]);
    suggestions.update({ items: [] });
    expect(suggestions.isOpen).toBe(false);
    suggestions.open();
    expect(suggestions.isOpen).toBe(false);
    expect(reasons).toEqual(["page"]);
});

describe("header", () => {
    const header = (text: string) => Object.assign(document.createElement("header"), { textContent: text });

    test("it stands above the items, each time, and can change", () => {
        const { suggestions } = show({ header: header("Recent") });
        const parts = () => [...suggestions.root.children].map((part) => (part.localName === "header" ? part.textContent : part.className));
        suggestions.open();
        expect(parts()).toEqual(["Recent", "pk-list"]);
        suggestions.close();
        suggestions.open();
        expect(parts()).toEqual(["Recent", "pk-list"]);
        suggestions.update({ header: header("Found") });
        expect(parts()).toEqual(["Found", "pk-list"]);
        suggestions.update({ header: undefined });
        expect(parts()).toEqual(["pk-list"]);
    });

    test("a press on it leaves the focus in the input", () => {
        const { suggestions } = show({ header: header("Recent") });
        suggestions.open();
        const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
        suggestions.root.querySelector("header")!.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
    });
});

test("it closes when the input loses the focus, with Escape, and at its end", () => {
    const reasons: string[] = [];
    const { suggestions, input, press } = show({ onClose: (reason) => reasons.push(reason) });
    suggestions.open();
    input.blur();
    expect(suggestions.isOpen).toBe(false);
    input.focus();
    suggestions.open();
    press("Escape");
    expect(suggestions.isOpen).toBe(false);
    suggestions.open();
    suggestions.dispose();
    expect(reasons).toEqual(["user", "user", "dispose"]);
    suggestions.open();
    expect(suggestions.isOpen).toBe(false);
});

test("a screen reader knows whether there are suggestions, and whether they are open", () => {
    const { suggestions, input } = show();
    const state = () => [input.getAttribute("role"), input.getAttribute("aria-expanded")];
    expect(state()).toEqual(["combobox", "false"]);
    suggestions.open();
    expect(state()).toEqual(["combobox", "true"]);
    suggestions.update({ items: undefined });
    expect(state()).toEqual([null, null]);
    suggestions.update({ items: items() });
    suggestions.dispose();
    expect(state()).toEqual([null, null]);
});

test("Enter goes on to the form around it while the user is at no item, and not when it takes one", () => {
    const { suggestions, press, type } = show();
    suggestions.open();
    expect(press("Enter").defaultPrevented).toBe(false);
    press("ArrowDown");
    expect(press("Enter").defaultPrevented).toBe(true);
    suggestions.update({ takesFirst: true });
    type("harbx");
    expect(suggestions.isOpen).toBe(true);
    expect(press("Enter").defaultPrevented).toBe(true); // “Nothing found”: there is nothing to send
});

test("the user is at no item any more when theirs is gone, and stays at one that is still there", () => {
    const onPick = vi.fn();
    const { suggestions, press, active } = show({ onPick });
    suggestions.open();
    press("ArrowDown");
    press("ArrowDown");
    suggestions.update({ items: items().slice(1) });
    expect(active()).toBe("airport");
    suggestions.update({ items: items().slice(2) });
    expect(suggestions.isAtItem).toBe(false);
    press("Enter");
    expect(onPick).not.toHaveBeenCalled();
});

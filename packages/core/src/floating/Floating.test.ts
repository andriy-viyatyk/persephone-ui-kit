// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Dialog } from "../components/dialog/Dialog.js";
import { List } from "../components/list/List.js";
import type { ListItem } from "../components/list/ListBase.js";
import { Menu } from "../components/menu/Menu.js";
import { Popover, type PopoverProps } from "../components/popover/Popover.js";
import type { CloseReason } from "./Floating.js";

/** Without a layout nothing has a place, and an anchor without one counts as hidden. */
const hidden = new Set<Element>();
/** What a test has opened. */
const opened: { dispose(): void }[] = [];

beforeEach(() => {
    vi.spyOn(Element.prototype, "getClientRects").mockImplementation(function (this: Element) {
        return (this.isConnected && !hidden.has(this) ? [{}] : []) as unknown as DOMRectList;
    });
});

afterEach(() => {
    for (const one of opened.splice(0).reverse()) one.dispose();
    hidden.clear();
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

function add<K extends keyof HTMLElementTagNameMap>(tag: K, to: Element = document.body): HTMLElementTagNameMap[K] {
    const element = document.createElement(tag);
    to.append(element);
    return element;
}

function press(target: Element): void {
    target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
}

function key(name: string, target: Element = document.activeElement ?? document.body): boolean {
    return target.dispatchEvent(new KeyboardEvent("keydown", { key: name, code: name, bubbles: true, cancelable: true }));
}

const nextFrame = (): Promise<unknown> => new Promise((done) => requestAnimationFrame(done));

function popover(props: Partial<PopoverProps> = {}): Popover {
    const one = new Popover({ content: document.createElement("div"), ...props });
    opened.push(one);
    return one;
}

function dialog(props: Partial<ConstructorParameters<typeof Dialog>[0]> = {}): Dialog {
    const one = new Dialog({ title: "Stations", ...props });
    opened.push(one);
    return one;
}

test("what is disposed doesn't open", () => {
    const button = document.createElement("button");
    document.body.append(button);
    const popover = new Popover({ button, content: document.createElement("div") });
    const menu = new Menu({ button, items: [{ label: "Copy" }] });
    const dialog = new Dialog({ title: "Stations" });
    for (const one of [popover, menu, dialog]) {
        one.dispose();
        one.open();
        expect(one.isOpen).toBe(false);
        expect(one.root.isConnected).toBe(false);
    }
});

test("an open menu asks its function again with refresh", () => {
    const button = document.createElement("button");
    document.body.append(button);
    let label = "Mute";
    const menu = new Menu({ button, items: () => [{ label }] });
    menu.refresh();
    expect(menu.root.isConnected).toBe(false);
    menu.open();
    label = "Unmute";
    menu.refresh();
    expect(menu.root.querySelector("[role^=menuitem]")!.textContent).toContain("Unmute");
    menu.dispose();
});

describe("why it was closed", () => {
    function open(props: Partial<PopoverProps> = {}) {
        const button = add("button");
        const reasons: CloseReason[] = [];
        const one = popover({ button, onClose: (reason) => reasons.push(reason), ...props });
        one.open();
        return { button, reasons, one };
    }

    test.each<[string, CloseReason, (of: ReturnType<typeof open>) => unknown]>([
        ["Escape", "user", () => key("Escape")],
        ["its button", "user", ({ button }) => button.click()],
        ["a press somewhere else", "user", () => press(add("p"))],
        ["Tab", "user", () => key("Tab")],
        ["close()", "page", ({ one }) => one.close()],
        ["toggle()", "page", ({ one }) => one.toggle()],
        ["dispose()", "dispose", ({ one }) => one.dispose()],
        ["its button is removed", "anchor", ({ button }) => (button.remove(), nextFrame())],
        ["its button is hidden", "anchor", ({ button }) => (hidden.add(button), nextFrame())],
    ])("%s: %s", async (_, reason, close) => {
        const now = open();
        await close(now);
        expect(now.reasons).toEqual([reason]);
        expect(now.one.isOpen).toBe(false);
    });

    test("what it was opened from is closed by the page: its own page hasn't closed it", () => {
        const below = open();
        const above = open({ button: add("button", below.one.root) });
        below.one.close();
        expect(below.reasons).toEqual(["page"]);
        expect(above.reasons).toEqual(["anchor"]);
    });

    test("an item of a menu is chosen", () => {
        const reasons: CloseReason[] = [];
        const menu = new Menu({ items: [{ label: "Copy" }], onClose: (reason) => reasons.push(reason) });
        opened.push(menu);
        menu.open(add("button"));
        menu.root.querySelector<HTMLElement>(".pk-menu-item")!.click();
        expect(reasons).toEqual(["user"]);
    });
});

describe("a part of the page it belongs to", () => {
    test("closes it at a point and at an anchor that is a function", async () => {
        const page = add("section");
        const cell = add("div", page);
        for (const at of [{ x: 10, y: 10 }, () => (cell.getClientRects().length > 0 ? cell : undefined)]) {
            hidden.clear();
            const one = popover({ within: page });
            one.open(at);
            hidden.add(cell); // scrolled out of view: it stays
            await nextFrame();
            expect(one.isOpen).toBe(true);
            hidden.add(page);
            await nextFrame();
            expect(one.isOpen).toBe(false);
        }
    });

    test("says which dialog it is in", () => {
        const below = add("section");
        dialog().open();
        const one = popover({ within: below });
        one.open({ x: 10, y: 10 });
        expect(one.root.parentElement).toBe(document.body);
    });
});

describe("the focus", () => {
    test("moves on when the field below which something is open loses it", () => {
        const field = add("input");
        const next = add("input");
        field.focus();
        const one = popover({ takesFocus: false });
        one.open(field);
        const focused = vi.spyOn(field, "focus");
        // While it moves, nothing has it.
        field.addEventListener("blur", () => {
            vi.spyOn(document, "activeElement", "get").mockReturnValueOnce(document.body);
            one.dispose();
        });
        next.focus();
        expect(one.isOpen).toBe(false);
        expect(focused).not.toHaveBeenCalled();
    });

    test("comes back when what had it in the popover is removed", () => {
        const button = add("button");
        button.focus();
        const content = document.createElement("div");
        const inner = add("button", content);
        const one = popover({ button, content });
        one.open();
        inner.focus();
        inner.blur(); // happy-dom doesn't do it when it is removed
        inner.remove();
        expect(document.activeElement).toBe(document.body);
        one.close();
        expect(document.activeElement).toBe(button);
    });

    test("isn't lost when a dialog closes before the one above it", () => {
        const field = add("input");
        field.focus();
        const inner = document.createElement("input");
        const lower = dialog({ content: inner });
        lower.open();
        expect(document.activeElement).toBe(inner);
        const upper = dialog();
        upper.open();
        lower.close();
        upper.root.focus(); // where it still is in a browser: what is behind a modal dialog can't take it
        upper.close();
        expect(document.activeElement).toBe(field);
    });

    test("isn't lost when a popover closes below a dialog that was opened from it", () => {
        const button = add("button");
        button.focus();
        const content = document.createElement("div");
        const inner = add("button", content);
        const one = popover({ button, content });
        one.open();
        inner.focus();
        const upper = dialog();
        upper.open();
        one.close();
        expect(upper.isOpen).toBe(true);
        upper.close();
        expect(document.activeElement).toBe(button);
    });
});

describe("the focus after a press", () => {
    /** As in a browser: the event first, then the focus goes to what was pressed, or to nothing. */
    function pressAndFocus(target: HTMLElement): void {
        press(target);
        if (target.hasAttribute("tabindex") || target.tabIndex >= 0) target.focus();
        else (document.activeElement as HTMLElement | null)?.blur();
    }

    const places: Record<string, () => HTMLElement> = {
        "a field": () => add("input"),
        "an editor with an EditContext": () => Object.assign(add("div"), { tabIndex: 0, editContext: {} }),
        "a grid": () => Object.assign(add("div"), { tabIndex: 0 }),
        "what scrolls in a grid": () => Object.assign(add("div", places["a grid"]!()), { tabIndex: -1 }),
    };

    test.each(Object.keys(places))("on the button, twice: it is in %s again", (name) => {
        const before = places[name]!();
        const button = add("button");
        const one = popover({ button });
        before.focus();
        pressAndFocus(button);
        button.dispatchEvent(new MouseEvent("click", { detail: 1 }));
        expect(document.activeElement).toBe(one.root);
        pressAndFocus(button);
        button.dispatchEvent(new MouseEvent("click", { detail: 1 }));
        expect(one.isOpen).toBe(false);
        expect(document.activeElement).toBe(before);
    });

    test("on a button: another button that had it doesn't get it back", () => {
        add("button").focus();
        const button = add("button");
        const one = popover({ button });
        pressAndFocus(button);
        button.dispatchEvent(new MouseEvent("click", { detail: 1 }));
        one.cancel();
        expect(document.activeElement).toBe(button);
    });

    test("into the field that it stands at: it stays there", () => {
        const before = add("input");
        const field = add("input");
        const one = popover();
        before.focus();
        one.open(field);
        pressAndFocus(field);
        expect(one.isOpen).toBe(true);
        one.close();
        expect(document.activeElement).toBe(field);
    });

    test.each(Object.keys(places))("into %s, while the user was writing elsewhere: it stays there after a menu, also for what the menu does", (name) => {
        const before = add("input");
        const now = places[name]!();
        before.focus();
        pressAndFocus(now);
        const focused: (Element | null)[] = [];
        const menu = new Menu({ items: [{ label: "Paste", onClick: () => focused.push(document.activeElement) }] });
        opened.push(menu);
        menu.open({ x: 10, y: 10 });
        menu.root.querySelector<HTMLElement>(".pk-menu-item")!.click();
        expect(focused).toEqual([now]);
        const later = dialog();
        later.open();
        later.close();
        expect(document.activeElement).toBe(now);
    });

    test("into a field that is the button of a popover: it stays there", () => {
        const field = add("input");
        const one = popover({ button: field });
        add("input").focus();
        pressAndFocus(field);
        field.click();
        expect(one.isOpen).toBe(true);
        one.cancel();
        expect(document.activeElement).toBe(field);
    });

    test("somewhere else: it goes back, unless what is pressed takes it", () => {
        const field = add("input");
        const next = add("input");
        const button = add("button");
        const one = popover({ button });
        field.focus();
        one.open();
        press(add("div")); // as a splitter, which prevents that the focus moves
        expect(one.isOpen).toBe(false);
        expect(document.activeElement).toBe(field);
        one.open();
        pressAndFocus(next);
        expect(document.activeElement).toBe(next);
    });

    test("into a frame: it isn't taken away from there", () => {
        const field = add("input");
        const one = popover({ button: add("button") });
        field.focus();
        one.open();
        const focused = vi.spyOn(field, "focus");
        press(add("webview" as "div"));
        expect(one.isOpen).toBe(false);
        expect(focused).not.toHaveBeenCalled();
    });
});

test("a popover that refuses to close keeps what is below it open", () => {
    const lower = popover({ button: add("button") });
    const upper = popover({ button: add("button"), onCancel: () => false });
    lower.open();
    upper.open();
    press(add("p"));
    expect([lower.isOpen, upper.isOpen]).toEqual([true, true]);
});

test("a popover whose onCancel closes it itself is closed for those below it too", () => {
    const lower = popover({ button: add("button") });
    const upper: Popover = popover({
        button: add("button"),
        onCancel: () => {
            upper.close();
            return false;
        },
    });
    lower.open();
    upper.open();
    press(add("p"));
    expect([lower.isOpen, upper.isOpen]).toEqual([false, false]);
});

test("at a point it opens in the dialog that is in front, wherever the focus is", () => {
    const inFront = dialog();
    inFront.open();
    (document.activeElement as HTMLElement).blur();
    const menu = new Menu({ items: [{ label: "Copy" }] });
    opened.push(menu);
    menu.open({ x: 10, y: 10 });
    expect(menu.root.parentElement).toBe(inFront.root);
});

test("Enter in a popover of a dialog isn't Enter in the dialog", () => {
    const save = vi.fn(() => false);
    const content = document.createElement("div");
    const field = add("input", content);
    const button = add("button", content);
    dialog({ content, buttons: [{ label: "Save", variant: "primary", onClick: save }] }).open();
    const inside = document.createElement("input");
    popover({ button, content: inside }).open();
    inside.focus();
    key("Enter");
    expect(save).not.toHaveBeenCalled();
    key("Enter", field);
    expect(save).toHaveBeenCalledTimes(1);
});

test("a press on the main part of a split button closes the menu of its arrow", () => {
    const split = add("div");
    split.className = "pk-split-button";
    const main = add("button", split);
    const arrow = add("button", split);
    const menu = new Menu({ button: arrow, items: [{ label: "Pull" }] });
    opened.push(menu);
    arrow.click();
    press(arrow);
    expect(menu.isOpen).toBe(true);
    press(main);
    expect(menu.isOpen).toBe(false);
});

describe("content that a function makes", () => {
    test("is there only while it is open, and is disposed", () => {
        const made: List<ListItem>[] = [];
        const wasInPage: boolean[] = [];
        const one = popover({
            button: add("button"),
            content: () => {
                const list = new List<ListItem>({ items: [{ value: 1, label: "Lviv" }] });
                const mount = list.mount.bind(list);
                list.mount = () => {
                    wasInPage.push(list.root.isConnected);
                    return mount();
                };
                made.push(list);
                return list;
            },
        });
        expect(made).toHaveLength(0);
        for (const count of [1, 2]) {
            one.open();
            expect(made).toHaveLength(count);
            const { root } = made.at(-1)!;
            expect(root.parentElement).toBe(one.root);
            const dispose = vi.spyOn(made.at(-1)!, "dispose");
            one.close();
            expect(dispose).toHaveBeenCalledTimes(1);
            expect(one.root.childElementCount).toBe(0);
        }
        expect(wasInPage).toEqual([true, true]);
    });

    test("may be an element, whose autofocus is respected", () => {
        const one = popover({
            button: add("button"),
            content: () => {
                const field = document.createElement("input");
                field.setAttribute("autofocus", "");
                return field;
            },
        });
        one.open();
        expect(document.activeElement).toBe(one.root.firstElementChild);
    });

    test("another function is for the next time, an element for now", () => {
        const text = (value: string) => () => document.createTextNode(value);
        const one = popover({ button: add("button"), content: text("first") });
        one.open();
        one.update({ content: text("second") });
        expect(one.root.textContent).toBe("first");
        one.toggle();
        one.toggle();
        expect(one.root.textContent).toBe("second");
        one.update({ content: document.createTextNode("third") });
        expect(one.root.textContent).toBe("third");
        one.close();
        expect(one.root.textContent).toBe("third");
    });

    test("can't be made: nothing stays open", () => {
        const button = add("button");
        const one = popover({
            button,
            content: () => {
                throw new Error("No stations");
            },
        });
        expect(() => one.open()).toThrow("No stations");
        expect(one.isOpen).toBe(false);
        expect(one.root.isConnected).toBe(false);
        expect(button.getAttribute("aria-expanded")).toBe("false");
    });

    test("may close it while it is made", () => {
        const onOpen = vi.fn();
        const one: Popover = popover({
            button: add("button"),
            onOpen,
            content: () => {
                one.close();
                return document.createElement("div");
            },
        });
        one.open();
        expect(one.isOpen).toBe(false);
        expect(one.root.childElementCount).toBe(0);
        expect(onOpen).not.toHaveBeenCalled();
    });
});

describe("a dialog that is used again", () => {
    const main = (one: Dialog) => one.root.querySelector<HTMLButtonElement>("[data-variant=primary]")!;

    test("isn't closed by work that began the time before, and its button can be pressed", async () => {
        const ends: ((answer?: boolean) => void)[] = [];
        const one = dialog({ buttons: [{ label: "Add", variant: "primary", onClick: () => new Promise((done) => ends.push(done)) }, { label: "Cancel" }] });
        one.open();
        main(one).click();
        expect(main(one).disabled).toBe(true);
        one.cancel();
        one.open();
        expect(main(one).disabled).toBe(false);
        main(one).click();
        ends[0]!();
        await nextFrame();
        expect(one.isOpen).toBe(true);
        expect(main(one).disabled).toBe(true); // it waits for its own work
        ends[1]!(false);
        await nextFrame();
        expect([one.isOpen, main(one).disabled]).toEqual([true, false]);
    });
});

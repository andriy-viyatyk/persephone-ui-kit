// @vitest-environment jsdom
// jsdom knows which elements begin a line of their own.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { FindBar } from "./FindBar.js";
import { findText } from "./findText.js";

const page = (html: string) => {
    const element = document.createElement("div");
    element.innerHTML = html;
    document.body.append(element);
    return element;
};
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    document.body.replaceChildren();
    getSelection()?.removeAllRanges();
    vi.useRealTimers();
});

describe("findText", () => {
    const find = (html: string, text: string) =>
        findText(page(html), text).map(({ startContainer, startOffset, endContainer, endOffset }) => {
            const range = document.createRange();
            range.setStart(startContainer, startOffset);
            range.setEnd(endContainer, endOffset);
            return range.toString();
        });
    test.each([
        ["<p>One one, bone</p>", "one", ["One", "one", "one"]],
        ["<p>aaaa</p>", "aa", ["aa", "aa"]],
        ["<p>the <b>low</b> <i>wa</i>ter</p>", "low water", ["low water"]],
        ["<p>over two\n   lines</p>", " two  lines ", ["two\n   lines"]],
        ["<p>over two<br>lines</p>", "two lines", ["twolines"]],
        ["<p>one</p><p>two</p>", "one two", []],
        ["<p>one</p><p>two</p>", "onetwo", []],
        ["one<div>two</div>three", "onetwo", []],
        ["<p>a.b axb (c) [d] \\ $1 a-b a/b</p>", "a.b", ["a.b"]],
        ["<p>a.b axb (c) [d] \\ $1 a-b a/b</p>", "(c) [d] \\ $1 a-b a/b", ["(c) [d] \\ $1 a-b a/b"]],
        ["<p>ÄRGER und Їжа 😀</p>", "ärger UND їжа 😀", ["ÄRGER und Їжа 😀"]],
        ["<p>İstanbul istanbul</p>", "istanbul", ["istanbul"]],
        ["<p>one</p>", "", []],
        ["<p>one</p>", "  ", []],
        ["<p hidden>one</p><p style='display:none'>one</p><p style='visibility:hidden'>one</p><script>one</script><textarea>one</textarea>", "one", []],
        ["<div aria-hidden='true'>one</div><div class='pk-find-bar'>one</div>", "one", []],
        ["<details><summary>one</summary>one</details>", "one", ["one", "one"]],
        ["<svg><title>one</title><text>one</text></svg>", "one", ["one"]],
    ])("%s: %s", (html, text, found) => expect(find(html, text)).toEqual(found));
});

const start = (html: string) => {
    const target = page(html);
    const bar = new FindBar({ target, shortcuts: document });
    target.after(bar.mount());
    const input = bar.root.querySelector("input")!;
    return {
        target,
        bar,
        input,
        type: (text: string) => {
            input.value = text;
            input.dispatchEvent(new Event("input", { bubbles: true }));
        },
        count: () => bar.root.querySelector(".pk-find-bar-count")!.textContent,
        press: (key: string, options: KeyboardEventInit = {}, on: EventTarget = input) => {
            const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...options });
            on.dispatchEvent(event);
            return event;
        },
        /** After the content has changed */
        settle: async () => {
            await Promise.resolve();
            vi.advanceTimersByTime(1000);
        },
    };
};

describe("FindBar", () => {
    test("is hidden until it is opened", () => {
        const target = page("a");
        const bar = new FindBar({ target });
        expect(bar.isOpen).toBe(false);
        expect(bar.mount().hidden).toBe(true);
        document.body.append(bar.root);
        bar.open();
        expect(bar.isOpen).toBe(true);
        expect(document.activeElement).toBe(bar.root.querySelector("input"));
    });
    test("counts and goes round", () => {
        const { bar, type, count, press } = start("<p>one one</p><p>one</p>");
        bar.open();
        expect(count()).toBe("");
        type("one");
        expect(count()).toBe("1 of 3");
        press("Enter");
        press("F3");
        expect(count()).toBe("3 of 3");
        bar.next();
        expect(count()).toBe("1 of 3");
        press("Enter", { shiftKey: true });
        expect(count()).toBe("3 of 3");
        bar.previous();
        expect(count()).toBe("2 of 3");
        type("x");
        expect(count()).toBe("Nothing found");
        expect(bar.root.querySelectorAll("button:disabled")).toHaveLength(2);
        bar.next();
    });
    test("a longer text goes on from the same place, also over one that isn't there", () => {
        const { bar, type, count, press } = start("<p>on one once one</p>");
        bar.open();
        type("on");
        press("Enter");
        press("Enter");
        expect(count()).toBe("3 of 4");
        type("onx");
        type("one");
        expect(count()).toBe("2 of 2");
    });
    test("the shortcuts", () => {
        const { bar, press, type, count } = start("<p>one one</p>");
        expect(press("F3", {}, document.body).defaultPrevented).toBe(false);
        expect(press("f", { ctrlKey: true }, document.body).defaultPrevented).toBe(true);
        expect(bar.isOpen).toBe(true);
        type("one");
        press("F3", {}, document.body);
        expect(count()).toBe("2 of 2");
        bar.update({ shortcuts: undefined });
        bar.close();
        press("f", { ctrlKey: true }, document.body);
        expect(bar.isOpen).toBe(false);
    });
    test("Escape closes it and gives the focus back", () => {
        const { bar, press } = start("<button>one</button>");
        const button = document.querySelector("button")!;
        button.focus();
        bar.open();
        const outside = vi.fn();
        document.addEventListener("keydown", outside);
        expect(press("Escape").defaultPrevented).toBe(true);
        document.removeEventListener("keydown", outside);
        expect(outside).not.toHaveBeenCalled();
        expect(bar.isOpen).toBe(false);
        expect(document.activeElement).toBe(button);
    });
    test("begins with what is selected in the content, then with its last text", () => {
        const { target, bar, input, count } = start("<p>one two</p>");
        getSelection()!.setBaseAndExtent(target.firstChild!.firstChild!, 4, target.firstChild!.firstChild!, 7);
        bar.open();
        expect([input.value, count()]).toEqual(["two", "1 of 1"]);
        bar.close();
        getSelection()!.removeAllRanges();
        bar.open();
        expect([input.value, count()]).toEqual(["two", "1 of 1"]);
        bar.open("one");
        expect(input.value).toBe("one");
    });
    test("a page can look for a text and ask what was found", () => {
        const { bar, input } = start("<p>one two one</p>");
        bar.find("one");
        expect([bar.isOpen, bar.text, bar.count, bar.place]).toEqual([false, "one", 0, -1]);
        bar.open();
        bar.next();
        expect([bar.count, bar.place]).toEqual([2, 1]);
        bar.find("two");
        expect([input.value, bar.count, bar.place]).toEqual(["two", 1, 0]);
        bar.find("three");
        expect([bar.count, bar.place]).toEqual([0, -1]);
        bar.find("");
        expect([bar.text, bar.count]).toEqual(["", 0]);
    });
    test("opens the details around a place", () => {
        const { target, bar } = start("<details><summary>a</summary><details><summary>two</summary>one</details></details>");
        const [outer, inner] = target.querySelectorAll("details");
        bar.open("two");
        expect([outer!.open, inner!.open]).toEqual([true, false]);
        bar.open("one");
        expect(inner!.open).toBe(true);
    });
    test("follows the content, and stays at its place", async () => {
        const { target, bar, type, count, press, settle } = start("<p>one</p><p>one</p>");
        bar.open();
        type("one");
        press("Enter");
        target.prepend(page("<p>one</p>"));
        expect(count()).toBe("2 of 2");
        await settle();
        expect(count()).toBe("3 of 3");
        (target.lastChild!.firstChild as Text).appendData(" and one");
        await settle();
        expect(count()).toBe("3 of 4");
        target.lastChild!.remove();
        await settle();
        expect(count()).toBe("1 of 2");
    });
    test("its own count doesn't make it search again", async () => {
        const target = page("<p>of of</p>");
        const bar = new FindBar({ target });
        target.append(bar.mount());
        bar.open("of");
        const search = vi.spyOn(performance, "now");
        await Promise.resolve();
        vi.advanceTimersByTime(1000);
        expect(search).not.toHaveBeenCalled();
        expect(bar.root.textContent).toContain("1 of 2");
    });
    test("nothing goes on after closing and disposing", async () => {
        const { target, bar, type, press, settle } = start("<p>one</p>");
        bar.open();
        type("one");
        bar.close();
        target.append("one");
        await settle();
        bar.dispose();
        press("f", { ctrlKey: true }, document.body);
        expect(bar.isOpen).toBe(false);
    });
    test("another content", () => {
        const { bar, count } = start("<p>one</p>");
        bar.open("one");
        bar.update({ target: page("<p>one one</p>") });
        expect(count()).toBe("1 of 2");
    });
});

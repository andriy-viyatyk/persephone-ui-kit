// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { setTooltip, startTooltips } from "./tooltip.js";

let stop: () => void;

beforeEach(() => {
    vi.useFakeTimers();
    stop = startTooltips();
});
afterEach(() => {
    stop();
    vi.useRealTimers();
    document.body.replaceChildren();
});

function show(html: string): HTMLElement {
    document.body.innerHTML = html;
    return document.body.firstElementChild as HTMLElement;
}

const enter = (element: Element) => element.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
/** The mouse rests on it. Returns the text of the tooltip that comes. */
async function rest(element: Element): Promise<string | undefined> {
    enter(element);
    await vi.advanceTimersByTimeAsync(1000);
    return document.querySelector(".pk-tooltip")?.textContent ?? undefined;
}
const leave = async () => {
    enter(document.body);
    await vi.advanceTimersByTimeAsync(1000);
};

test("a title is given back after the mouse has left", async () => {
    const button = show('<button title="Save">x</button>');
    expect(await rest(button)).toBe("Save");
    expect(button.title).toBe("");
    await leave();
    expect(button.title).toBe("Save");
});

test("a title that the page takes away meanwhile stays away, and the tooltip goes", async () => {
    for (const take of [(button: HTMLElement) => button.removeAttribute("title"), (button: HTMLElement) => (button.title = "")]) {
        const button = show('<button title="Save">x</button>');
        await rest(button);
        take(button);
        await vi.advanceTimersByTimeAsync(0);
        expect(document.querySelector(".pk-tooltip")).toBeNull();
        await leave();
        expect(button.title).toBe("");
    }
    // At the same moment as the mouse leaves
    const button = show('<button title="Save">x</button>');
    enter(button);
    button.removeAttribute("title");
    enter(document.body);
    expect(button.hasAttribute("title")).toBe(false);
});

test("a new title is shown at once, and stays", async () => {
    const button = show('<button title="Copy">x</button>');
    await rest(button);
    button.title = "Copied";
    await vi.advanceTimersByTimeAsync(0);
    expect(document.querySelector(".pk-tooltip")?.textContent).toBe("Copied");
    await leave();
    expect(button.title).toBe("Copied");
});

test("an open branch has its tooltip, and the button of an open menu has none", async () => {
    const branch = show('<div role="treeitem" aria-expanded="true">src</div>');
    setTooltip(branch, "D:\\work\\src");
    expect(await rest(branch)).toBe("D:\\work\\src");
    await leave();
    expect(await rest(show('<button title="More" aria-haspopup="menu" aria-expanded="true">x</button>'))).toBeUndefined();
});

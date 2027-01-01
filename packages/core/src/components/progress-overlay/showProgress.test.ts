// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Dialog } from "../dialog/Dialog.js";
import { showProgress, type ProgressOptions } from "./showProgress.js";

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
});

function page() {
    const toolbar = document.createElement("header");
    const panel = document.createElement("section");
    const text = document.createElement("input");
    const button = document.createElement("button");
    toolbar.append(button);
    panel.append(text);
    document.body.append(toolbar, panel);
    return { toolbar, panel, text, button };
}

/** Work that goes on until `end` is called. */
function start(options: Partial<ProgressOptions>) {
    let end = (): void => undefined;
    const work = new Promise<void>((done) => (end = done));
    const running = showProgress(work, { text: "Loading stations", ...options });
    return async (): Promise<void> => {
        end();
        await running;
    };
}

const covers = () => document.querySelectorAll(".pk-progress-cover").length;

describe("showProgress", () => {
    test("covers after 300 ms, after the time of the page, or at once", async () => {
        const { panel } = page();
        const slow = start({ over: panel });
        vi.advanceTimersByTime(299);
        expect(covers()).toBe(0);
        vi.advanceTimersByTime(1);
        expect(covers()).toBe(1);
        await slow();
        expect(covers()).toBe(0);

        const later = start({ over: panel, delay: 1000 });
        vi.advanceTimersByTime(999);
        expect(covers()).toBe(0);
        await later();

        const lock = start({ over: panel, delay: 0 });
        expect(covers()).toBe(1);
        expect(panel.querySelector(".pk-progress-cover")!.hasAttribute("data-at-once")).toBe(true); // doesn't fade in
        await lock();
        expect(covers()).toBe(0);
    });

    test("what is beside the cover can't be used as long as there is one", async () => {
        const { panel, toolbar } = page();
        const end = start({ over: panel, beside: [toolbar] });
        expect(toolbar.inert).toBe(false);
        vi.advanceTimersByTime(300);
        expect(toolbar.inert).toBe(true);
        expect(toolbar.querySelector(".pk-progress-cover")).toBeNull();
        await end();
        expect(toolbar.inert).toBe(false);
    });

    test("an element of two covers is free after both, and one of the page's own isn't freed", async () => {
        const { panel, toolbar, text } = page();
        const other = document.createElement("aside");
        document.body.append(other);
        text.inert = true;
        const first = start({ over: panel, beside: [toolbar], delay: 0 });
        const second = start({ over: other, beside: [toolbar], delay: 0 });
        const third = start({ over: panel, beside: [toolbar], delay: 0 });
        await first();
        expect(toolbar.inert).toBe(true);
        await third();
        expect(toolbar.inert).toBe(true);
        await second();
        expect(toolbar.inert).toBe(false);
        expect(text.inert).toBe(true);
    });

    test("the focus goes to the cover from beside it too, and back", async () => {
        const { panel, toolbar, button } = page();
        button.focus();
        const onFocusLost = vi.fn();
        const end = start({ over: panel, beside: [toolbar], delay: 0, onFocusLost });
        expect(document.activeElement).toBe(panel.lastElementChild);
        await end();
        expect(document.activeElement).toBe(button);
        expect(onFocusLost).not.toHaveBeenCalled();
    });

    test.each(["at once", "later"])("waits with the cover while the work asks something %s", async (when) => {
        const question = new Dialog({ title: "Overwrite?", buttons: [{ label: "Overwrite" }] });
        let end = (): void => undefined;
        const running = showProgress(
            async () => {
                if (when === "later") await Promise.resolve();
                question.open();
                await new Promise<void>((done) => (end = done));
            },
            { text: "Saving" },
        );
        await Promise.resolve();
        await Promise.resolve();
        vi.advanceTimersByTime(1000);
        expect(question.isOpen).toBe(true);
        expect(covers()).toBe(0);
        question.close();
        expect(covers()).toBe(1);
        end();
        await running;
        expect(covers()).toBe(0);
    });

    test("covers a dialog that was there before the work", async () => {
        const form = new Dialog({ title: "Station" });
        form.open();
        const end = start({ delay: 0 });
        expect(covers()).toBe(1);
        await end();
        form.dispose();
    });

    test("says when what had the focus is gone", async () => {
        const { panel, text } = page();
        const next = document.createElement("textarea");
        text.focus();
        const end = start({ over: panel, delay: 0, onFocusLost: () => next.focus() });
        text.replaceWith(next);
        await end();
        expect(document.activeElement).toBe(next);
    });

    test("leaves the focus where the user has gone meanwhile", async () => {
        const { panel, text, button } = page();
        text.focus();
        const onFocusLost = vi.fn();
        const end = start({ over: panel, delay: 0, onFocusLost });
        button.focus();
        text.remove();
        await end();
        expect(document.activeElement).toBe(button);
        expect(onFocusLost).not.toHaveBeenCalled();
    });
});

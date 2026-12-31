// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { notify, type ShownNotification } from "./Notification.js";

const shown: ShownNotification[] = [];

beforeEach(() => {
    vi.useFakeTimers();
    HTMLElement.prototype.animate ??= () => ({}) as Animation;
});

afterEach(() => {
    for (const one of shown.splice(0)) one.close();
    vi.useRealTimers();
});

function show(text: string): ShownNotification {
    const one = notify(text, { tone: "success" });
    shown.push(one);
    return one;
}

const texts = () => [...document.querySelectorAll(".pk-notification-text")].map((element) => element.textContent);
const mouse = (type: "pointerenter" | "pointerleave") => document.querySelector(".pk-notifications")!.dispatchEvent(new PointerEvent(type));

test("a long text has more time, but ten seconds at most", () => {
    show("a".repeat(100));
    show("b".repeat(2000));
    vi.advanceTimersByTime(5900);
    expect(texts()).toHaveLength(2);
    vi.advanceTimersByTime(200);
    expect(texts()).toHaveLength(1);
    vi.advanceTimersByTime(4000);
    expect(texts()).toEqual([]);
});

describe("while the mouse is on them", () => {
    test("one that comes or changes stays too, and has its time afterwards", () => {
        const first = show("Saved");
        mouse("pointerenter");
        show("Copied");
        first.update({ text: "Saved again" });
        vi.advanceTimersByTime(10_000);
        expect(texts()).toEqual(["Saved again", "Copied"]);
        mouse("pointerleave");
        vi.advanceTimersByTime(1900);
        expect(texts()).toHaveLength(2);
        vi.advanceTimersByTime(200);
        expect(texts()).toEqual([]);
    });

    test("the mouse coming again doesn't take the time of one that waits", () => {
        show("Saved");
        mouse("pointerenter");
        show("Copied");
        mouse("pointerenter");
        mouse("pointerleave");
        vi.advanceTimersByTime(1900);
        expect(texts()).toContain("Copied");
    });

    test("the last one is closed there: the next one goes by itself", () => {
        const last = show("Saved");
        mouse("pointerenter");
        last.close();
        show("Copied");
        vi.advanceTimersByTime(2100);
        expect(texts()).toEqual([]);
    });
});

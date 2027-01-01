// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Splitter, type SplitterProps } from "./Splitter.js";

beforeEach(() => {
    HTMLElement.prototype.setPointerCapture = () => {};
    HTMLElement.prototype.hasPointerCapture = () => false;
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
});
afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

/** Between two panels of 200 and 800 pixels; happy-dom does no layout. */
function show(props: SplitterProps) {
    const splitter = new Splitter(props);
    const [panel, other] = [document.createElement("div"), document.createElement("div")];
    document.body.style.padding = "0px";
    const place = (element: HTMLElement, left: number, width: () => number) => {
        element.getBoundingClientRect = () => new DOMRect(left, 0, width(), 100);
    };
    place(panel, 0, () => parseFloat(panel.style.flex.split(" ")[2] ?? "") || 200);
    place(splitter.root, 200, () => 4);
    place(other, 204, () => 800);
    document.body.append(panel, splitter.root, other);
    splitter.mount();
    const send = (target: EventTarget, type: string, clientX = 0) => target.dispatchEvent(new PointerEvent(type, { clientX, button: 0, bubbles: true }));
    return { splitter, panel, press: () => send(splitter.root, "pointerdown", 200), move: (to: number) => send(splitter.root, "pointermove", to), release: () => send(splitter.root, "lostpointercapture") };
}

test("a size that the page gives while the user drags doesn't move the panel, and the user's one is told", () => {
    const onChange = vi.fn();
    const { splitter, press, move, release } = show({ size: 200, onChange });
    press();
    move(300);
    splitter.update({ size: 200 });
    splitter.update({ size: 250 });
    expect(splitter.size).toBe(300);
    release();
    expect(splitter.size).toBe(300);
    expect(onChange.mock.calls).toEqual([[300]]);
});

test("without a choice of the user, that size comes at the end", () => {
    const onChange = vi.fn();
    const { splitter, press, move, release } = show({ size: 200, onChange });
    press();
    splitter.update({ size: 250 });
    release();
    expect(splitter.size).toBe(250);
    press();
    move(320);
    splitter.update({ size: 260 });
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    expect(splitter.size).toBe(260);
    expect(onChange).not.toHaveBeenCalled();
});

test("the page can put the old size back", () => {
    const { splitter, press, move, release } = show({ size: 200 });
    press();
    move(300);
    release();
    splitter.update({ size: 200 });
    expect(splitter.size).toBe(200);
});

test("a panel that takes the place of another one gets the size, also when it comes later", async () => {
    let report: (...targets: Element[]) => void = () => {};
    const observed = new Set<Element>();
    vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: ResizeObserverCallback) {
                report = (...targets) => callback(targets.map((target) => ({ target }) as unknown as ResizeObserverEntry), this as unknown as ResizeObserver);
            }
            observe = (element: Element) => observed.add(element);
            unobserve = (element: Element) => observed.delete(element);
            disconnect = () => observed.clear();
        },
    );
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([new DOMRect()] as unknown as DOMRectList);
    const { splitter, panel } = show({ size: 200 });
    report(splitter.root);
    expect(panel.style.flex).toContain("200px"); // at once, before the page is drawn
    expect(observed.size).toBe(0); // to watch more now would be a loop for the browser
    await new Promise(requestAnimationFrame);
    expect(observed).toContain(panel);
    expect(observed).toContain(splitter.root);
    report(panel, splitter.root); // as the browser does it for each one that is new, and nothing changes any more
    expect(observed.size).toBeGreaterThan(0);
    const [second, third] = [document.createElement("div"), document.createElement("div")];
    panel.replaceWith(second);
    report(panel); // it has no size any more
    expect(second.style.flex).toContain("200px");
    await new Promise(requestAnimationFrame);
    expect(observed).toContain(second);
    expect(observed).not.toContain(panel);
    second.remove();
    report(second);
    splitter.root.before(third);
    const other = splitter.root.nextElementSibling!;
    expect(observed).toContain(other);
    report(other); // it gets smaller
    await new Promise(requestAnimationFrame);
    expect(third.style.flex).toContain("200px");
    vi.unstubAllGlobals();
});

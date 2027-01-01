// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { ImageViewport, type ImageViewportProps } from "./ImageViewport.js";

const viewports: ImageViewport[] = [];

/** In a box of 400 x 300. A picture comes when the test says so. */
function create(props: ImageViewportProps) {
    const viewport = new ImageViewport(props);
    viewports.push(viewport);
    for (const [name, value] of [["clientWidth", 400], ["clientHeight", 300]] as const) Object.defineProperty(viewport.root, name, { value });
    document.body.append(viewport.mount());
    const image = viewport.root.querySelector("img")!;
    const come = (width: number, height: number) => {
        for (const [name, value] of [["naturalWidth", width], ["naturalHeight", height]] as const) Object.defineProperty(image, name, { value, configurable: true });
        image.dispatchEvent(new Event("load"));
    };
    const fail = () => image.dispatchEvent(new Event("error"));
    const middle = () => viewport.pointAt({ clientX: 200, clientY: 150 });
    return { viewport, come, fail, middle };
}

afterEach(() => {
    for (const viewport of viewports.splice(0)) viewport.dispose();
    document.body.replaceChildren();
});

describe("a new version of the picture", () => {
    it("keeps zoom and place, also when a broken one was between them", () => {
        const { viewport, come, fail, middle } = create({ src: "1.svg", keepView: true });
        come(800, 600);
        viewport.showPoint({ x: 300, y: 200 }, 3);
        viewport.update({ src: "2.svg" });
        come(900, 600);
        expect([viewport.zoom, middle()]).toEqual([3, { x: 300, y: 200 }]);

        for (const src of ["3.svg", "4.svg"]) {
            viewport.update({ src });
            fail();
            expect([viewport.root.dataset.state, viewport.imageSize]).toEqual(["failed", undefined]);
        }
        viewport.update({ src: "5.svg" });
        come(1000, 700);
        expect([viewport.zoom, viewport.isFitted, middle()]).toEqual([3, false, { x: 300, y: 200 }]);
    });

    it("is fitted after a broken one when all of the last one was in view", () => {
        const { viewport, come, fail } = create({ src: "1.svg", keepView: true });
        come(800, 600);
        fail();
        viewport.update({ src: "2.svg" });
        come(1600, 1200);
        expect([viewport.isFitted, viewport.zoom < 0.25]).toEqual([true, true]);
    });

    it("is fitted when the page has shown nothing meanwhile, or it is another picture", () => {
        const { viewport, come, fail } = create({ src: "1.svg", keepView: true });
        come(800, 600);
        viewport.zoomTo(3);
        fail();
        viewport.update({ src: undefined });
        viewport.update({ src: "2.svg" });
        come(800, 600);
        expect(viewport.isFitted).toBe(true);

        viewport.zoomTo(3);
        fail();
        viewport.update({ src: "3.svg", keepView: false });
        come(800, 600);
        expect(viewport.isFitted).toBe(true);
    });
});

describe("the menu of the right button", () => {
    /** `menuWith` is when the system opens it: with the press, as Linux, or after the release, as Windows. */
    function rightButton(props: ImageViewportProps, menuWith: "press" | "release", to: number) {
        const { viewport, come } = create({ src: "1.png", ...props });
        come(800, 600);
        const image = viewport.root.querySelector("img")!;
        const opened: boolean[] = [];
        const onMenu = (event: MouseEvent) => opened.push(event.defaultPrevented);
        document.body.addEventListener("contextmenu", onMenu);
        const before = viewport.pointAt({ clientX: 0, clientY: 0 }).x;
        const send = (type: string, clientX: number) =>
            image.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 2, clientX, clientY: 100 }));
        send("pointerdown", 100);
        if (menuWith === "press") send("contextmenu", 100);
        const withPress = opened.length;
        send("pointermove", to);
        send("pointerup", to);
        if (menuWith === "release") send("contextmenu", to);
        document.body.removeEventListener("contextmenu", onMenu);
        return { withPress, shown: opened.filter((isPrevented) => !isPrevented).length, hasMoved: viewport.pointAt({ clientX: 0, clientY: 0 }).x !== before };
    }
    const canPan = (event: MouseEvent) => event.button !== 0;

    it.each(["press", "release"] as const)("doesn't come when the button moves the picture, and comes once for a click (menu with the %s)", (menuWith) => {
        expect(rightButton({ canPan }, menuWith, 160)).toEqual({ withPress: 0, shown: 0, hasMoved: true });
        expect(rightButton({ canPan }, menuWith, 100)).toEqual({ withPress: 0, shown: 1, hasMoved: false });
    });

    it("comes at once where the left button moves the picture", () => {
        expect(rightButton({}, "press", 100)).toEqual({ withPress: 1, shown: 1, hasMoved: false });
    });
});

describe("Ctrl+C", () => {
    const press = (target: Element, init: KeyboardEventInit = {}) => {
        const event = new KeyboardEvent("keydown", { key: "c", code: "KeyC", ctrlKey: true, bubbles: true, cancelable: true, ...init });
        target.dispatchEvent(event);
        return event.defaultPrevented;
    };

    it("copies the picture where the focus is, whatever is selected elsewhere", () => {
        const onCopy = vi.fn();
        const { viewport, come } = create({ src: "1.png", onCopy });
        expect(press(viewport.root)).toBe(false); // there is no picture yet
        come(800, 600);
        expect(press(viewport.root)).toBe(true);
        expect(press(viewport.root, { key: "с" })).toBe(true); // a Ukrainian keyboard
        expect(onCopy).toHaveBeenCalledTimes(2);
        expect(press(viewport.root, { shiftKey: true })).toBe(false);
        expect(onCopy).toHaveBeenCalledTimes(2);
    });

    it("leaves a field in the overlay alone, and the page that doesn't copy", () => {
        const onCopy = vi.fn();
        const overlay = document.createElement("div");
        const field = overlay.appendChild(document.createElement("input"));
        const { viewport, come } = create({ src: "1.png", overlay, onCopy });
        come(800, 600);
        expect(press(field)).toBe(false);
        expect(onCopy).not.toHaveBeenCalled();
        viewport.update({ onCopy: undefined });
        expect(press(viewport.root)).toBe(false);
    });
});

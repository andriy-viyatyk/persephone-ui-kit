// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Dialog } from "./components/dialog/Dialog.js";
import { Menu } from "./components/menu/Menu.js";
import { notify } from "./components/notification/Notification.js";
import { showProgress } from "./components/progress-overlay/showProgress.js";

const text = (name: string) => document.querySelector(`[data-name="${name}"]`)?.textContent;
const click = (name: string) => document.querySelector<HTMLElement>(`[data-name="${name}"]`)!.click();

beforeEach(() => {
    HTMLElement.prototype.animate ??= () => ({}) as Animation;
});
afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

it("a dialog has its names after a change too, and the page can name the dialog itself", () => {
    const dialog = new Dialog({ title: "Rename", buttons: [{ label: "Close", name: "close" }] });
    dialog.root.dataset.name = "rename";
    dialog.open();
    dialog.update({ title: "Rename station" });
    expect(text("dialog-title")).toBe("Rename station");
    expect(dialog.root.dataset.name).toBe("rename");
    click("dialog-close");
    expect(dialog.isOpen).toBe(false);
});

it("notifications: the x, and the line with those that wait", () => {
    const shown = [1, 2, 3, 4].map((count) => notify(`Error ${count}`, { tone: "danger" }));
    expect(text("notifications-more")).toContain("1");
    click("notification-close");
    expect(document.querySelectorAll('[data-name="notification-close"]')).toHaveLength(3);
    for (const one of shown) one.close();
});

it("the progress overlay and its button", async () => {
    let end = (): void => undefined;
    let isCanceled = false;
    const work = showProgress(
        (progress) => {
            progress.signal.addEventListener("abort", () => (isCanceled = true));
            return new Promise<void>((resolve) => (end = resolve));
        },
        { text: "Loading", over: document.body.appendChild(document.createElement("div")), delay: 0, canCancel: true },
    );
    click("progress-cancel");
    expect(isCanceled).toBe(true);
    expect(text("progress-cover")).toContain("Loading");
    end();
    await work;
    expect(text("progress-cover")).toBeUndefined();
});

it("a submenu is named after the item that opens it", () => {
    const menu = new Menu({ items: [{ label: "Open with", name: "open-with", items: [{ label: "Text", name: "text" }] }, { label: "More", items: [{ label: "Copy" }] }] });
    menu.open({ x: 0, y: 0 });
    click("open-with");
    expect(document.querySelector('[data-name="open-with-menu"] [data-name="text"]')).not.toBeNull();
    document.querySelectorAll<HTMLElement>(".pk-menu-item")[1]!.click();
    expect([...document.querySelectorAll<HTMLElement>(".pk-menu")].map((one) => one.dataset.name)).toEqual([undefined, undefined]);
    menu.dispose();
});

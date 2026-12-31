// @vitest-environment happy-dom
import { afterEach, expect, test } from "vitest";
import { Dialog } from "../components/dialog/Dialog.js";
import { Menu } from "../components/menu/Menu.js";
import { Popover } from "../components/popover/Popover.js";

afterEach(() => document.body.replaceChildren());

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

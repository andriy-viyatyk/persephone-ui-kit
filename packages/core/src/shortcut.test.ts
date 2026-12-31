import { expect, test } from "vitest";
import { isCtrlKey } from "./shortcut.js";

const press = (key: string, code: string, others: Partial<KeyboardEvent> = { ctrlKey: true }) =>
    ({ key, code, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...others }) as KeyboardEvent;

test.each<[string, KeyboardEvent, boolean]>([
    ["Ctrl+F", press("f", "KeyF"), true],
    ["with Caps Lock", press("F", "KeyF"), true],
    ["on a Mac", press("f", "KeyF", { metaKey: true }), true],
    ["on a Ukrainian keyboard", press("а", "KeyF"), true],
    ["where F is on another key", press("f", "KeyY"), true],
    ["where that key has another letter", press("u", "KeyF"), false],
    ["without Ctrl", press("f", "KeyF", {}), false],
    ["with Shift", press("F", "KeyF", { ctrlKey: true, shiftKey: true }), false],
    ["with AltGr", press("f", "KeyF", { ctrlKey: true, altKey: true }), false],
])("isCtrlKey: %s", (_, event, expected) => expect(isCtrlKey(event, "f")).toBe(expected));

// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from "vitest";
import { PanelStack, type StackPanel } from "./PanelStack.js";

afterEach(() => document.body.replaceChildren());

const panels = (): StackPanel[] => ["files", "links"].map((value) => ({ value, label: value, name: `panel-${value}`, content: document.createElement("p") }));

test("without panels the value is null; the first one opens when there are some", () => {
    const stack = new PanelStack();
    document.body.append(stack.mount());
    expect(stack.value).toBeNull();
    stack.update({ items: panels(), value: null });
    expect(stack.value).toBe("files");
});

test("panels have names, focus goes to the header of the open one, and onChange gets the panel", () => {
    const onChange = vi.fn();
    const all = panels();
    const stack = new PanelStack({ items: all, value: "links", onChange });
    document.body.append(stack.mount());
    const header = (value: string) => stack.root.querySelector<HTMLElement>(`[data-name="panel-${value}"] > summary`)!;
    header("links").tabIndex = 0; // happy-dom doesn't know that a <summary> can have the focus
    stack.focus();
    expect(document.activeElement).toBe(header("links"));
    header("files").click();
    expect(onChange).toHaveBeenCalledWith("files", all[0]);
});

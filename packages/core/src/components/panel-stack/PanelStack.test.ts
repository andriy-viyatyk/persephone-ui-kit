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

test("a value whose panel comes later opens it then, unless the page wants another one by now", () => {
    for (const isChanged of [false, true]) {
        const stack = new PanelStack({ items: panels().slice(0, 1) });
        document.body.append(stack.mount());
        stack.update({ value: "links" });
        expect(stack.value).toBe("files");
        if (isChanged) stack.update({ value: "files" });
        stack.update({ items: panels() });
        expect(stack.value).toBe(isChanged ? "files" : "links");
    }
});

test("a panel that was open and is taken out doesn't open by itself when it is back", () => {
    const stack = new PanelStack({ items: panels(), value: "links" });
    document.body.append(stack.mount());
    stack.update({ items: panels().slice(0, 1) });
    expect(stack.value).toBe("files");
    stack.update({ items: panels() });
    expect(stack.value).toBe("files");
});

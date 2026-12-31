// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { CategoryList } from "./CategoryList.js";

beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
});
afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

class Tags extends CategoryList {
    get at(): string | undefined {
        return this.shown[this.active]?.value;
    }
}

test("the keyboard stays where it is when the page gives the same value again, and goes to a value whose name comes later", () => {
    const list = new Tags({ names: ["ports", "rain"], value: "tides/high" });
    document.body.append(list.mount());
    list.update({ names: ["ports", "rain", "tides/high", "tides/low"], value: "tides/high" });
    expect(list.at).toBe("tides/high");
    const box = list.root.querySelector("[role=listbox]")!;
    box.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    expect(list.at).toBe("tides/low");
    list.update({ names: ["ports", "rain", "tides/high", "tides/low"], value: "tides/high", compact: true });
    expect(list.at).toBe("tides/low");
});

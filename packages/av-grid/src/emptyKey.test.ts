// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AVGrid } from "./AVGrid.js";

// `{"": 1}` is valid JSON, and an empty key a property like any other.

beforeEach(() => {
    for (const [name, size] of [["offsetWidth", 600], ["offsetHeight", 300], ["clientWidth", 600], ["clientHeight", 300]] as const)
        vi.spyOn(HTMLElement.prototype, name, "get").mockReturnValue(size);
});
afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

const create = () => {
    const rows: Record<string, number>[] = [{ "": 1, a: 10 }, { "": 2, a: 20 }];
    return AVGrid.create(document.body, { rows, editable: true, getRowKey: (row) => String(row.a) });
};
const header = (grid: AVGrid<any>, key: string) => grid.element.querySelector<HTMLElement>(`[data-type="header-cell"][data-column-key="${key}"]`)!;
const order = (grid: AVGrid<any>) => grid.getColumnState().map(({ key }) => key);

it("a column with an empty key is shown, edited, sorted and filtered", async () => {
    const grid = create();
    expect(order(grid)).toEqual(["", "a"]);
    grid.setCellValueByKey("10", "", 5);
    expect(grid.getRows()[0]).toEqual({ "": 5, a: 10 });
    header(grid, "").click();
    expect(grid.getState().sort).toEqual({ key: "", direction: "asc" });
    grid.setFilters([{ columnKey: "", value: { op: "in", values: [2] } }]);
    expect(grid.getVisibleRows()).toEqual([{ "": 2, a: 20 }]);
    grid.setFilters([]);
    grid.addColumns([{ key: "b" }]);
    expect(() => grid.addColumns([{ key: "" }])).toThrow(/no other column has/);
    grid.destroy();
});

it("its header can be dragged, and others to it", () => {
    const grid = create();
    const drag = (from: string, to: string) => {
        const dataTransfer = new DataTransfer();
        const send = (type: string, key: string) => {
            const event = new DragEvent(type, { bubbles: true, cancelable: true });
            Object.defineProperty(event, "dataTransfer", { value: dataTransfer });
            header(grid, key).dispatchEvent(event);
        };
        send("dragstart", from);
        send("dragover", to);
        send("drop", to);
    };
    drag("", "a");
    expect(order(grid)).toEqual(["a", ""]);
    drag("a", "");
    expect(order(grid)).toEqual(["", "a"]);
    grid.destroy();
});

// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AVGrid, type AVGridOptions, type Column, type FilterStorage } from "../index.js";
import { columnsStorageKey } from "../model/ColumnArrangement.js";

const rows = [{ id: 1, name: "Ada", team: "Editor", hours: 4, note: "" }];
const columns = (): Column[] => [
    { key: "id", name: "#", width: 60, pinned: "left" },
    { key: "name", name: "Name", width: 120 },
    { key: "team", name: "Team", width: 100 },
    { key: "hours", name: "Hours", width: 80 },
    { key: "note", name: "Note", width: 200, hidden: true },
];

const grids: AVGrid[] = [];
function make(options: Partial<AVGridOptions> = {}) {
    const host = document.createElement("div");
    document.body.append(host);
    const grid = AVGrid.create(host, { rows, columns: columns(), ...options });
    grids.push(grid);
    return grid;
}

function openList(grid: AVGrid) {
    const button = AVGrid.createColumnsButton(document.body, { grid });
    button.root.click();
    const popover = document.querySelector<HTMLElement>(".pk-grid-columns-popover")!;
    const list = popover.querySelector<HTMLElement>("[role=listbox]")!;
    const press = (key: string, init: KeyboardEventInit = {}) =>
        list.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
    /** To the item with this number, from the first one on. */
    const goTo = (index: number) => {
        press("Home");
        for (let i = 0; i < index; i++) press("ArrowDown");
    };
    return { button, popover, press, goTo, reset: popover.querySelector<HTMLButtonElement>("[data-name=reset-columns]")! };
}

const shown = (grid: AVGrid) => grid.getColumnState().filter((c) => !c.hidden).map((c) => c.key).join(" ");
const order = (grid: AVGrid) => grid.getColumnState().map((c) => c.key).join(" ");

function memory(): FilterStorage & { data: Map<string, string> } {
    const data = new Map<string, string>();
    return {
        data,
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, value) => void data.set(key, value),
        removeItem: (key) => void data.delete(key),
    };
}

beforeEach(() => vi.spyOn(console, "warn").mockImplementation(() => {}));
afterEach(() => {
    for (const grid of grids.splice(0)) grid.dispose();
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

describe("the columns button", () => {
    it("shows and hides a column, and says that the user did it", () => {
        const onColumnsChange = vi.fn();
        const grid = make({ onColumnsChange });
        const { goTo, press } = openList(grid);
        goTo(4);
        press(" ");
        expect(shown(grid)).toBe("id name team hours note");
        expect(onColumnsChange).toHaveBeenLastCalledWith(expect.anything(), "user");
        goTo(1);
        press(" ");
        expect(shown(grid)).toBe("id team hours note");
    });

    it("moves a column with Alt and an arrow, and tells it as a drag of the header does", () => {
        const onColumnsReorder = vi.fn();
        const grid = make({ onColumnsReorder });
        const { goTo, press } = openList(grid);
        goTo(1);
        press("ArrowDown", { altKey: true });
        expect(order(grid)).toBe("id team name hours note");
        expect(onColumnsReorder).toHaveBeenLastCalledWith("name", "team");
        press("ArrowDown", { altKey: true }); // the keyboard has gone with it
        expect(order(grid)).toBe("id team hours name note");
        press("ArrowUp", { altKey: true });
        press("ArrowUp", { altKey: true });
        press("ArrowUp", { altKey: true }); // not before the pinned one
        expect(order(grid)).toBe("id name team hours note");
    });

    it("doesn't move pinned columns, and none in a grid that doesn't allow it or has groups", () => {
        const pinned = make();
        const first = openList(pinned);
        first.goTo(0);
        first.press("ArrowDown", { altKey: true });
        expect(order(pinned)).toBe("id name team hours note");
        first.button.dispose();

        const fixed = make({ disableColumnReorder: true });
        const second = openList(fixed);
        second.goTo(1);
        second.press("ArrowDown", { altKey: true });
        expect(order(fixed)).toBe("id name team hours note");
        second.button.dispose();

        const grouped = make({ columns: [{ key: "name", group: "Who" }, { key: "team", group: "Who" }, { key: "hours" }] });
        const third = openList(grouped);
        third.goTo(0);
        third.press("ArrowDown", { altKey: true });
        expect(order(grouped)).toBe("name team hours");
    });

    it("keeps a column that is always shown, and the last one", () => {
        const grid = make({ columns: [{ key: "name", hideable: false }, { key: "team" }] });
        const { goTo, press, button } = openList(grid);
        goTo(0);
        press(" ");
        expect(shown(grid)).toBe("name team");
        button.dispose();

        const other = make({ columns: [{ key: "name" }, { key: "team" }] });
        const list = openList(other);
        list.goTo(0);
        list.press(" ");
        list.goTo(1);
        list.press(" ");
        expect(shown(other)).toBe("team");
    });

    const labels = ({ popover }: ReturnType<typeof openList>) => [...popover.querySelectorAll("[role=option] .pk-list-label")].map((e) => e.textContent);
    /** There is no layout here, and without a size the list would draw only its first row. */
    const giveSize = () => {
        for (const name of ["offsetWidth", "offsetHeight", "clientWidth", "clientHeight"] as const) vi.spyOn(HTMLElement.prototype, name, "get").mockReturnValue(300);
    };

    it("leaves out row numbers, and a column without a name that can't be hidden", () => {
        giveSize();
        const grid = make({
            columns: [{ key: "id", isStatusColumn: true }, { key: "name" }, { key: "actions", name: "", hideable: false }],
            rows: [{ ...rows[0], actions: 0 }],
        });
        expect(labels(openList(grid))).toEqual(["name"]);
    });

    it("has a column without a name under its key, and hides it, but not the last one", () => {
        giveSize();
        const grid = make({ columns: [{ key: "id", name: "" }, { key: "name", name: "Name" }, { key: "team", name: " " }] });
        const list = openList(grid);
        expect(labels(list)).toEqual(["(id)", "Name", "(team)"]);
        list.goTo(0);
        list.press(" ");
        expect(shown(grid)).toBe("name team");
        list.goTo(1);
        list.press(" ");
        expect(shown(grid)).toBe("team");
        list.goTo(2);
        list.press(" ");
        expect(shown(grid)).toBe("team");
    });

    it("has a search from 12 columns on", () => {
        const keys = Array.from({ length: 12 }, (_, i) => `c${i}`);
        const grid = make({ rows: [Object.fromEntries(keys.map((key) => [key, 1]))], columns: keys.map((key) => ({ key })) });
        const { popover } = openList(grid);
        expect(popover.querySelector("input[type=search]")).not.toBeNull();
    });

    it("closes with the grid, and doesn't open afterwards", () => {
        const grid = make();
        const { button } = openList(grid);
        grid.dispose();
        expect(document.querySelector(".pk-grid-columns-popover")).toBeNull();
        button.root.click();
        expect(document.querySelector(".pk-grid-columns-popover")).toBeNull();
    });

    it("stands in the filter bar, which is always there then", () => {
        const grid = make({ filterBar: { columnsButton: true } });
        const bar = grid.getFilterBar()!.root;
        expect(bar.hidden).toBe(false);
        expect(bar.lastElementChild!.getAttribute("data-type")).toBe("columns-button");
        grid.update({ filterBar: { columnsButton: true } });
        expect(grid.getFilterBar()!.root).toBe(bar);
        grid.update({ filterBar: true });
        expect(grid.getFilterBar()!.root.hidden).toBe(true);
    });
});

describe("Reset", () => {
    it("is there when something differs, and brings back order, widths and hidden columns", () => {
        const grid = make();
        const { goTo, press, reset } = openList(grid);
        expect(reset.disabled).toBe(true);
        const before = grid.getColumnState();
        goTo(1);
        press("ArrowDown", { altKey: true });
        press(" ");
        goTo(4);
        press(" ");
        grid.model.events.onColumnResize.send({ columnKey: "hours", width: 300 });
        expect(reset.disabled).toBe(false);
        reset.click();
        expect(grid.getColumnState()).toEqual(before);
        expect(reset.disabled).toBe(true);
    });

    it("returns to the page's columns, also after the page has sent back what it was told", () => {
        const grid: AVGrid = make({ onColumnsChange: (next) => grid?.setColumns(next.map((column) => ({ ...column }))) });
        grid.model.events.onColumnsReorder.send({ sourceKey: "name", targetKey: "hours" });
        expect(order(grid)).toBe("id team hours name note");
        // The page changes one thing of its own
        grid.setColumns(grid.getColumns().map((column) => (column.key === "team" ? { ...column, width: 150 } : column)));
        grid.resetColumns();
        expect(order(grid)).toBe("id name team hours note");
        expect(grid.getColumnState().find((c) => c.key === "team")!.width).toBe(150);
    });

    it("keeps a column that the user has added", () => {
        const grid = make();
        grid.addColumns([{ key: "extra", name: "Extra", width: 90 }]);
        grid.model.events.onColumnsReorder.send({ sourceKey: "name", targetKey: "hours" });
        grid.resetColumns();
        expect(order(grid)).toBe("id name team hours note extra");
    });
});

describe("persistColumns", () => {
    const drag = (grid: AVGrid, sourceKey: string, targetKey: string) => grid.model.events.onColumnsReorder.send({ sourceKey, targetKey });
    const resize = (grid: AVGrid, columnKey: string, width: number) => {
        grid.model.events.onColumnResize.send({ columnKey, width });
        grid.model.events.onColumnResizeEnd.send({ columnKey });
    };

    it("brings back what the user has made of the columns", () => {
        const storage = memory();
        const persistColumns = { name: "test", storage };
        const grid = make({ persistColumns });
        expect(storage.data.size).toBe(0);
        drag(grid, "hours", "name");
        resize(grid, "team", 170);
        const { goTo, press } = openList(grid);
        goTo(4);
        press(" ");
        const again = make({ persistColumns });
        expect(again.getColumnState()).toEqual(grid.getColumnState());
        again.resetColumns();
        expect(order(again)).toBe("id name team hours note");
        expect(storage.data.size).toBe(0);
    });

    it("stores nothing that the page has done", () => {
        const storage = memory();
        const grid = make({ persistColumns: { name: "test", storage } });
        grid.setColumns(columns().reverse().filter((column) => column.key !== "id"));
        grid.applyColumnState([{ key: "team", width: 300 }]);
        expect(storage.data.size).toBe(0);
    });

    it("lets a new version of the page change what the user hasn't touched", () => {
        const persistColumns = { name: "test", storage: memory() };
        resize(make({ persistColumns }), "team", 170);
        const next = columns().map((column) => (column.key === "name" ? { ...column, width: 180 } : column));
        next.splice(2, 0, { key: "new", name: "New", width: 70 });
        const again = make({ persistColumns, columns: next, rows: [{ ...rows[0], new: 1 }] });
        expect(again.getColumnState().map(({ key, width }) => `${key} ${width}`)).toEqual(["id 60", "name 180", "new 70", "team 170", "hours 80", "note 200"]);
    });

    it("waits for columns that come later", () => {
        const persistColumns = { name: "test", storage: memory() };
        drag(make({ persistColumns }), "hours", "name");
        const late = make({ persistColumns, rows: [], columns: [] });
        late.update({ rows, columns: columns() });
        expect(order(late)).toBe("id hours name team note");
    });

    it("shows a column that may not be hidden any more, and never an empty grid", () => {
        const storage = memory();
        storage.setItem(
            columnsStorageKey("test"),
            JSON.stringify({ version: "1", isOrdered: false, columns: [{ key: "name", hidden: true }, { key: "team", hidden: true }] }),
        );
        const persistColumns = { name: "test", storage };
        expect(shown(make({ persistColumns, columns: [{ key: "name", hideable: false }, { key: "team" }] }))).toBe("name");
        expect(shown(make({ persistColumns, columns: [{ key: "name" }, { key: "team" }] }))).toBe("name team");
    });

    it("goes without what can't be read or written", () => {
        const broken = memory();
        for (const text of ["{", '"x"', '{"version":"1","columns":[{"key":1}]}', '{"version":"9"}']) {
            broken.setItem(columnsStorageKey("test"), text);
            expect(order(make({ persistColumns: { name: "test", storage: broken } }))).toBe("id name team hours note");
        }
        const full = { ...memory(), setItem: () => { throw new Error("full"); } };
        const grid = make({ persistColumns: { name: "test", storage: full } });
        drag(grid, "hours", "name");
        expect(order(grid)).toBe("id hours name team note");
    });

    it("asks for a name", () => {
        expect(() => make({ persistColumns: {} as never })).toThrow(/persistColumns/);
    });
});

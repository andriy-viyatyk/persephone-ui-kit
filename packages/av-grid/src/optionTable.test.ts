// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { AVGrid } from "./AVGrid.js";
import type { AVGridOptions } from "./options.js";
import { AVGridError } from "./errors.js";

/**
 * `create()` and `update()` read one table, so what one of them does with an option the other
 * does too. These check that from outside: the same refusals with the same words, the same
 * defaults, and a refused call that leaves the grid as it was.
 *
 * happy-dom does no layout. What `growToHeight` looks like is a question for a browser.
 */

interface Row {
    id: number;
    name: string;
    city?: string;
}

const rows = (count = 4): Row[] =>
    Array.from({ length: count }, (_, i) => ({ id: i + 1, name: `Row ${i + 1}` }));

const grids: AVGrid<any>[] = [];

function create(options: Partial<AVGridOptions<any>> = {}): AVGrid<any> {
    const host = document.createElement("div");
    document.body.append(host);
    const grid = AVGrid.create<any>(host, { rows: rows(), ...options });
    grids.push(grid);
    return grid;
}

afterEach(() => {
    while (grids.length) grids.pop()?.dispose();
    document.body.textContent = "";
    vi.restoreAllMocks();
});

/** What a call was refused with. */
function refusal(call: () => unknown): AVGridError {
    try {
        call();
    } catch (e) {
        expect(e).toBeInstanceOf(AVGridError);
        return e as AVGridError;
    }
    throw new Error("the call was not refused");
}

const tree = { key: "name", depth: () => 0, hasChildren: () => false, expanded: () => false };

describe("the same check at create() and at update()", () => {
    it.each<[keyof AVGridOptions, unknown]>([
        ["rows", undefined],
        ["rows", null],
        ["rows", { id: 1 }],
        ["columns", null],
        ["columns", [{ name: "no key" }]],
        ["columns", [{ key: "nmae" }]],
        ["columns", [{ key: "id" }, { key: "id" }]],
        ["getRowKey", "id"],
        ["getRowKey", null],
        ["rowHeight", -5],
        ["rowHeight", 0],
        ["rowHeight", "24px"],
        ["rowHeight", Number.NaN],
        ["headerHeight", -1],
        ["footerRows", { total: 1 }],
        ["selected", "1"],
        ["selected", [{ id: 1 }]],
        ["sort", { key: "nmae", direction: "asc" }],
        ["sort", { key: "id", direction: "up" }],
        ["sort", [{ key: "id", direction: "asc" }]],
        ["filters", { columnKey: "id" }],
        ["filters", [{ columnKey: "nmae", value: ["x"] }]],
        ["persistFilters", {}],
        ["persistFilters", "orders"],
        ["treeColumn", { ...tree, key: "nmae" }],
        ["treeColumn", { ...tree, depth: 1 }],
        ["onTreeToggle", true],
    ])("%s: %o", (option, value) => {
        const atCreate = refusal(() => create({ [option]: value }));
        const grid = create();
        const live = refusal(() => grid.update({ [option]: value }));

        expect(live.message).toBe(atCreate.message);
        expect(live.message).toContain(option);
        expect([atCreate.option, live.option]).toEqual([option, option]);
    });

    it("accepts what create() accepts, also a null that means nothing", () => {
        const grid = create();
        expect(() =>
            grid.update({ sort: null, focus: null, extraElement: null, filters: undefined }),
        ).not.toThrow();
    });
});

describe("a refused call changes nothing", () => {
    it.each<[string, Partial<AVGridOptions<any>>]>([
        ["the sort", { sort: { key: "nmae", direction: "asc" } }],
        ["the filters", { filters: [{ columnKey: "nmae", value: ["x"] }] as any }],
        ["the row height", { rowHeight: -1 }],
        ["the tree column", { treeColumn: { ...tree, key: "nmae" } }],
    ])("%s is wrong: the rows, columns, search and callbacks of the call are not taken", (_, bad) => {
        const grid = create({ columns: [{ key: "id" }, { key: "name" }], searchString: "Row" });
        const before = JSON.stringify(grid.getState());
        const options = { ...grid.model.options };
        const reported = vi.fn();

        refusal(() =>
            grid.update({
                rows: [{ id: 9, city: "Paris" }],
                columns: [{ key: "id" }, { key: "city" }],
                searchString: "Paris",
                getRowKey: () => "x",
                rowHeight: 40,
                editable: true,
                selected: ["9"],
                onVisibleRowsChange: reported,
                onColumnsChange: reported,
                onSelectionChange: reported,
                ...bad,
            }),
        );

        expect(JSON.stringify(grid.getState())).toBe(before);
        expect(grid.model.options).toEqual(options);
        expect(reported).not.toHaveBeenCalled();
    });
});

describe("everything in one call is checked against what comes with it", () => {
    it("a sort, a filter and a tree on a column that is new, in rows that are new", () => {
        const grid = create({ columns: [{ key: "id" }, { key: "name" }] });
        grid.update({
            focus: { rowKey: "Rome", columnKey: "city", isDragging: false },
            selected: ["Oslo"],
            sort: { key: "city", direction: "desc" },
            filters: [{ columnKey: "city", value: ["Rome", "Oslo"] }] as any,
            treeColumn: { ...tree, key: "city" },
            columns: [{ key: "city" }],
            getRowKey: (r) => r.city,
            rows: [{ city: "Oslo" }, { city: "Paris" }, { city: "Rome" }],
        });

        expect(grid.getVisibleRows().map((r) => r.city)).toEqual(["Rome", "Oslo"]);
        expect(grid.getSelectedRows()).toEqual([{ city: "Oslo" }]);
        expect(grid.getSelection()!.rows).toEqual([{ city: "Rome" }]);
    });

    it("reports to the callbacks that came with the change", () => {
        const [old, own] = [vi.fn(), vi.fn()];
        const grid = create({ onVisibleRowsChange: old });
        grid.update({ rows: rows(2), onVisibleRowsChange: own });
        expect(old).not.toHaveBeenCalled();
        expect(own).toHaveBeenCalledTimes(1);
    });

    it("infers the row key from the rows that came with it", () => {
        const grid = create({ getRowKey: (r) => `mine-${r.id}` });
        grid.update({ getRowKey: undefined, rows: [{ uuid: "a" }, { uuid: "b" }] });
        expect(grid.model.cellContext(1, 0)!.rowKey).toBe("b");
    });

    it("infers the row key from rows that come later than the grid", () => {
        for (const give of [(grid: any) => grid.setRows(rows(3)), (grid: any) => grid.update({ rows: rows(3) })]) {
            const grid = create({ rows: [], columns: [{ key: "name" }] });
            give(grid);
            expect(grid.model.cellContext(1, 0)!.rowKey).toBe("2");
        }
    });

    it("stops when a callback disposes the grid", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const grid = create();
        grid.update({
            rows: rows(2),
            onVisibleRowsChange: () => grid.dispose(),
            searchString: "Row 1",
            rowHeight: 30,
        });
        expect(grid.isDisposed).toBe(true);
        expect(warn).not.toHaveBeenCalled();
    });
});

describe("options that were for create() alone", () => {
    it("name", () => {
        const grid = create({ name: "one" });
        grid.update({ name: "two" });
        expect(grid.root.getAttribute("data-name")).toBe("two");
        expect(grid.getState().name).toBe("two");
        grid.update({ name: undefined });
        expect(grid.root.hasAttribute("data-name")).toBe(false);
    });

    it("columns: undefined infers them again, from the rows of the call", () => {
        const grid = create({ columns: [{ key: "id" }] });
        grid.update({ columns: undefined });
        expect(grid.getColumns().map((c) => c.key)).toEqual(["id", "name"]);

        grid.update({ columns: undefined, rows: [{ city: "Rome" }] });
        expect(grid.getColumns().map((c) => c.key)).toEqual(["city"]);
    });

    it("growToHeight and growToWidth, on and off", () => {
        for (const filterBar of [false, true]) {
            const grid = create({ filterBar });
            const outer = grid.root.parentElement!;
            const initial = grid.root.style.height;
            expect(initial).toBe(filterBar ? "auto" : "400px");

            grid.update({ growToHeight: "200px", growToWidth: "300px" });
            expect(grid.root.style.maxHeight).toBe("200px");
            expect(grid.root.style.height).toBe("unset");
            expect(grid.render.container.style.maxWidth).toBe("300px");
            if (filterBar) expect(outer.style.height).toBe("");

            grid.update({ growToHeight: undefined, growToWidth: undefined });
            expect(grid.root.style.maxHeight).toBe("unset");
            expect(grid.root.style.height).toBe(initial);
            expect(grid.render.container.style.maxWidth).toBe("unset");
            if (filterBar) expect(outer.style.height).toBe("400px");
        }
    });

    it("a host that is shown later does not end growToHeight", async () => {
        const grid = create(); // measures 0, so the grid will look again in a frame
        grid.update({ growToHeight: "200px" });
        Object.defineProperty(grid.root.parentElement!, "clientHeight", { value: 500 });
        await new Promise((resolve) => requestAnimationFrame(resolve));
        expect(grid.root.style.height).toBe("unset");
    });

    it("persistFilters: the next filter is stored under the new name", () => {
        const stored = new Map<string, string>();
        const storage = {
            getItem: (key: string) => stored.get(key) ?? null,
            setItem: (key: string, value: string) => void stored.set(key, value),
        };
        const grid = create();
        grid.update({ persistFilters: { name: "late", storage } as any });
        grid.applyFilter({ columnKey: "name", value: ["Row 1"] } as any);
        expect([...stored.keys()]).toEqual(["Filters-late"]);
    });

    it("initialScroll stays for create() alone", () => {
        const grid = create();
        grid.update({ initialScroll: { top: 100, left: 0 } });
        expect(grid.model.options.initialScroll).toBeUndefined();
    });
});

describe("an option that did not change", () => {
    it("does not end the order an edit holds steady", () => {
        const grid = create({
            editable: true,
            externalFilter: false,
            sort: { key: "name", direction: "asc" },
        });
        grid.setCellValue(0, 1, "Z");
        grid.update({ externalFilter: undefined, externalSort: false, rowHeight: 30 });
        expect(grid.getVisibleRows()[0].name).toBe("Z");
    });
});

describe("an option changed in place and passed again", () => {
    it("footerRows: the band grows with the array", () => {
        const footerRows = [{ id: 0, name: "Total" }];
        const grid = create({ footerRows });
        footerRows.push({ id: 0, name: "Average" });
        grid.update({ footerRows });
        expect(grid.render.model.getOptions().stickyBottom).toBe(2);
        expect(grid.root.getAttribute("aria-rowcount")).toBe("7");
    });
});

describe("multiSort switched on a live grid", () => {
    it("keeps a descending sort descending", () => {
        const order = (g: AVGrid<any>) => g.getVisibleRows().map((r) => r.id);
        const grid = create({ sort: { key: "id", direction: "desc" } });

        grid.update({ multiSort: true });
        grid.setRows(rows(3));
        expect(order(grid)).toEqual([3, 2, 1]);

        grid.update({ multiSort: false });
        grid.setRows(rows(4));
        expect(order(grid)).toEqual([4, 3, 2, 1]);
    });
});

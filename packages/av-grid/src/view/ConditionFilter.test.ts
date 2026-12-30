// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { AVGrid } from "../AVGrid.js";
import type { AVGridOptions } from "../options.js";
import type { Column, FilterCondition } from "../types.js";

/** There is no layout here, so elements are given a size, or the list would draw no rows. */
function withLayout<T>(run: () => T): T {
    const create = document.createElement.bind(document);
    document.createElement = ((tag: string) => {
        const element = create(tag) as HTMLElement;
        const sizes = { offsetWidth: 300, offsetHeight: 240, clientWidth: 300, clientHeight: 240 };
        for (const [name, value] of Object.entries(sizes)) Object.defineProperty(element, name, { value, configurable: true });
        return element;
    }) as typeof document.createElement;
    try {
        return run();
    } finally {
        document.createElement = create;
    }
}

interface Row {
    id: number;
    name: string | null;
    status: string;
}
const rows: Row[] = [
    { id: 1, name: "Ada Smith", status: "open" },
    { id: 2, name: "Alan Smithee", status: "done" },
    { id: 3, name: "Grace", status: "open" },
    { id: 4, name: null, status: "waiting" },
];

const grids: AVGrid<any>[] = [];
function create<R>(options: AVGridOptions<R>): AVGrid<R> {
    const host = document.createElement("div");
    document.body.append(host);
    const grid = withLayout(() => AVGrid.create<R>(host, options));
    grids.push(grid);
    return grid;
}
/** `name` comes first, because only the columns that fit into 300 px have a header to open the filter at. */
const textGrid = (options: Partial<AVGridOptions<Row>> = {}, name: Partial<Column<Row>> = { filterType: "text" }) =>
    create<Row>({ rows, filterBar: true, columns: [{ key: "name", name: "Name", ...name }, { key: "status" }, { key: "id" }], ...options });

const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
async function open(grid: AVGrid<any>, columnKey = "name"): Promise<void> {
    void withLayout(() => grid.showFilterPopover(columnKey, { anchor: grid.element }));
    await frame();
}
const find = <E extends HTMLElement>(selector: string) => document.querySelector<E>(`.pk-grid-filter-popover ${selector}`);
const button = (action: string) => find<HTMLButtonElement>(`[data-action="${action}"]`)!;
const field = () => find<HTMLInputElement>("input[type=text]")!;
const lines = () => find("[role=textbox]")!;
const emptyBox = () => find<HTMLInputElement>(".pk-grid-filter-empty > input")!;
const shownOp = () => find(".pk-grid-filter-head")!.lastElementChild!.textContent;
const items = () => [...document.querySelectorAll<HTMLElement>(".pk-menu-item")];
const ticked = () => [...document.querySelectorAll('.pk-grid-filter-popover [aria-checked="true"] > .pk-list-label')].map((e) => e.textContent);
const optionOf = (label: string) =>
    [...document.querySelectorAll<HTMLElement>(".pk-grid-filter-popover [role=option]")].find((e) => e.querySelector(".pk-list-label")!.textContent === label)!;
function choose(label: string): void {
    button("condition").click();
    withLayout(() => items().find((item) => item.textContent!.trim() === label)!.click());
}
function type(text: string, input: HTMLElement = field()): void {
    if (input instanceof HTMLInputElement) input.value = text;
    else input.textContent = text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
}
const press = (target: HTMLElement, init: KeyboardEventInit) =>
    target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }));
const valueOf = (grid: AVGrid<any>, key = "name") => grid.getFilters().find((filter) => filter.columnKey === key)?.value;
const chipText = (columnKey: string) => {
    const chip = document.querySelector(`.pk-grid-filter-chip[data-column-key="${columnKey}"]`)!;
    return [".pk-grid-filter-name", ".pk-grid-filter-condition"].map((part) => chip.querySelector(part)?.textContent).join(" ");
};

afterEach(() => {
    grids.splice(0).forEach((grid) => grid.destroy());
    document.body.innerHTML = "";
    vi.restoreAllMocks();
});

describe("the condition", () => {
    it("is a sentence with the name of the column, and offers the others", async () => {
        await open(textGrid({}, {}));
        expect(find(".pk-grid-filter-head")!.textContent).toBe("Nameis any of");
        button("condition").click();
        expect(items().map((item) => item.textContent!.trim())).toEqual([
            "is any of", "is none of", "contains", "doesn't contain", "contains any of", "doesn't contain any of",
            "starts with", "equals", "is empty", "is not empty",
        ]);
    });

    it.each<[string, Partial<Column<any>>, string[]]>([
        ["numbers", { dataType: "number" }, ["is any of", "is none of", "is empty", "is not empty"]],
        ["yes / no", { dataType: "boolean" }, ["is any of", "is empty", "is not empty"]],
        ["the server knows two", { filterOps: ["contains", "in"] }, ["contains", "is any of"]],
    ])("offers what fits the column: %s", async (_what, column, expected) => {
        await open(textGrid({}, column));
        button("condition").click();
        expect(items().map((item) => item.textContent!.trim())).toEqual(expected);
        expect(shownOp()).toBe(expected[0]);
    });

    it("is only a text when there is one", async () => {
        await open(textGrid({}, { filterOps: ["in"] }));
        expect(button("condition")).toBeNull();
        expect(shownOp()).toBe("is any of");
    });

    it("is also offered when the filter has it and the column doesn't", async () => {
        const grid = textGrid({ filters: [{ columnKey: "name", value: { op: "startsWith", text: "a" } }] }, { filterOps: ["in", "equals"] });
        await open(grid);
        expect(shownOp()).toBe("starts with");
        button("condition").click();
        expect(items().map((item) => item.textContent!.trim())).toEqual(["is any of", "starts with", "equals"]);
    });

    it("keeps what was entered, when another one means the same with it", async () => {
        const grid = textGrid();
        await open(grid);
        type("smith");
        choose("doesn't contain");
        expect(field().value).toBe("smith");
        choose("contains any of");
        expect(lines().textContent).toBe("smith");
        type("grace\nada", lines());
        choose("starts with");
        expect(field().value).toBe("smith");
        type("");
        choose("contains any of");
        choose("equals");
        expect(field().value).toBe("grace");
        choose("is any of");
        await frame();
        optionOf("Grace").click();
        choose("is none of");
        await frame();
        expect(ticked()).toEqual(["Grace"]);
        button("apply").click();
        expect(valueOf(grid)).toEqual({ op: "notIn", values: [{ value: "Grace", label: "Grace" }] });
    });

    const conditions: FilterCondition[] = [
        { op: "in", values: [{ value: "Grace", label: "Grace" }, { value: "gone", label: "gone" }, { value: null, label: "(null)", italic: true }] },
        { op: "notIn", values: [{ value: "a, b; c", label: "a, b; c" }] },
        { op: "contains", text: "a  b", empty: true },
        { op: "notContains", text: "smith", empty: false },
        { op: "containsAny", texts: ["ada x", "b;c"] },
        { op: "notContainsAny", texts: ["one"], empty: false },
        { op: "startsWith", text: "A" },
        { op: "equals", text: "Grace" },
        { op: "blank" },
        { op: "notBlank" },
    ];
    it.each(conditions.map((value) => [value.op, value] as const))("comes back as it was: %s", async (_op, value) => {
        const onFiltersChange = vi.fn();
        const grid = textGrid({ filters: [{ columnKey: "name", value }], onFiltersChange });
        await open(grid);
        button("apply").click();
        expect(valueOf(grid)).toEqual(value);
        expect(find("")).toBeNull();
    });
});

describe("a text", () => {
    it("has the focus, and Enter applies it", async () => {
        const grid = textGrid();
        await open(grid);
        expect(document.activeElement).toBe(field());
        expect(button("apply").disabled).toBe(true);
        type("smith ada");
        expect(button("apply").disabled).toBe(false);
        press(field(), { key: "Enter" });
        expect(valueOf(grid)).toEqual({ op: "contains", text: "smith ada" });
        expect(grid.getVisibleRows().map((row) => row.id)).toEqual([1]);
        expect(find("")).toBeNull();
    });

    it("that is empty removes the filter", async () => {
        const grid = textGrid({ filters: [{ columnKey: "name", value: "smith" }] });
        await open(grid);
        type(" ");
        press(field(), { key: "Enter" });
        expect(grid.getFilters()).toEqual([]);
    });

    it("isn't applied by the Enter that ends a composition", async () => {
        const grid = textGrid();
        await open(grid);
        type("smi");
        press(field(), { key: "Enter", isComposing: true });
        expect(grid.getFilters()).toEqual([]);
    });

    it("Enter begins a new line where there are several, and Ctrl+Enter applies them", async () => {
        const grid = textGrid();
        await open(grid);
        choose("contains any of");
        type("grace\n\n  ada ", lines());
        press(lines(), { key: "Enter" });
        expect(grid.getFilters()).toEqual([]);
        press(lines(), { key: "Enter", ctrlKey: true });
        expect(valueOf(grid)).toEqual({ op: "containsAny", texts: ["grace", "ada"] });
    });

    it("“is empty” needs none", async () => {
        const grid = textGrid();
        await open(grid);
        choose("is empty");
        expect(field()).toBeNull();
        expect(document.activeElement).toBe(button("apply"));
        button("apply").click();
        expect(valueOf(grid)).toEqual({ op: "blank" });
        expect(grid.getVisibleRows().map((row) => row.id)).toEqual([4]);
    });
});

describe("rows without a value", () => {
    it("can be taken in or left out, when there are some", async () => {
        const grid = textGrid();
        await open(grid);
        expect(emptyBox().parentElement!.hidden).toBe(false);
        expect(emptyBox().checked).toBe(false);
        choose("doesn't contain");
        expect(emptyBox().checked).toBe(true);
        emptyBox().click();
        type("smith");
        button("apply").click();
        expect(valueOf(grid)).toEqual({ op: "notContains", text: "smith", empty: false });
        expect(grid.getVisibleRows().map((row) => row.id)).toEqual([3]);
    });

    it.each([
        ["there are none", {}, "status", true],
        ["a server filters", { externalFilter: true }, "status", false],
    ])("the checkbox, when %s", async (_what, options, key, isHidden) => {
        await open(textGrid(options), key);
        choose("contains");
        expect(emptyBox().parentElement!.hidden).toBe(isHidden);
    });
});

describe("the list of values", () => {
    const search = () => find<HTMLInputElement>("input[type=search]")!;
    function paste(text: string): void {
        const event = new Event("paste", { bubbles: true, cancelable: true });
        Object.assign(event, { clipboardData: { getData: () => text } });
        search().dispatchEvent(event);
    }

    it("says how many rows have each value, but not when each has one", async () => {
        const trailing = () => [...document.querySelectorAll(".pk-grid-filter-popover [role=option] > .pk-list-trailing")].map((e) => e.textContent);
        const grid = textGrid();
        await open(grid, "status");
        expect(trailing().sort()).toEqual(["1", "1", "2"]);
        await open(grid, "id");
        expect(trailing()).toEqual([]);
    });

    it("takes a pasted column, with values that no row has", async () => {
        const grid = textGrid();
        await open(grid, "status");
        withLayout(() => paste("OPEN\r\nlater, maybe\r\n\r\ndone\t"));
        await frame();
        expect(ticked().sort()).toEqual(["done", "later, maybe", "open"]);
        button("apply").click();
        expect(valueOf(grid, "status").values.map((option: any) => option.value).sort()).toEqual(["done", "later, maybe", "open"]);
        expect(grid.getVisibleRows()).toHaveLength(3);
    });

    it("leaves a single pasted value to the search", async () => {
        await open(textGrid(), "status");
        paste("open");
        expect(ticked()).toEqual([]);
    });

    it("offers to add what nothing was found for, with Enter too", async () => {
        const grid = textGrid();
        await open(grid, "status");
        type("op", search());
        expect(find<HTMLElement>(".pk-grid-filter-add")!.hidden).toBe(true);
        type("later", search());
        expect(find<HTMLElement>(".pk-grid-filter-add")!.hidden).toBe(false);
        expect(find(".pk-grid-filter-add")!.textContent).toBe("Add “later”");
        withLayout(() => press(search(), { key: "Enter" }));
        await frame();
        expect(search().value).toBe("");
        expect(ticked()).toEqual(["later"]);
    });

    it.each<[string, Partial<Column<any>>, string, unknown]>([
        ["a number", { dataType: "number" }, "12", 12],
        ["no number", { dataType: "number" }, "twelve", undefined],
        ["a date", { displayFormat: "date" }, "tomorrow", undefined],
    ])("adds only what can be in the cells: %s", async (_what, column, text, value) => {
        const grid = textGrid({}, column);
        await open(grid);
        type(text, search());
        const add = find<HTMLButtonElement>(".pk-grid-filter-add")!;
        expect(add.hidden).toBe(value === undefined);
        if (value === undefined) return;
        withLayout(() => add.click());
        button("apply").click();
        expect(valueOf(grid).values).toEqual([{ value, label: text }]);
    });

    it("Enter in the search ticks what is highlighted", async () => {
        const grid = textGrid();
        await open(grid, "status");
        type("wait", search());
        press(search(), { key: "Enter" });
        press(search(), { key: "Enter", ctrlKey: true });
        expect(valueOf(grid, "status").values).toEqual([{ value: "waiting", label: "waiting" }]);
    });
});

describe("filterLabel", () => {
    it("replaces the chip's text for a text filter, and describeFilter agrees", () => {
        const grid = textGrid({
            filters: [{ columnKey: "name", value: { op: "blank" } }],
            filterLabel: (filter) =>
                filter.value.op === "blank"
                    ? "has no value"
                    : undefined,
        });
        expect(chipText("name")).toBe("Name: has no value");
        const [filter] = grid.getFilters();
        expect(grid.describeFilter(filter)).toEqual({
            name: "Name",
            values: "has no value",
            title: "Name: has no value",
        });
    });

    it("replaces the chip's text for an options filter, receiving the built-in text", () => {
        const seen: string[] = [];
        textGrid({
            filters: [{ columnKey: "status", value: ["open", "done"] }],
            filterLabel: (_filter, column, defaultText) => {
                seen.push(`${String(column?.key)}|${defaultText}`);
                return "either";
            },
        });
        expect(seen[0]).toBe("status|open, done");
        expect(chipText("status")).toBe("status: either");
    });

    it("undefined keeps the built-in text", () => {
        textGrid({
            filters: [{ columnKey: "name", value: "smith" }],
            filterLabel: () => undefined,
        });
        expect(chipText("name")).toBe("Name: contains \"smith\"");
    });

    it("runs after a custom definition's label and receives it", () => {
        create<Row>({
            rows,
            filterBar: true,
            columns: [
                {
                    key: "id",
                    name: "Id",
                    filter: {
                        name: "min",
                        create: () => ({ element: document.createElement("div"), getValue: () => 2 }),
                        match: (value: number, row: Row) => row.id >= value,
                        label: (value: number) => `≥ ${value}`,
                    },
                },
                { key: "name" },
            ],
            filters: [{ columnKey: "id", value: 3 }],
            filterLabel: (_f, _c, defaultText) => `at least ${defaultText.replace("≥ ", "")}`,
        });
        expect(chipText("id")).toBe("Id: at least 3");
    });

    it("a throw warns naming the column and the chip shows the default", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        textGrid({
            filters: [{ columnKey: "name", value: "smith" }],
            filterLabel: () => {
                throw new Error("boom");
            },
        });
        expect(chipText("name")).toBe("Name: contains \"smith\"");
        expect(warn).toHaveBeenCalled();
        expect(String(warn.mock.calls[0][0])).toMatch(/filterLabel.*"name"/);
    });

    it("a changed answer rebuilds the chip on the next refresh", () => {
        let word = "first";
        const grid = textGrid({
            filters: [{ columnKey: "name", value: "smith" }],
            filterLabel: () => word,
        });
        expect(chipText("name")).toBe("Name: first");
        word = "second";
        // Any filters change redraws the bar; the signature differs, so the chip is rebuilt.
        grid.setFilters([{ columnKey: "name", value: "smithee" }]);
        expect(chipText("name")).toBe("Name: second");
    });

    it("can be set later through setOptions", () => {
        const grid = textGrid({ filters: [{ columnKey: "name", value: "smith" }] });
        expect(chipText("name")).toBe("Name: contains \"smith\"");
        grid.setOptions({ filterLabel: () => "later" });
        grid.setFilters([{ columnKey: "name", value: "smith" }, { columnKey: "status", value: ["open"] }]);
        expect(chipText("name")).toBe("Name: later");
    });
});

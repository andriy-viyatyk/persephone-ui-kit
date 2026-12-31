// @vitest-environment happy-dom
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import * as grid from "@persephone-ui/av-grid";
import * as core from "@persephone-ui/core";
import * as viewer from "@persephone-ui/markdown-viewer";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { examplesIn, pagesIn, proseOf, read, ROOTS, runExample } from "./examples.js";

// Whether the pages for agents are right: every link leads somewhere, every example runs, and nothing is left out.
// The examples of the Markdown viewer run in viewerPages.test.ts.
const pages = ROOTS.flatMap(pagesIn);

/** As the links to headings are made. */
const anchorOf = (heading: string) => heading.toLowerCase().replace(/[^\p{L}\d\s_-]/gu, "").trim().replace(/\s/g, "-");
const anchorsOf = (path: string) => [...read(path).matchAll(/^#+ (.*)$/gm)].map(([, heading]) => anchorOf(heading!));

describe("links", () => {
    test.for(pages)("%s", (path) => {
        const wrong = [...proseOf(path).matchAll(/\]\(([^)\s]+)\)/g)]
            .map(([, link]) => link!)
            .filter((link) => !link.startsWith("http"))
            .filter((link) => {
                const [file, anchor] = link.split("#");
                const target = file ? join(dirname(path), file) : path;
                return !existsSync(target) || (anchor && !anchorsOf(target).includes(anchor));
            });
        expect(wrong).toEqual([]);
    });

    test("every page is in an index", () => {
        const linked = ROOTS.flatMap((root) => [...read(`${root}/index.md`).matchAll(/\]\(([^)#\s]+)/g)].map(([, link]) => join(root, link!).replaceAll("\\", "/")));
        const others = pages.filter((page) => !page.endsWith("/index.md") && !linked.includes(page));
        expect(others).toEqual(["packages/av-grid/docs/api-types.md"]); // in api.md
    });
});

describe("nothing is left out", () => {
    const text = (root: string) => pages.filter((page) => page.startsWith(root)).map(read).join("\n");
    const missingIn = (root: string, names: string[]) => {
        const all = text(root);
        return names.filter((name) => !new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(all));
    };
    const variablesOf = (css: string) => [...new Set([...css.matchAll(/^\s*(--pk-[\w-]+):/gm)].map(([, name]) => name!))];

    test("exports", () => {
        expect(missingIn(ROOTS[0]!, Object.keys(core))).toEqual([]);
        expect(missingIn(ROOTS[1]!, Object.keys(grid))).toEqual([]);
        expect(missingIn(ROOTS[2]!, Object.keys(viewer))).toEqual([]);
    });
    test("variables", () => {
        expect(missingIn(ROOTS[0]!, variablesOf(read("packages/core/src/theme/theme.css")))).toEqual([]);
        expect(missingIn(ROOTS[1]!, variablesOf(read("packages/av-grid/src/grid.css")).filter((name) => name.startsWith("--pk-grid-")))).toEqual([]);
        const styles = read("packages/markdown-viewer/src/markdown.css") + read("packages/markdown-viewer/src/code.css");
        const used = [...new Set([...styles.matchAll(/--pk-(?:markdown|code)-[a-z]+/g)].map(([name]) => name))];
        expect(used.length).toBeGreaterThan(7);
        expect(missingIn(ROOTS[2]!, used)).toEqual([]);
    });
    test("options and columns of the grid are in a page with an example, not only in api.md", () => {
        const written = pages.filter((page) => page.startsWith(ROOTS[1]!) && !/\/api/.test(page)).map(read).join("\n");
        const api = read(`${ROOTS[1]}/api.md`);
        const names = [...api.matchAll(/^ {4}(?:static |readonly )*(\w+)\??(?:<[^(]*>)?[:(]/gm)].map(([, name]) => name!);
        // Rarely needed, or said by their name.
        const enough = ["overscanRow", "overscanColumn", "className", "addRowLabel", "version", "model", "render", "onColumnResize", "addRow", "addColumns", "addColumn", "deleteColumns", "deleteSelectedRows", "getSearchString", "setSearchString", "isFiltered", "getFilterBar", "isDestroyed"];
        expect(names.length).toBeGreaterThan(150);
        expect(names.filter((name) => !enough.includes(name) && !new RegExp(`\\b${name}\\b`).test(written))).toEqual([]);
    });
    test("options of the Markdown viewer are in an example, not only in api.md", () => {
        const props = /interface MarkdownViewerProps \{\n([\s\S]*?)\n\}/.exec(read(`${ROOTS[2]}/api.md`))![1]!;
        const names = [...props.matchAll(/^ {4}(\w+)\??:/gm)].map(([, name]) => name!);
        const code = examplesIn(pagesIn(ROOTS[2])).map((example) => example.code).join("\n");
        expect(names.length).toBeGreaterThan(7);
        expect(names.filter((name) => !new RegExp(`\\b${name}\\b`).test(code))).toEqual([]);
    });
});

describe("examples", () => {
    const tickets = (count: number) =>
        Array.from({ length: count }, (_, i) => ({
            id: i + 1,
            title: ["Tabs lose their order", "Slow start", "Wrong colour in the menu"][i % 3] + " " + (i + 1),
            owner: ["Ada", "Alan", "Grace", "Linus", null][i % 5],
            state: ["open", "waiting", "closed"][i % 3],
            hours: (i * 13) % 40,
            created: `2026-03-${String((i % 28) + 1).padStart(2, "0")}`,
            isUrgent: i % 4 === 0,
            tags: ["bug", "idea", "docs"].filter((_, at) => (i >> at) % 2 === 1),
        }));

    let warnings: string[];
    const defaults = { ...core.dateDefaults };
    const texts = { ...core.texts };
    beforeEach(() => {
        warnings = [];
        for (const type of ["warn", "error"] as const) vi.spyOn(console, type).mockImplementation((...args) => void warnings.push(args.join(" ")));
        vi.spyOn(console, "log").mockImplementation(() => {});
    });
    afterEach(() => {
        Object.assign(core.dateDefaults, defaults);
        Object.assign(core.texts, texts);
        document.body.replaceChildren();
        vi.restoreAllMocks();
    });

    // An example that asks for places needs a real layout, which there is none of here.
    test.for(examplesIn([...pagesIn(ROOTS[0]), ...pagesIn(ROOTS[1])]).filter(({ code }) => !code.includes("getBoundingClientRect")))("$name", async ({ html, code }) => {
        const root = document.createElement("div");
        root.innerHTML = html.replace(/<script[\s\S]*?<\/script>/g, ""); // the example is its script
        const [element, other, toolbar] = [0, 1, 2].map(() => document.createElement("div"));
        document.body.append(root, element!, other!, toolbar!);
        const rows = tickets(300);
        const columns = [
            { key: "id", name: "#", width: 80, dataType: "number", pinned: "left" },
            { key: "title", name: "Title", width: "100%" },
            { key: "state", name: "State", width: 110 },
            { key: "hours", name: "Hours", width: 90, dataType: "number" },
            { key: "created", name: "Created", width: 120, displayFormat: "date" },
        ] as grid.Column[];
        const nothing = () => {};
        const server = async (path: string) => ({ values: ["open", "closed"], hasMore: false, rows: path === "/tickets" ? tickets(50) : [] });
        // The question of the kit in a page of its own, and a server in the pages about one.
        const ask = code.includes('ask("/') || code.includes("ask(`/") ? server : core.ask;
        const scope = {
            ...grid,
            ...core,
            ask,
            root,
            element,
            toolbar,
            rows,
            columns,
            grid: grid.AVGrid.create(other!, { rows, columns, editable: true }),
            search: document.createElement("input"),
            save: nothing,
            open: nothing,
            showCount: nothing,
            showDetails: nothing,
        };
        await runExample(code, scope, 20);
        expect(warnings).toEqual([]);
    });
});

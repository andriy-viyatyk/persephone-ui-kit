// @vitest-environment happy-dom
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import * as advanced from "@persephone-ui/advanced";
import * as grid from "@persephone-ui/av-grid";
import * as core from "@persephone-ui/core";
import * as dates from "@persephone-ui/dates";
import * as viewer from "@persephone-ui/markdown-viewer";
import * as engine from "@persephone-ui/render-grid";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ADVANCED, CORE, DATES, examplesIn, GRID, pagesIn, proseOf, read, ROOTS, runExample, VIEWER } from "./examples.js";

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

// A name that is only a type ends the whole script of a page without a build.
test("what the pages import is there at run time", () => {
    const packages: Record<string, object> = { core, dates, advanced, "av-grid": grid, "markdown-viewer": viewer, "render-grid": engine };
    const imports = [...pages, ...pagesIn("packages/render-grid/docs")].flatMap((page) =>
        [...read(page).matchAll(/import (type )?\{([^}]*)\} from "@persephone-ui\/([\w-]+)"/g)]
            .filter(([, isType]) => !isType)
            .flatMap(([, , names, from]) => names!.split(",").map((name) => ({ page, from: from!, name: name.trim().split(" as ")[0]! }))),
    );
    expect(imports.length).toBeGreaterThan(50);
    expect(imports.filter(({ name, from }) => name && !name.startsWith("type ") && !(name in packages[from]!))).toEqual([]);
});

describe("nothing is left out", () => {
    const text = (root: string) => pages.filter((page) => page.startsWith(root)).map(read).join("\n");
    const missingIn = (root: string, names: string[]) => {
        const all = text(root);
        return names.filter((name) => !new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(all));
    };
    /** The CSS variables that a package writes or reads, and the files where each one is. */
    const variablesIn = (folder: string) => {
        const found = new Map<string, string>();
        const files = readdirSync(folder, { recursive: true, encoding: "utf8" }).filter((path) => /\.(css|ts)$/.test(path) && !path.endsWith(".test.ts"));
        for (const file of files) {
            const source = read(`${folder}/${file}`);
            const names = file.endsWith(".css") ? /(?<![\w-])--[a-z_](?:[\w-]*\w)?(?![\w-])/gi : /(?<=["'`]|var\()--[a-z_](?:[\w-]*\w)?(?![\w-])/gi;
            for (const [name] of source.matchAll(names)) found.set(name, file);
        }
        return found;
    };

    test("exports", () => {
        expect(missingIn(CORE, Object.keys(core))).toEqual([]);
        expect(missingIn(DATES, Object.keys(dates))).toEqual([]);
        expect(missingIn(ADVANCED, Object.keys(advanced))).toEqual([]);
        expect(missingIn(GRID, Object.keys(grid))).toEqual([]);
        expect(missingIn(VIEWER, Object.keys(viewer))).toEqual([]);
    });
    // A page may have a variable of the same name, and variables are inherited: `--width` around a checkbox would change its size.
    describe("variables: --pk-… is for pages and described, --_pk-… belongs to the kit alone", () => {
        test.for([CORE, DATES, ADVANCED, GRID, VIEWER, "packages/render-grid/docs"])("%s", (root) => {
            const names = [...variablesIn(root.replace(/docs$/, "src"))];
            expect(names.filter(([name]) => !/^--(p|pk|_pk)-\w/.test(name))).toEqual([]);
            const described = text(CORE) + text(root);
            const isIn = (name: string) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(described);
            expect(names.filter(([name]) => name.startsWith("--pk-") && !isIn(name))).toEqual([]);
            expect(names.filter(([name]) => name.startsWith("--_pk-") && isIn(name))).toEqual([]);
        });
    });
    test("fixed names of parts, in testing.md", () => {
        const names = [CORE, DATES, ADVANCED, GRID, VIEWER].flatMap((root) => {
            const folder = root.replace(/docs$/, "src");
            const files = readdirSync(folder, { recursive: true, encoding: "utf8" }).filter((path) => /(?<!\.(test|story))\.ts$/.test(path));
            return files.flatMap((file) => [...read(`${folder}/${file}`).matchAll(/dataset\.name = "([\w-]+)"/g)].map(([, name]) => name!));
        });
        const described = read(`${CORE}/testing.md`);
        expect(names.length).toBeGreaterThan(10);
        expect(names.filter((name) => !described.includes(`\`${name}\``))).toEqual([]);
    });
    test("options and columns of the grid are in a page with an example, not only in api.md", () => {
        const written = pages.filter((page) => page.startsWith(GRID) && !/\/api/.test(page)).map(read).join("\n");
        const api = read(`${GRID}/api.md`);
        const names = [...api.matchAll(/^ {4}(?:static |readonly )*(\w+)\??(?:<[^(]*>)?[:(]/gm)].map(([, name]) => name!);
        // Rarely needed, or said by their name.
        const enough = ["overscanRow", "overscanColumn", "className", "addRowLabel", "version", "model", "render", "onColumnResize", "addRow", "addColumns", "addColumn", "deleteColumns", "deleteSelectedRows", "getSearchString", "setSearchString", "isFiltered", "getFilterBar", "isDestroyed"];
        expect(names.length).toBeGreaterThan(150);
        expect(names.filter((name) => !enough.includes(name) && !new RegExp(`\\b${name}\\b`).test(written))).toEqual([]);
    });
    test("options of the Markdown viewer are in an example, not only in api.md", () => {
        const props = /interface MarkdownViewerProps \{\n([\s\S]*?)\n\}/.exec(read(`${VIEWER}/api.md`))![1]!;
        const names = [...props.matchAll(/^ {4}(\w+)\??:/gm)].map(([, name]) => name!);
        const code = examplesIn(pagesIn(VIEWER)).map((example) => example.code).join("\n");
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
    const defaults = { ...dates.dateDefaults };
    const texts = [core.texts, dates.dateTexts, advanced.advancedTexts].map((own) => ({ own, before: { ...own } }));
    beforeEach(() => {
        warnings = [];
        for (const type of ["warn", "error"] as const) vi.spyOn(console, type).mockImplementation((...args) => void warnings.push(args.join(" ")));
        vi.spyOn(console, "log").mockImplementation(() => {});
    });
    afterEach(() => {
        Object.assign(dates.dateDefaults, defaults);
        for (const { own, before } of texts) Object.assign(own, before);
        document.body.replaceChildren();
        vi.restoreAllMocks();
    });

    // An example that asks for places needs a real layout, which there is none of here.
    test.for(examplesIn([CORE, DATES, ADVANCED, GRID].flatMap(pagesIn)).filter(({ code }) => !code.includes("getBoundingClientRect")))("$name", async ({ html, code }) => {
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
            ...dates,
            ...advanced,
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

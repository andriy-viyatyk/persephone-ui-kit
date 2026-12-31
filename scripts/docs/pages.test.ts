// @vitest-environment happy-dom
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import * as grid from "@persephone-ui/av-grid";
import * as core from "@persephone-ui/core";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Whether the pages for agents are right: every link leads somewhere, every example runs, and nothing is left out.
const ROOTS = ["packages/core/docs", "packages/av-grid/docs"];
const read = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");
const pages = ROOTS.flatMap((root) =>
    readdirSync(root, { recursive: true, encoding: "utf8" })
        .filter((path) => path.endsWith(".md"))
        .map((path) => `${root}/${path.replaceAll("\\", "/")}`),
);

/** As the links to headings are made. */
const anchorOf = (heading: string) => heading.toLowerCase().replace(/[^\p{L}\d\s_-]/gu, "").trim().replace(/\s/g, "-");
const anchorsOf = (path: string) => [...read(path).matchAll(/^#+ (.*)$/gm)].map(([, heading]) => anchorOf(heading!));

describe("links", () => {
    test.for(pages)("%s", (path) => {
        const wrong = [...read(path).matchAll(/\]\(([^)\s]+)\)/g)]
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
    });
    test("variables", () => {
        expect(missingIn(ROOTS[0]!, variablesOf(read("packages/core/src/theme/theme.css")))).toEqual([]);
        expect(missingIn(ROOTS[1]!, variablesOf(read("packages/av-grid/src/grid.css")).filter((name) => name.startsWith("--pk-grid-")))).toEqual([]);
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
});

describe("examples", () => {
    interface Example {
        name: string;
        html: string;
        code: string;
    }

    /** The scripts of the pages written by hand, each with the HTML right before it. */
    const examples: Example[] = pages
        .filter((page) => !page.includes("/components/"))
        .flatMap((page) => {
            const blocks = [...read(page).matchAll(/```(\w+)\n([\s\S]*?)```/g)].map(([, language, code]) => ({ language, code: code! }));
            return blocks.flatMap(({ language, code }, index) => {
                const before = blocks[index - 1];
                return language === "js" ? [{ name: `${page} ${index + 1}`, html: before?.language === "html" ? before.code : "", code }] : [];
            });
        });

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
    test.for(examples.filter(({ code }) => !code.includes("getBoundingClientRect")))("$name", async ({ html, code }) => {
        const root = document.createElement("div");
        root.innerHTML = html;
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
        const body = code.replace(/^import .*$/gm, "").replace(/;\n {4}\{ "imports"[\s\S]*/, "");
        const run = new Function(...Object.keys(scope), `return (async () => { ${body}\n })()`);
        await run(...Object.values(scope));
        await new Promise((done) => setTimeout(done, 20));
        expect(warnings).toEqual([]);
    });
});

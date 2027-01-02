// @vitest-environment happy-dom
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import * as advanced from "@persephone-ui/advanced";
import * as grid from "@persephone-ui/av-grid";
import * as core from "@persephone-ui/core";
import * as dates from "@persephone-ui/dates";
import * as viewer from "@persephone-ui/markdown-viewer";
import * as engine from "@persephone-ui/render-grid";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// The files that a board copies, made as `npm run build:board` does it. The build itself checks what they import and load.
const LONG = 60_000;
let folder: string;
const build = () => execFileSync(process.execPath, ["scripts/board/build.mjs", folder], { encoding: "utf8", stdio: "pipe" });
const read = (file: string) => readFileSync(join(folder, file), "utf8");

beforeAll(() => {
    mkdirSync("dist", { recursive: true });
    folder = mkdtempSync(resolve("dist/board-test-"));
    build();
}, LONG);
afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe("the files for boards", () => {
    test.for([
        ["render-grid", engine],
        ["core", core],
        ["dates", dates],
        ["advanced", advanced],
        ["av-grid", grid],
        ["markdown-viewer", viewer],
    ] as const)("%s.js has the same exports as the package", async ([name, source]) => {
        const built = (await import(/* @vite-ignore */ pathToFileURL(join(folder, `${name}.js`)).href)) as object;
        expect(Object.keys(built).sort()).toEqual(Object.keys(source).sort());
    });

    test("each file says what it is", () => {
        const files = readdirSync(folder).filter((file) => /\.(js|css)$/.test(file));
        expect(files).toHaveLength(11);
        for (const file of files) expect(read(file).split("\n")[0]).toMatch(/^\/\*! Persephone UI kit: [\w-]+ \d+\.\d+\.\d+, [0-9a-f]{7}( and changes)?, MIT \*\/$/);
        expect(read("VERSION.txt")).toMatch(/^Commit: [0-9a-f]{40}/m);
    });

    test("packages.json has all files, and what a package needs comes before it or is core", () => {
        const { packages, always, commit } = JSON.parse(read("packages.json")) as { packages: { name: string; files: string[]; needs: string[] }[]; always: string[]; commit: string };
        expect([...packages.flatMap(({ files }) => files), ...always, "packages.json"].sort()).toEqual(readdirSync(folder).sort());
        expect(read("VERSION.txt")).toContain(commit);
        const names = packages.map(({ name }) => name);
        for (const { name, needs } of packages) for (const need of needs) expect(names.indexOf(need)).toBeLessThan(names.indexOf(name));
    });

    test("the slider keeps its timeline: the minifier doesn't put it into the shorthand, which no browser reads", () => {
        const styles = read("core.css");
        expect(styles).toContain("animation-timeline:--_pk-slider");
        expect(styles).not.toMatch(/animation:[^;}]*--_pk-slider/);
    });

    test("all licenses are there", () => {
        expect(read("LICENSE.txt")).toContain("MIT License");
        for (const name of ["dompurify", "highlight.js", "marked"]) expect(read("markdown-viewer.licenses.md")).toContain(`## ${name} `);
    });

    test("a second build replaces the first, and a folder with other files stays as it is", () => {
        build();
        writeFileSync(join(folder, "app.js"), "mine");
        expect(build).toThrow(/app\.js/);
        expect(read("app.js")).toBe("mine");
        expect(read("core.js").length).toBeGreaterThan(100_000);
        rmSync(join(folder, "app.js"));
    }, LONG);
});

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** What a board copies for each package. */
export const FILES = {
    "render-grid": ["render-grid.js"],
    core: ["core.js", "core.css"],
    dates: ["dates.js", "dates.css"],
    advanced: ["advanced.js", "advanced.css"],
    "av-grid": ["av-grid.js", "av-grid.css"],
    "markdown-viewer": ["markdown-viewer.js", "markdown-viewer.css", "markdown-viewer.licenses.md"],
};
export const PACKAGES = Object.keys(FILES);

/** What a package imports, all the way down. */
export const NEEDS = {
    "render-grid": [],
    core: ["render-grid"],
    dates: ["core", "render-grid"],
    advanced: ["core", "render-grid"],
    "av-grid": ["core", "render-grid", "dates", "advanced"],
    "markdown-viewer": ["core", "render-grid"],
};

const PURPOSE = {
    "render-grid": "the engine below lists and grid, which core needs",
    core: "theme, icons and the basic components",
    dates: "fields and calendars for dates and times",
    advanced: "tabs, find bar, path, tags, number range, minimap and other larger components",
    "av-grid": "the data grid",
    "markdown-viewer": "shows Markdown: a document, a chat, the answer of an agent",
};

/** For a program that copies the files into boards: what there is, in the order of the stylesheets. */
export function packagesJson({ version, commit, date, isChanged, repository }) {
    const packages = PACKAGES.map((name) => ({ name, purpose: PURPOSE[name], files: FILES[name], needs: NEEDS[name] }));
    return `${JSON.stringify({ version, commit, date, isChanged, repository, always: ["VERSION.txt", "LICENSE.txt"], packages }, null, 4)}\n`;
}

export function versionText({ version, commit, date, isChanged, repository }) {
    return `Persephone UI kit ${version}
Commit: ${commit}${isChanged ? ", with changes that were never committed" : ""}
Date: ${date}
License: MIT, see LICENSE.txt. What is in markdown-viewer.js besides: markdown-viewer.licenses.md.

These files belong together. Never change one, and never replace only some of them: take all from the same version.
A board needs core.js, core.css and render-grid.js; the others only when it uses them. av-grid.* needs dates.* and advanced.* too.

How to use this version: ${repository}/blob/${commit}/packages/core/docs/index.md
What has changed since:  ${repository}/blob/main/CHANGELOG.md, entries after the date above
`;
}

const importsOf = (code) => [...code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["']([^"'\n]+)["']/g)].map(([, path]) => path);
const beginningOf = (code) => code.slice(0, code.search(/;(?!import\b|\s*import\b)/) + 1);

/** What would break in a board: a missing file, an import that a browser can't resolve, something that is loaded from elsewhere. */
export function problemsIn(folder) {
    const problems = [];
    const files = readdirSync(folder);
    for (const file of [...Object.values(FILES).flat(), "VERSION.txt", "LICENSE.txt"]) if (!files.includes(file)) problems.push(`${file} is missing`);
    for (const file of files) {
        const text = readFileSync(join(folder, file), "utf8");
        if (file.endsWith(".js")) {
            for (const path of importsOf(beginningOf(text))) if (!path.startsWith("./") || !existsSync(join(folder, path))) problems.push(`${file} imports ${path}`);
            if (/["']@persephone-ui\//.test(text)) problems.push(`${file} has the name of a package`);
            const name = file.slice(0, -".js".length);
            for (const path of importsOf(beginningOf(text))) if (!NEEDS[name]?.includes(path.slice(2, -".js".length))) problems.push(`${name} needs ${path}, and NEEDS doesn't say so`);
        }
        if (file.endsWith(".css")) for (const [found] of text.matchAll(/@import[^;]*|url\((?!["']?(?:data:|#))[^)]*\)/g)) problems.push(`${file} loads ${found}`);
    }
    return problems;
}

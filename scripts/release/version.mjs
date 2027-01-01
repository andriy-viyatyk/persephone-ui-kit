// `npm run release:version 0.2.0`: writes the version everywhere it stands. Commit and tag: docs/releasing.md.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { manifestPath, PACKAGES, root } from "./packages.ts";

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version ?? "")) {
    console.error("Give the new version, such as 0.2.0");
    process.exit(1);
}

function replaceIn(path, pattern, replacement) {
    const text = readFileSync(path, "utf8");
    if (!text.match(pattern)) throw new Error(`${path} has no version to replace`);
    writeFileSync(path, text.replace(pattern, replacement));
}

for (const path of [`${root}package.json`, `${root}apps/storybook/package.json`, ...PACKAGES.map(manifestPath)])
    replaceIn(path, /("version"|"@persephone-ui\/[\w-]+"): "\d[^"]*"/g, `$1: "${version}"`);
// Strings in the code: a page can't read a package.json.
for (const path of ["render-grid/src/index.ts", "av-grid/src/index.ts", "av-grid/src/AVGrid.ts"])
    replaceIn(`${root}packages/${path}`, /\bversion = "[^"]*"/, `version = "${version}"`);

const run = (command) => execSync(command, { cwd: root, stdio: "inherit" });
run("npm install --package-lock-only --ignore-scripts");
run("npm run docs"); // two pages of the grid quote the version

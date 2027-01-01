// Publishes all packages, each after those that it needs. A version that npm has already is left out, so a run that stopped halfway can be repeated.
// Arguments go to `npm publish`: `--dry-run`, or `--provenance` in the workflow.
import { execFileSync, execSync } from "node:child_process";
import { manifestPath, PACKAGES, readManifest, root } from "./packages.ts";

const args = process.argv.slice(2);

/** Only "not found" means that it isn't there: with any other error npm may have it, and nothing may be published on a guess. */
function isOnNpm(id) {
    try {
        return execSync(`npm view ${id} version`, { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" }).trim() !== "";
    } catch (error) {
        if (String(error.stderr).includes("E404")) return false;
        throw error;
    }
}

for (const name of PACKAGES) {
    const { name: fullName, version } = readManifest(manifestPath(name));
    const id = `${fullName}@${version}`;
    if (isOnNpm(id)) {
        console.log(`${id} is on npm already`);
        continue;
    }
    console.log(`\n${id}`);
    execFileSync("npm", ["publish", "-w", fullName, ...args], { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
}

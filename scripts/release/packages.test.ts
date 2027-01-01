import { existsSync, readdirSync, readFileSync } from "node:fs";
import { AVGrid, version as gridVersion } from "@persephone-ui/av-grid";
import { version as engineVersion } from "@persephone-ui/render-grid";
import { describe, expect, test } from "vitest";
import { manifestPath, PACKAGES, readManifest, root, SCOPE } from "./packages.js";

const { version } = readManifest(`${root}package.json`);

/** Names of packages that the source imports, without tests and stories. */
function importedPackages(name: string): string[] {
    const src = `${root}packages/${name}/src`;
    const files = (readdirSync(src, { recursive: true }) as string[]).filter((file) => /\.ts$/.test(file) && !/\.(test|story)\.ts$|stories|test-/.test(file));
    const names = files.flatMap((file) =>
        [...readFileSync(`${src}/${file}`, "utf8").matchAll(/^(?:import|export)\b[^;]*?from "([^."][^"]*)"/gm)].map(([, from = ""]) =>
            from.split("/").slice(0, from.startsWith("@") ? 2 : 1).join("/")));
    return [...new Set(names)];
}

test("every package in packages/ is published", () => {
    expect(readdirSync(`${root}packages`).filter((name) => existsSync(manifestPath(name))).sort()).toEqual([...PACKAGES].sort());
});

test("the version in the code is that of the packages", () => {
    expect([gridVersion, AVGrid.version, engineVersion]).toEqual([version, version, version]);
});

describe.each(PACKAGES)("%s", (name) => {
    const manifest = readManifest(manifestPath(name));
    const dependencies = manifest.dependencies ?? {};

    test("has the common version, also of the packages that it needs, which are published before it", () => {
        expect(manifest.version).toBe(version);
        for (const [needed, range] of Object.entries(dependencies).filter(([needed]) => needed.startsWith(SCOPE))) {
            expect(range).toBe(version);
            expect(PACKAGES.indexOf(needed.slice(SCOPE.length))).toBeLessThan(PACKAGES.indexOf(name));
            expect(PACKAGES).toContain(needed.slice(SCOPE.length));
        }
    });

    test("names every package that it imports", () => {
        expect(Object.keys(dependencies)).toEqual(expect.arrayContaining(importedPackages(name)));
    });

    test("can be published", () => {
        expect(manifest.private).toBeUndefined();
        expect(manifest.publishConfig).toEqual({ access: "public" });
        expect(manifest.repository?.directory).toBe(`packages/${name}`);
        for (const file of ["README.md", "LICENSE"]) expect(existsSync(`${root}packages/${name}/${file}`), file).toBe(true);
    });
});

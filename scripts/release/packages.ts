import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../..", import.meta.url));

/** The packages on npm, each after those that it needs. All have the same version. */
export const PACKAGES = ["render-grid", "core", "dates", "advanced", "av-grid", "markdown-viewer"];

export const SCOPE = "@persephone-ui/";

export const manifestPath = (name: string): string => `${root}packages/${name}/package.json`;

interface Manifest {
    name: string;
    version: string;
    private?: boolean;
    dependencies?: Record<string, string>;
    publishConfig?: object;
    repository?: { directory?: string };
}

export const readManifest = (path: string): Manifest => JSON.parse(readFileSync(path, "utf8"));

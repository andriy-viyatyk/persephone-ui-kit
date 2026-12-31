import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The viewer together with its libraries in one file, for a page without a build: a browser can't load highlight.js from its package. */
export default defineConfig({
    root: at("."),
    build: {
        target: "es2023",
        minify: true,
        emptyOutDir: false, // the other build has written there
        license: { fileName: "third-party-licenses.md" },
        lib: { entry: { "markdown-viewer": at("./src/index.ts") }, formats: ["es"] },
        rolldownOptions: { external: ["@persephone-ui/core"] },
    },
});

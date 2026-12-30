import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
    root: at("."),
    build: {
        target: "es2023",
        minify: false,
        cssCodeSplit: true, // otherwise a stylesheet can't be an entry
        lib: { entry: { index: at("./src/index.ts"), core: at("./src/index.css") }, formats: ["es"] },
        rolldownOptions: { external: ["@persephone-ui/render-grid"], output: { assetFileNames: "[name][extname]" } },
    },
});

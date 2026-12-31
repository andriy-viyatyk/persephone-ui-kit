import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
    root: at("."),
    build: {
        target: "es2023",
        minify: false,
        cssCodeSplit: true, // otherwise a stylesheet can't be an entry
        lib: { entry: { index: at("./src/index.ts"), "markdown-viewer": at("./src/index.css") }, formats: ["es"] },
        rolldownOptions: {
            external: ["@persephone-ui/core", "dompurify", "marked", /^highlight\.js/],
            output: { assetFileNames: "[name][extname]" },
        },
    },
});

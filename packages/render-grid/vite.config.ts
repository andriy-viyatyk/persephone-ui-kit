import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
    root: at("."),
    build: {
        target: "es2022",
        minify: false,
        lib: { entry: at("./src/index.ts"), fileName: "render-grid", formats: ["es"] },
    },
});

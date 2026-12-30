import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { aliases } from "../../vite.aliases.js";

export default defineConfig({
    root: fileURLToPath(new URL(".", import.meta.url)),
    base: "./",
    resolve: { alias: aliases },
    server: { port: 5190, strictPort: true },
});

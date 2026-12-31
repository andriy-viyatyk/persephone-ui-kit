import { defineConfig } from "vitest/config";
import { aliases } from "./vite.aliases.js";

/** A test stands beside what it tests. It has no page, unless its first line is `// @vitest-environment happy-dom`. */
export default defineConfig({
    resolve: { alias: aliases },
    test: { include: ["packages/*/src/**/*.test.ts", "scripts/**/*.test.ts"], setupFiles: ["vitest.setup.ts"] },
});

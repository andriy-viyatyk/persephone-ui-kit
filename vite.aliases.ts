import { fileURLToPath } from "node:url";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The packages by name, straight from their source, so that a change shows at once. tsconfig.json has the same list. */
export const aliases = [
    { find: /^av-render-grid$/, replacement: at("./packages/render-grid/src/index.ts") },
    { find: /^@persephone-ui\/core$/, replacement: at("./packages/core/src/index.ts") },
    { find: /^@persephone-ui\/core\/stories$/, replacement: at("./packages/core/src/stories.ts") },
    { find: /^@persephone-ui\/core\/core\.css$/, replacement: at("./packages/core/src/index.css") },
];

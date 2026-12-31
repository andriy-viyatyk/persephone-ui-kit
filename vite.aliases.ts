import { fileURLToPath } from "node:url";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The packages by name, straight from their source, so that a change shows at once. tsconfig.json has the same list. */
export const aliases = [
    { find: /^@persephone-ui\/render-grid$/, replacement: at("./packages/render-grid/src/index.ts") },
    { find: /^@persephone-ui\/core$/, replacement: at("./packages/core/src/index.ts") },
    { find: /^@persephone-ui\/core\/stories$/, replacement: at("./packages/core/src/stories.ts") },
    { find: /^@persephone-ui\/core\/core\.css$/, replacement: at("./packages/core/src/index.css") },
    { find: /^@persephone-ui\/dates$/, replacement: at("./packages/dates/src/index.ts") },
    { find: /^@persephone-ui\/dates\/stories$/, replacement: at("./packages/dates/src/stories.ts") },
    { find: /^@persephone-ui\/dates\/dates\.css$/, replacement: at("./packages/dates/src/index.css") },
    { find: /^@persephone-ui\/advanced$/, replacement: at("./packages/advanced/src/index.ts") },
    { find: /^@persephone-ui\/advanced\/stories$/, replacement: at("./packages/advanced/src/stories.ts") },
    { find: /^@persephone-ui\/advanced\/advanced\.css$/, replacement: at("./packages/advanced/src/index.css") },
    { find: /^@persephone-ui\/av-grid$/, replacement: at("./packages/av-grid/src/index.ts") },
    { find: /^@persephone-ui\/av-grid\/stories$/, replacement: at("./packages/av-grid/src/stories.ts") },
    { find: /^@persephone-ui\/av-grid\/av-grid\.css$/, replacement: at("./packages/av-grid/src/index.css") },
    { find: /^@persephone-ui\/markdown-viewer$/, replacement: at("./packages/markdown-viewer/src/index.ts") },
    { find: /^@persephone-ui\/markdown-viewer\/stories$/, replacement: at("./packages/markdown-viewer/src/stories.ts") },
    { find: /^@persephone-ui\/markdown-viewer\/markdown-viewer\.css$/, replacement: at("./packages/markdown-viewer/src/index.css") },
];

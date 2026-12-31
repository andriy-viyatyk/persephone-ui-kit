import { readdirSync, readFileSync } from "node:fs";

/** The pages for agents: a folder of each package. */
export const ROOTS = ["packages/core/docs", "packages/av-grid/docs", "packages/markdown-viewer/docs"] as const;

export const read = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");

export const pagesIn = (root: string) =>
    readdirSync(root, { recursive: true, encoding: "utf8" })
        .filter((path) => path.endsWith(".md"))
        .map((path) => `${root}/${path.replaceAll("\\", "/")}`);

/** Without its code, in which links and headings mean nothing. */
export const proseOf = (path: string) => read(path).replace(/^```[\s\S]*?^```$/gm, "").replace(/`[^`\n]*`/g, "");

export interface PageExample {
    name: string;
    html: string;
    code: string;
}

/** The scripts of the pages written by hand, each with the HTML right before it. */
export function examplesIn(pages: string[]): PageExample[] {
    return pages
        .filter((page) => !page.includes("/components/"))
        .flatMap((page) => {
            const blocks = [...read(page).matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)].map(([, language, code]) => ({ language, code: code! }));
            return blocks.flatMap(({ language, code }, index) => {
                const before = blocks[index - 1];
                return language === "js" ? [{ name: `${page} ${index + 1}`, html: before?.language === "html" ? before.code : "", code }] : [];
            });
        });
}

/** Runs one with these names in its scope, and waits a little for what it has started. */
export async function runExample(code: string, scope: Record<string, unknown>, wait: number): Promise<void> {
    const body = code.replace(/^import .*$/gm, "").replace(/;\n {4}\{ "imports"[\s\S]*/, "");
    const run = new Function(...Object.keys(scope), `return (async () => { ${body}\n })()`);
    await run(...Object.values(scope));
    await new Promise((done) => setTimeout(done, wait));
}

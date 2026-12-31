// @vitest-environment jsdom
// The examples of the Markdown viewer, apart from the others, as its text can't be cleaned in happy-dom.
import * as advanced from "@persephone-ui/advanced";
import * as core from "@persephone-ui/core";
import * as viewer from "@persephone-ui/markdown-viewer";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { examplesIn, pagesIn, runExample, VIEWER } from "./examples.js";

const nothing = () => {};
let problems: string[];
const texts = { ...viewer.markdownTexts };

beforeEach(() => {
    problems = [];
    for (const type of ["warn", "error"] as const) vi.spyOn(console, type).mockImplementation((...args) => void problems.push(args.join(" ")));
    // What a page without a layout doesn't have.
    class Observer {
        observe = nothing;
        unobserve = nothing;
        disconnect = nothing;
    }
    vi.stubGlobal("ResizeObserver", Observer);
    vi.stubGlobal("reportError", (error: unknown) => problems.push(String(error)));
    Element.prototype.scrollIntoView = nothing;
});
afterEach(() => {
    Object.assign(viewer.markdownTexts, texts);
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

test.for(examplesIn(pagesIn(VIEWER)))("$name", async ({ html, code }) => {
    const root = document.createElement("div");
    root.innerHTML = html;
    const element = document.createElement("div");
    document.body.append(root, element);
    await runExample(code, { ...core, ...advanced, ...viewer, root, element, open: nothing }, 80);
    expect(problems).toEqual([]);
    expect(document.querySelector(".pk-markdown")?.textContent).toBeTruthy();
});

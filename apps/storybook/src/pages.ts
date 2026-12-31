import * as avGrid from "@persephone-ui/av-grid";
import { gridStories } from "@persephone-ui/av-grid/stories";
import * as core from "@persephone-ui/core";
import { storyGroups } from "@persephone-ui/core/stories";
import * as markdownViewer from "@persephone-ui/markdown-viewer";
import { markdownStories } from "@persephone-ui/markdown-viewer/stories";
import * as renderGrid from "@persephone-ui/render-grid";
import { el, panel } from "./dom.js";
import { iconsPage } from "./iconsPage.js";
import { renderGridStories } from "./renderGrid.story.js";
import { samplePage } from "./samplePage.js";
import { storyPage } from "./storyPage.js";
import { themePage } from "./themePage.js";

export interface Page {
    /** Its address: #/button */
    id: string;
    name: string;
    summary: string;
    render(): HTMLElement;
    /** The pages below it in the tree. */
    items?: Page[];
}

/** First the general pages, then every package. */
export const roots: Page[] = [
    branch("overview", "Overview", "What all packages have in common.", [
        { id: "sample", name: "Sample page", summary: "Many components together, as on a real page.", render: samplePage },
        { id: "theme", name: "Theme", summary: "Colours, sizes, corners and distances.", render: themePage },
        { id: "icons", name: "Icons", summary: "All icons, with their names.", render: iconsPage },
    ]),
    branch(
        "core",
        "core",
        "Theme, icons and all general components: @persephone-ui/core.",
        storyGroups.map((group) =>
            branch(
                `core/${group.id}`,
                group.name,
                group.summary,
                group.stories.map((story) => ({ id: story.id, name: story.name, summary: story.summary, render: () => storyPage(story) })),
            ),
        ),
    ),
    branch(
        "av-grid",
        "av-grid",
        "The data grid: @persephone-ui/av-grid.",
        gridStories.map((story) => ({ id: story.id, name: story.name, summary: story.summary, render: () => storyPage(story, { ...core, ...avGrid }) })),
    ),
    branch(
        "markdown-viewer",
        "markdown-viewer",
        "Shows Markdown: @persephone-ui/markdown-viewer.",
        markdownStories.map((story) => ({ id: story.id, name: story.name, summary: story.summary, render: () => storyPage(story, { ...core, ...markdownViewer }) })),
    ),
    branch(
        "render-grid",
        "render-grid",
        "The engine that draws only the rows and columns in view: @persephone-ui/render-grid. The lists of core are made with it.",
        renderGridStories.map((story) => ({
            id: `render-grid/${story.id}`,
            name: story.name,
            summary: story.summary,
            render: () => storyPage(story, renderGrid),
        })),
    ),
];

export function allPages(pages: Page[]): Page[] {
    return pages.flatMap((page) => [page, ...allPages(page.items ?? [])]);
}

/** Its page lists what is below it. */
function branch(id: string, name: string, summary: string, items: Page[]): Page {
    const render = () => {
        const hasGroups = items.some((item) => item.items);
        return el(
            "div",
            "sb-page",
            el("div", "sb-intro", el("h1", "", name), el("p", "", summary)),
            ...(hasGroups ? items.map((item) => panel(item.name, links(item.items ?? [item]))) : [panel("Pages", links(items))]),
        );
    };
    return { id, name, summary, render, items };
}

function links(pages: Page[]): HTMLElement {
    return el(
        "dl",
        "sb-api",
        ...pages.flatMap((page) => [el("dt", "", el("a", { href: `#/${page.id}` }, page.name)), el("dd", "", page.summary)]),
    );
}

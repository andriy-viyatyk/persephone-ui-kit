import "@persephone-ui/core/core.css";
import "./storybook.css";
import { fillIcons, icon, startTooltips } from "@persephone-ui/core";
import { stories } from "@persephone-ui/core/stories";
import { el } from "./dom.js";
import { iconsPage } from "./iconsPage.js";
import { samplePage } from "./samplePage.js";
import { storyPage } from "./storyPage.js";
import { themePage } from "./themePage.js";
import { applyTheme, savedTheme, themes } from "./theme.js";

interface Page {
    id: string;
    name: string;
    render(): HTMLElement;
}

const groups: { name: string; pages: Page[] }[] = [
    {
        name: "Overview",
        pages: [
            { id: "sample", name: "Sample page", render: samplePage },
            { id: "theme", name: "Theme", render: themePage },
            { id: "icons", name: "Icons", render: iconsPage },
        ],
    },
    {
        name: "Components",
        pages: stories.map((story) => ({ id: story.id, name: story.name, render: () => storyPage(story) })),
    },
];
const pages = groups.flatMap((group) => group.pages);

const links = new Map<string, HTMLAnchorElement>();
const content = el("main", "sb-content");

const themeButtons = themes.map((theme) =>
    el("button", { className: "pk-button", type: "button", onclick: () => chooseTheme(theme.id) }, theme.name),
);

document.querySelector("#app")!.append(
    el(
        "section",
        "pk-panel sb-top",
        el("header", "pk-panel-header", el("h1", "pk-panel-title", "Persephone UI kit"), el("div", "sb-themes pk-push", ...themeButtons)),
    ),
    el(
        "div",
        "sb-columns",
        el(
            "nav",
            "pk-panel sb-nav",
            el(
                "div",
                "pk-panel-body",
                ...groups.flatMap((group) => [
                    el("div", "sb-nav-group", group.name),
                    ...group.pages.map((page) => {
                        const link = el("a", { className: "sb-nav-link", href: `#/${page.id}` }, page.name);
                        links.set(page.id, link);
                        return link;
                    }),
                ]),
            ),
        ),
        content,
    ),
);

for (const button of themeButtons) button.dataset.size = "small";
themeButtons.forEach((button, index) => button.prepend(icon(themes[index]!.isDark ? "moon" : "sun")));

function chooseTheme(id: string): void {
    const chosen = applyTheme(id);
    themeButtons.forEach((button, index) => button.setAttribute("aria-pressed", String(themes[index] === chosen)));
    if (currentPage().id === "theme") showPage();
}

function currentPage(): Page {
    const id = location.hash.replace("#/", "").split("?")[0];
    return pages.find((page) => page.id === id) ?? pages[0]!;
}

function showPage(): void {
    const page = currentPage();
    for (const [id, link] of links) {
        if (id === page.id) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    }
    const element = page.render();
    fillIcons(element);
    content.replaceChildren(element);
    document.title = `${page.name} – Persephone UI kit`;
}

startTooltips();
window.addEventListener("hashchange", showPage);
chooseTheme(savedTheme());
if (currentPage().id !== "theme") showPage();

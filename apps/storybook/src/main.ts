import "@persephone-ui/core/core.css";
import "./storybook.css";
import { fillIcons, icon, List, Splitter, startClearButtons, startTooltips } from "@persephone-ui/core";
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

const nav = new List({
    label: "Pages",
    items: groups.flatMap((group) => [
        { value: `group ${group.name}`, label: group.name, section: true },
        ...group.pages.map((page) => ({ value: page.id, label: page.name })),
    ]),
    onChange: (id) => (location.hash = `/${id}`),
});
const content = el("main", "sb-content");
const navWidth = new Splitter({ label: "Width of the page list", size: 190, min: 120, minOther: 300 });

const themeButtons = themes.map((theme) =>
    el("button", { className: "pk-button", type: "button", onclick: () => chooseTheme(theme.id) }, theme.name),
);

const toolbar = el("div", "pk-toolbar", el("h1", "pk-panel-title", "Persephone UI kit"), ...themeButtons);
toolbar.setAttribute("role", "toolbar");
toolbar.setAttribute("aria-label", "Theme");
themeButtons[0]!.classList.add("pk-push");

document.querySelector("#app")!.append(
    el("header", "pk-panel sb-top", toolbar),
    el("div", "sb-columns", el("nav", "pk-panel sb-nav", nav.mount()), navWidth.mount(), content),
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
    nav.update({ value: page.id });
    const element = page.render();
    fillIcons(element);
    content.replaceChildren(element);
    document.title = `${page.name} – Persephone UI kit`;
}

startTooltips();
startClearButtons();
window.addEventListener("hashchange", showPage);
chooseTheme(savedTheme());
if (currentPage().id !== "theme") showPage();

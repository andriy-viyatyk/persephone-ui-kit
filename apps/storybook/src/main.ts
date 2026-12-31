import "@persephone-ui/core/core.css";
import "@persephone-ui/dates/dates.css";
import "@persephone-ui/advanced/advanced.css";
import "@persephone-ui/av-grid/av-grid.css";
import "@persephone-ui/markdown-viewer/markdown-viewer.css";
import "./storybook.css";
import { fillIcons, icon, Splitter, startClearButtons, startTooltips, Tree, type TreeItem } from "@persephone-ui/core";
import { el } from "./dom.js";
import { allPages, roots, type Page } from "./pages.js";
import { applyTheme, savedTheme, themes } from "./theme.js";

const CLOSED = "storybook-closed";
const pages = allPages(roots);
const branches = pages.filter((page) => page.items).map((page) => page.id);
const closed: string[] = JSON.parse(localStorage.getItem(CLOSED) ?? "[]");

// It keeps the closed branches, not the open ones, so that a new one is open.
const nav = new Tree({
    label: "Pages",
    compact: true,
    items: roots.map(toItem),
    expanded: branches.filter((id) => !closed.includes(id)),
    onChange: (id) => (location.hash = `/${id}`),
    onExpandedChange: (expanded) => localStorage.setItem(CLOSED, JSON.stringify(branches.filter((id) => !expanded.includes(id)))),
});
const content = el("main", "sb-content");
const navWidth = new Splitter({ label: "Width of the page list", size: 250, min: 120, minOther: 300 });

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

function toItem({ id, name, items }: Page): TreeItem {
    return { value: id, label: name, items: items?.map(toItem) };
}

function currentPage(): Page {
    const id = location.hash.replace("#/", "").split("?")[0] || "sample";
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

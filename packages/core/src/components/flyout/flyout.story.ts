import type { Story } from "../../story.js";

export const flyout: Story = {
    id: "flyout",
    name: "Flyout",
    summary: "Shows a small part of its content, and all of it while the mouse is on it. It expands above the page, so nothing on the page moves.",
    rules: [
        "For a toolbar with more controls than fit into one line, for tabs that show only their icon, for a narrow panel at the side.",
        "Put the most important things first: the others are seen only after the mouse has rested on it.",
        "Give it one element as content. Changing size, it isn't made anew: what is typed or scrolled in it stays.",
        "direction says where it grows. The opposite edge stays in its place, so choose the direction away from the edge of the window.",
        "The panel around it, with its edge, belongs to the page: put the flyout into it, not the panel into the flyout.",
        "In narrow tabs the icon comes first. With direction: “left” it comes last (flex-direction: row-reverse).",
        "Tabs are one flyout each. When one is expanded, the next one expands at once. For tabs that are opened, closed and moved there is the Tab list.",
        "To keep it open, for example with a pin, set disabled: then all of the content is on the page, which makes room for it. The button for it belongs to the page.",
        "Don't hide in it what the user has to see, such as an error or a filter that is set. onToggle(false) is the moment to move that to the front.",
    ],
    exports: ["Flyout", "FlyoutProps"],
    apiTitle: "Options and members",
    api: [
        { name: "content", description: "One element, for example a pk-toolbar. A toolbar in it has its lines and its divider in a panel as usual." },
        { name: "direction", description: "“bottom”, “top”, “right” or “left”: where it grows. Without it “bottom”." },
        { name: "compactSize", description: "What is seen on the page, in pixels: the height for bottom and top, the width for right and left. Without it, the first line, or the width of the container." },
        { name: "openDelay, closeDelay", description: "How long the mouse rests on it until it expands, and how long it stays after the mouse has left, in milliseconds. Without them 200." },
        { name: "showCount", description: "false: without the mark that says how many things are out of sight. It is only there for bottom and top." },
        { name: "disabled", description: "All of the content is on the page, always." },
        { name: "onToggle(isExpanded)", description: "After it has expanded or got compact." },
        { name: "expand(), collapse(), isExpanded", description: "expand() keeps it open until the mouse was on it and has left, or until a press somewhere else. The words are others than open() and isOpen of a popover, because a flyout is always on the page and only gets larger." },
        { name: "[data-expanded]", description: "Is on its element (pk-flyout) while it is expanded, for styles of the content." },
        { name: "update({ … }), dispose()", description: "Changes the options that are given; ends it." },
        { name: "Without a mouse", description: "It expands when the keyboard gets to something out of sight, when something is dragged over it, and with a touch on the mark. Escape closes it." },
        { name: "It stays open", description: "While a menu, a select or a popover in it is open, and while the user types in something that is out of sight otherwise." },
    ],
    examples: [
        {
            title: "Filters in one line",
            note: "Rest the mouse on the filters",
            layout: "page",
            html: `
<section class="pk-panel" style="width: 560px; max-width: 100%; height: 230px">
    <div class="pk-panel-body">
        Harbour, 12.4 °C<br>Airport, 11.8 °C<br>Lighthouse, 10.9 °C<br>University, 13.1 °C<br>Castle hill, 11.2 °C<br>
        Old bridge, 12.0 °C<br>Botanic garden, 12.7 °C
    </div>
</section>
<template>
    <div class="pk-toolbar">
        <input class="pk-input" placeholder="Station" aria-label="Station" style="flex: none; width: 150px">
        <span class="kind" style="width: 140px"></span>
        <span class="city" style="width: 160px"></span>
        <button class="pk-button" aria-pressed="false">Only online</button>
        <button class="pk-button" aria-pressed="false">With an alarm</button>
        <input class="pk-input" placeholder="Height from" aria-label="Height from" style="flex: none; width: 120px">
        <input class="pk-input" placeholder="to" aria-label="Height to" style="flex: none; width: 120px">
        <button class="pk-button more"><svg data-icon="more-horiz"></svg>More</button>
        <button class="pk-button" data-variant="quiet">Reset</button>
    </div>
</template>`,
            script: `
const content = root.querySelector("template").content.firstElementChild;
const items = (...names) => names.map((name) => ({ value: name, label: name }));
const kind = new Select({ label: "Kind", placeholder: "Kind", clearable: true, items: items("Wind", "Rain", "Temperature") });
const city = new MultiSelect({ label: "City", placeholder: "City", items: items("Bergen", "Porto", "Riga", "Split") });
content.querySelector(".kind").append(kind.mount());
content.querySelector(".city").append(city.mount());
for (const button of content.querySelectorAll("[aria-pressed]")) {
    button.onclick = () => button.setAttribute("aria-pressed", button.getAttribute("aria-pressed") !== "true");
}
new Menu({
    button: content.querySelector(".more"),
    items: [{ label: "Save these filters", icon: "save" }, { label: "Open saved filters", icon: "open-file" }],
});

const filters = new Flyout({ content });
root.querySelector(".pk-panel").prepend(filters.mount());`,
        },
        {
            title: "Tabs that show only their icon",
            note: "Each tab is a flyout",
            layout: "page",
            html: `
<style>
    .tabs { display: flex; flex-direction: column; gap: 2px; box-sizing: border-box; width: 34px; padding: 4px; }
    .tab { display: flex; align-items: center; max-width: 280px; border-radius: var(--pk-radius-control); }
    .tab:hover { background: var(--pk-control-hover); }
    .tab:has([aria-selected="true"]) { background: var(--pk-selected-rest); }
    .tab .tab-name[role="tab"] { flex: 1 1 auto; justify-content: start; min-width: 0; padding: 0 5px; overflow: hidden; background: none; }
    .tab-name[aria-selected="true"] { color: var(--pk-text-strong); }
    .tab :focus-visible { outline-offset: -2px; }
    .tab-text { overflow: hidden; line-height: var(--pk-height); text-overflow: ellipsis; }
</style>
<div style="display: flex; gap: 6px; width: 560px; max-width: 100%; height: 200px">
    <section class="pk-panel" style="flex: none"><div class="tabs" role="tablist"></div></section>
    <section class="pk-panel" style="flex: 1"><div class="pk-panel-body page"></div></section>
</div>`,
            script: `
const tabs = root.querySelector(".tabs");
const page = root.querySelector(".page");

function addTab(iconName, text) {
    const tab = document.createElement("div");
    tab.className = "tab";
    tab.innerHTML = \`
        <button class="pk-button tab-name" data-variant="quiet" role="tab"><span class="tab-text"></span></button>
        <button class="pk-icon-button" aria-label="Close"><svg data-icon="close"></svg></button>\`;
    fillIcons(tab);
    const [name, close] = tab.children;
    name.prepend(icon(iconName));
    name.querySelector(".tab-text").textContent = text;
    name.onclick = () => {
        for (const other of tabs.querySelectorAll(".tab-name")) other.setAttribute("aria-selected", other === name);
        page.textContent = text;
    };
    const flyout = new Flyout({ content: tab, direction: "right", closeDelay: 100 });
    close.onclick = () => {
        flyout.dispose();
        flyout.root.remove();
    };
    tabs.append(flyout.mount());
}

addTab("globe", "Weather of the next days");
addTab("board", "Stations");
addTab("terminal", "Log of the station at the harbour, which has a very long name");
addTab("bookmark", "Saved places");
tabs.querySelector(".tab-name").click();`,
        },
        {
            title: "At the bottom, upwards",
            layout: "page",
            html: `
<section class="pk-panel" style="width: 400px; max-width: 100%; height: 170px">
    <div class="pk-panel-body">Map of the harbour</div>
</section>
<template>
    <div class="pk-toolbar">
        <button class="pk-button"><svg data-icon="draw-arrow"></svg>Arrow</button>
        <button class="pk-button"><svg data-icon="draw-line"></svg>Line</button>
        <button class="pk-button"><svg data-icon="draw-rectangle"></svg>Rectangle</button>
        <button class="pk-button"><svg data-icon="highlighter"></svg>Highlighter</button>
        <button class="pk-button"><svg data-icon="edit"></svg>Text</button>
        <button class="pk-button"><svg data-icon="copy"></svg>Copy</button>
        <button class="pk-button"><svg data-icon="save"></svg>Save</button>
    </div>
</template>`,
            script: `
const tools = new Flyout({ content: root.querySelector("template").content.firstElementChild, direction: "top" });
root.querySelector(".pk-panel").append(tools.mount());`,
        },
        {
            title: "A panel at the right, with a pin",
            note: "The pin belongs to the page: it sets disabled",
            layout: "page",
            html: `
<div class="page" style="display: flex; gap: 6px; width: 560px; max-width: 100%; height: 200px">
    <section class="pk-panel" style="flex: 1"><div class="pk-panel-body">The page keeps its width, until the panel is pinned.</div></section>
    <section class="pk-panel details" style="flex: none"></section>
</div>
<template>
    <div style="width: 220px">
        <header class="pk-panel-header" style="flex-direction: row-reverse">
            <button class="pk-icon-button" aria-pressed="false" aria-label="Pin" title="Pin"><svg data-icon="pin"></svg></button>
            <h3 class="pk-panel-title" style="flex: 1">Details</h3>
        </header>
        <div class="pk-panel-body">Station: Harbour<br>Height: 4 m<br>Since: 2019<br>Sends every 5 minutes</div>
    </div>
</template>`,
            script: `
const content = root.querySelector("template").content.firstElementChild;
const details = new Flyout({ content, direction: "left", compactSize: 38 });
root.querySelector(".details").append(details.mount());

const pin = content.querySelector("button");
pin.onclick = () => {
    const isPinned = pin.getAttribute("aria-pressed") !== "true";
    pin.setAttribute("aria-pressed", isPinned);
    details.update({ disabled: isPinned });
};`,
        },
    ],
};

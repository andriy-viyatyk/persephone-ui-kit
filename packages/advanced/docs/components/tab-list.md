---
title: "Tab list"
summary: "Tabs below each other, for pages that the user opens, closes and moves. In a narrow list only the icons are seen, and a tab shows the rest above the page while the mouse is on it."
---

# Tab list

`import { TabList } from "@persephone-ui/advanced";`

## Rules

- For things that the user opens, such as web pages, terminals or documents. For two to five views that are always there, take a segmented control. Above or below what the tabs show, take a tab bar.
- Put it into a panel beside the page. The list is as wide as the panel; below 70px only the icons are seen. So a splitter with min: 36 is all that it needs to be made narrow.
- Give every tab an icon: in a narrow list it is all that one sees.
- The list keeps the selected tab and the order. The items belong to the page: in onCloseItem take the item out, in onAdd put one in, and give the new array with update({ items }).
- When the selected tab is taken out, the one below it is selected, and onChange tells it. Give value together with items to select another one.
- What matters in a narrow list too, such as an error, is a dot. A button is seen there only while the mouse is on the tab.
- For a list at the right edge of the window set direction: “left”.

## Options and members

- `items`: { value, label, icon }, and what follows. value tells a tab from the others: when the label changes, the tab stays the same.
- `item.name`: Written as data-name on the element with role="tab", for tests and agents.
- `item.image`: The address of a picture, such as the icon of a web page. Until it is there, or when it fails, icon is shown.
- `item.loading`: A spinner instead of the icon.
- `item.dot, item.dotLabel`: “success”, “warning”, “danger” or “info”: a dot at the corner of the icon; and what it means, for a screen reader.
- `item.buttons`: [{ icon, label, onClick(item), name }], for example the one that turns off the sound of a tab. name is written as data-name.
- `item.group`: Tabs with the same group are joined by a line. A group of one tab has none.
- `item.closable`: false: this tab has no x.
- `item.tooltip`: More than the label: a text, or a function that returns a text or an element, or a promise of one, when it is shown. A label that is cut off is shown as a tooltip anyway.
- `value`: The value of the selected tab, or null. tabs.value is always the current one.
- `onChange(value, item)`: Another tab is selected: by the user, or because the selected one was taken out.
- `onCloseItem(item)`: The user wants to close a tab: with the x, the middle mouse button, or Delete. Without it the tabs have no x.
- `onMove(items, moved)`: The user has moved a tab; items is the new order. Without it tabs can't be moved.
- `onAdd, addLabel`: Below the tabs is a button for a new one, “New tab” or the text of addLabel.
- `addItems`: The items of a menu beside this button, for other kinds of tabs. An array, or a function that is asked each time.
- `menu(item)`: Returns the items of the context menu. item is undefined below the tabs.
- `direction`: “right”, or “left”: where a narrow tab grows.
- `label`: The name for a screen reader, or the element with it.
- `itemOf(event)`: The tab that an event in the list is about, for what the list doesn't do itself; undefined below the tabs.
- `focus()`: Goes to the selected tab, or to the first one.
- `.pk-tab-close, .pk-tab-add`: The x of a tab, and the line with the button for a new one, for CSS and tests.
- `update({ … }), dispose()`: Changes the options that are given; ends it.
- `Keys`: Up, Down, Home and End select, Delete closes, Ctrl+Up and Ctrl+Down move the tab. Tab goes to the buttons of the selected tab.

## Types

```ts
class TabList {
    constructor(props?: TabListProps);
    readonly value: TabItem["value"] | null;
    readonly items: TabItem[];
    itemOf(event: Event): TabItem | undefined;
    focus(): void;
}

interface TabListProps {
    direction?: Extract<Side, "left" | "right">;
    items?: TabItem[];
    value?: TabItem["value"] | null;
    onChange?: (value: TabItem["value"], item: TabItem) => void;
    onCloseItem?: (item: TabItem) => void;
    onMove?: (items: TabItem[], moved: TabItem) => void;
    onAdd?: () => void;
    addItems?: MenuItem[] | (() => MenuItem[]);
    addLabel?: string;
    menu?: (item: TabItem | undefined) => MenuItem[];
    label?: HTMLElement | string;
}

interface TabItem {
    value: string | number;
    label: string;
    name?: string;
    icon?: IconName | Element;
    image?: string;
    loading?: boolean;
    dot?: Tone;
    dotLabel?: string;
    buttons?: TabButton[];
    group?: string | number;
    closable?: boolean;
    tooltip?: ItemTooltip;
}

interface TabButton {
    icon: IconName | Element;
    label: string;
    name?: string;
    onClick: (item: TabItem) => void;
}
```

Elsewhere: `MenuItem` in [Menu](../../../core/docs/components/menu.md), `Tone` in [Notification](../../../core/docs/components/notification.md), `ItemTooltip` in [Tooltip](../../../core/docs/components/tooltip.md), `Side` in [Popover](../../../core/docs/components/popover.md).

## Examples

### Web pages

Drag the gap beside the tabs until only the icons are left. Drag a tab to move it

```html
<div style="display: flex; gap: 6px; height: 270px">
    <section class="pk-panel tabs"></section>
    <section class="pk-panel" style="flex: 1"><div class="pk-panel-body page"></div></section>
</div>
```

```js
const page = root.querySelector(".page");
const tabsPanel = root.querySelector(".tabs");
const sun = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#f5b82e"/></svg>');
const sea = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path fill="#3b9ae1" d="M0 6q4-4 8 0t8 0v8H0z"/></svg>');
let count = 0;
let items = [
    { value: "weather", label: "Weather of the next days", icon: "globe", image: sun },
    { value: "tides", label: "Tides at the harbour, with a very long name", icon: "globe", image: sea, group: "sea" },
    { value: "waves", label: "Waves", icon: "globe", image: sea, group: "sea" },
    { value: "radio", label: "Harbour radio", icon: "globe", buttons: [soundButton(false)] },
    { value: "map", label: "Map", icon: "globe", loading: true },
];
const show = (changed, value = tabs.value) => tabs.update({ items: (items = changed), value });

function soundButton(isMuted) {
    return {
        icon: isMuted ? "volume-muted" : "volume",
        label: isMuted ? "Sound on" : "Sound off",
        onClick: (tab) => show(items.map((item) => (item.value === tab.value ? { ...item, buttons: [soundButton(!isMuted)] } : item))),
    };
}

const tabs = new TabList({
    label: "Web pages",
    items,
    value: "tides",
    onChange: (value, item) => (page.textContent = item.label),
    onCloseItem: (closed) => tabs.update({ items: (items = items.filter((item) => item.value !== closed.value)) }),
    onMove: (moved) => (items = moved),
    onAdd: () => {
        const value = "new" + ++count;
        show([...items, { value, label: "New page " + count, icon: "globe" }], value);
        page.textContent = "New page " + count;
    },
    menu: (tab) => tab ? [
        { label: "Close", hotKey: "Del", onClick: () => tabs.update({ items: (items = items.filter((item) => item.value !== tab.value)) }) },
        { label: "Close the others", disabled: items.length < 2, onClick: () => tabs.update({ items: (items = items.filter((item) => item.value === tab.value)) }) },
        {
            label: "Close those below",
            disabled: items.at(-1).value === tab.value,
            onClick: () => tabs.update({ items: (items = items.slice(0, items.findIndex((item) => item.value === tab.value) + 1)) }),
        },
    ] : [],
});
page.textContent = items[1].label;
tabsPanel.append(tabs.mount());
tabsPanel.after(new Splitter({ label: "Width of the tabs", size: 200, min: 36, max: 320 }).mount());
```

### Terminals in a narrow list

The dot says how each one is. The arrow beside “New terminal” has a menu

```html
<div style="display: flex; gap: 6px; height: 200px">
    <section class="pk-panel tabs" style="flex: none; width: 36px"></section>
    <section class="pk-panel" style="flex: 1"><div class="pk-panel-body page"></div></section>
</div>
```

```js
const page = root.querySelector(".page");
let count = 3;
let items = [
    { value: 1, label: "Build of the station", icon: "terminal", dot: "success", dotLabel: "is running" },
    { value: 2, label: "Log", icon: "terminal", dot: "danger", dotLabel: "has ended with an error" },
    { value: 3, label: "Shell", icon: "terminal" },
];
const open = (label) => {
    items = [...items, { value: ++count, label, icon: "terminal" }];
    tabs.update({ items, value: count });
    page.textContent = label;
};
const tabs = new TabList({
    label: "Terminals",
    items,
    value: 1,
    onChange: (value, item) => (page.textContent = item.label),
    onCloseItem: (closed) => tabs.update({ items: (items = items.filter((item) => item !== closed)) }),
    onMove: (moved) => (items = moved),
    addLabel: "New terminal",
    onAdd: () => open("Shell"),
    addItems: ["Bash", "PowerShell", "Python"].map((label) => ({ label, onClick: () => open(label) })),
});
page.textContent = items[0].label;
root.querySelector(".tabs").append(tabs.mount());
```

### At the right edge

Without onCloseItem and onMove: these tabs stay as they are

```html
<div style="display: flex; gap: 6px; height: 130px">
    <section class="pk-panel" style="flex: 1"><div class="pk-panel-body page">Stations</div></section>
    <section class="pk-panel tabs" style="flex: none; width: 36px"></section>
</div>
```

```js
const tabs = new TabList({
    label: "Parts of the page",
    direction: "left",
    items: [
        { value: "stations", label: "Stations", icon: "board" },
        { value: "history", label: "Values of the last year", icon: "history" },
        { value: "settings", label: "Settings", icon: "settings" },
    ],
    value: "stations",
    onChange: (value, item) => (root.querySelector(".page").textContent = item.label),
});
root.querySelector(".tabs").append(tabs.mount());
```

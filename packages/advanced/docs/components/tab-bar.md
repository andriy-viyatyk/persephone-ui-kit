---
title: "Tab bar"
summary: "Tabs beside each other, above or below what they show, such as the sheets of a workbook. When there is no room for all, they scroll, and a button opens a menu with all of them."
---

# Tab bar

`import { TabBar } from "@persephone-ui/advanced";`

## Rules

- For parts of one thing whose number isn't known before: the sheets of a workbook, the results of a query, open files. For two to five views that are always there, take a segmented control. For many tabs with long names, or a place beside the page, take a tab list.
- Say with edge where the bar stands: “top” above what the tabs show, “bottom” below it. The line of the selected tab is at the side of what it shows.
- Put it directly into a panel, as the first or last part, or into a toolbar beside other controls: there it takes the room that is left.
- With a single tab that can't be closed, and no button for a new one, leave the bar out.
- The bar keeps the selected tab and the order. The items belong to the page: in onCloseItem take the item out, in onAdd put one in, and give the new array with update({ items }).
- When the selected tab is taken out, the next one is selected, and onChange tells it. Give value together with items to select another one.
- The options are those of a tab list, so a page can change from one to the other.

## Options and members

- `items`: { value, label }, and what follows. value tells a tab from the others: when the label changes, the tab stays the same.
- `item.name`: Written as data-name on the element with role="tab", for tests and agents.
- `item.icon, item.image`: The name of an icon, or an element; and the address of a picture, such as the icon of a web page. Until it is there, or when it fails, icon is shown.
- `item.loading`: A spinner instead of the icon.
- `item.dot, item.dotLabel`: “success”, “warning”, “danger” or “info”: a dot at the corner of the icon; and what it means, for a screen reader.
- `item.buttons`: [{ icon, label, onClick(item), name }], before the x. They are always seen. name is written as data-name.
- `item.group`: Tabs with the same group are joined by a line. A group of one tab has none.
- `item.closable`: false: this tab has no x.
- `item.tooltip`: More than the label: a text, or a function that returns a text or an element, or a promise of one, when it is shown. A label that is cut off is shown as a tooltip anyway.
- `value`: The value of the selected tab, or null. tabs.value is always the current one.
- `edge`: “top”, or “bottom”: where the bar stands, seen from what the tabs show.
- `onChange(value, item)`: Another tab is selected: by the user, or because the selected one was taken out.
- `onCloseItem(item)`: The user wants to close a tab: with the x, the middle mouse button, or Delete. Without it the tabs have no x.
- `onMove(items, moved)`: The user has moved a tab, with the mouse or with Ctrl and an arrow; items is the new order. Without it tabs can't be moved.
- `onAdd, addLabel`: After the tabs is a button for a new one. addLabel is its tooltip, “New tab” without it.
- `addItems`: The items of a menu beside this button, for other kinds of tabs. An array, or a function that is asked each time.
- `menu(item)`: Returns the items of the context menu. item is undefined beside the tabs.
- `label`: The name for a screen reader, or the element with it.
- `itemOf(event)`: The tab that an event in the bar is about, for what the bar doesn't do itself; undefined beside the tabs.
- `focus()`: Goes to the selected tab, or to the first one.
- `.pk-tab, .pk-tab-close`: A tab, which has data-selected when it is the selected one, and its x, for CSS and tests. A tab is at most 240px wide; a page can set another max-width.
- `update({ … }), dispose()`: Changes the options that are given; ends it.
- `Keys`: Left, Right, Home and End select, Delete closes, Ctrl+Left and Ctrl+Right move the tab. Tab goes to the buttons of the selected tab.

## Types

```ts
class TabBar {
    constructor(props?: TabBarProps);
    readonly value: TabItem["value"] | null;
    readonly items: TabItem[];
    itemOf(event: Event): TabItem | undefined;
    focus(): void;
}

interface TabBarProps {
    edge?: "top" | "bottom";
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

Elsewhere: `MenuItem` in [Menu](../../../core/docs/components/menu.md), `Tone` in [Notification](../../../core/docs/components/notification.md), `ItemTooltip` in [Tooltip](../../../core/docs/components/tooltip.md).

## Examples

### Below the page

The sheets of a workbook. Turn the wheel over the tabs, or press the button at the end for all of them

```html
<section class="pk-panel" style="height: 190px">
    <div class="pk-panel-body page" style="flex: 1"></div>
</section>
```

```js
const page = root.querySelector(".page");
const names = ["Summary", "Stations", "Tides", "Water temperature", "Wind", "Waves at the outer pier, measured every ten minutes", "Ships", "Visitors", "Costs", "Plan for the next year", "Notes", "Sources"];
const tabs = new TabBar({
    label: "Sheets",
    edge: "bottom",
    items: names.map((name) => ({ value: name, label: name })),
    value: "Stations",
    onChange: (value) => (page.textContent = value),
});
page.textContent = tabs.value;
page.after(tabs.mount());
```

### Above the page

These can be closed and moved, and there can be more. Drag a tab, or press Ctrl and an arrow. A right-click opens a menu

```html
<section class="pk-panel" style="height: 190px">
    <div class="pk-panel-body page" style="flex: 1"></div>
</section>
```

```js
const page = root.querySelector(".page");
let count = 0;
let items = [
    { value: "stations", label: "All stations", icon: "board", closable: false },
    { value: "log", label: "Log of the harbour", icon: "log", dot: "danger", dotLabel: "has an error", group: "harbour" },
    { value: "map", label: "Map of the harbour", icon: "globe", group: "harbour" },
    { value: "import", label: "Import", icon: "download", loading: true },
];
const close = (closed) => tabs.update({ items: (items = items.filter((item) => item.value !== closed.value)) });
const open = (label, icon) => {
    const value = "new" + ++count;
    tabs.update({ items: (items = [...items, { value, label: label + " " + count, icon }]), value });
    page.textContent = label + " " + count;
};
const tabs = new TabBar({
    label: "Open parts",
    items,
    value: "log",
    onChange: (value, item) => (page.textContent = item.label),
    onCloseItem: close,
    onMove: (moved) => (items = moved),
    addLabel: "New note",
    onAdd: () => open("Note", "edit"),
    addItems: [
        { label: "Table", icon: "columns", onClick: () => open("Table", "columns") },
        { label: "Terminal", icon: "terminal", onClick: () => open("Terminal", "terminal") },
    ],
    menu: (tab) => tab ? [
        { label: "Close", hotKey: "Del", disabled: tab.closable === false, onClick: () => close(tab) },
        { label: "Close the others", onClick: () => tabs.update({ items: (items = items.filter((item) => item === tab || item.closable === false)) }) },
    ] : [],
});
page.textContent = items[1].label;
page.before(tabs.mount());
```

### In a toolbar

The bar takes the room that the other controls leave

```html
<section class="pk-panel" style="height: 150px">
    <div class="pk-panel-body page" style="flex: 1"></div>
    <div class="pk-toolbar" style="flex-wrap: nowrap">
        <span class="pk-toolbar-text pk-push">1,204 rows</span>
        <button class="pk-icon-button" title="Save"><svg data-icon="save"></svg></button>
    </div>
</section>
```

```js
const page = root.querySelector(".page");
const tabs = new TabBar({
    label: "Results",
    edge: "bottom",
    items: ["Messages", "Result 1", "Result 2"].map((name) => ({ value: name, label: name })),
    value: "Result 1",
    onChange: (value) => (page.textContent = value),
});
page.textContent = tabs.value;
root.querySelector(".pk-toolbar").prepend(tabs.mount());
```

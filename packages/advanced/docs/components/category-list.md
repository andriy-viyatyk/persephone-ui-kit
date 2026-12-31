---
title: "Category list"
summary: "Names by which something beside it is filtered, with the number of what each one holds: tags, senders, kinds."
---

# Category list

`import { CategoryList, isInCategory } from "@persephone-ui/advanced";`

## Rules

- It makes its items from names: “release/1.0” and “release/1.1” are two names in the category “release/”.
- A click on a category selects all in it, and shows what is in it. The arrow, or the left key, goes back; what is selected stays.
- Filter with isInCategory(name, value). It knows names, categories, and the first item, which stands for all.
- It is for a narrow panel, because it shows one level at a time. To see several levels take a tree; for names without a number, a list may do.
- When no name has a category, set separator: null, so that a slash in a name means nothing.
- Everything that a list has works here too: search, context menu, compact, size, loading. See List.
- Give every category list a label.

## Options and members, besides those of a list

- `names`: All names, in any order, also several times. The list sorts them. It takes the place of items.
- `value`: The selected name; a category, which ends with the separator; or an empty text for all. list.value is always the current one.
- `onChange(value)`: The user has selected another one. Not called after update.
- `countOf(value)`: Returns the number at the right end of a row, for a name, a category and “” for all. undefined shows none.
- `separator`: What ends a category within a name; “/” without it. null: no categories.
- `rootLabel`: The first item, which stands for all. Without it “All”.
- `isInCategory(name, value, separator)`: A function of the kit: whether a name belongs to what is selected. The separator is “/” without it, null for none.
- `Keys`: As in a list, and: right goes into a category without selecting it, left goes back. Enter does both.

## Types

```ts
class CategoryList {
    constructor(props?: CategoryListProps);
    readonly value: string;
    scrollTo(value: string, align?: RowAlign): void; // Goes to the category of a name, and brings it into view.
    focus(): void;
    refresh(): void; // Reads the items again and shows the rows as they are now, for a change that no option tells: the items were changed in place, or a class that extends the list finds others.
    itemOf(event: Event): Item | undefined; // The item that an event in the list is about, for what the list doesn't do itself: that of the row under the mouse, or, when a context menu is asked for with a key, that where the keyboard is. `undefined` for the place below the rows.
    readonly keyItem: CategoryItem | undefined; // The item where the keyboard is, while the list shows it there with an outline: after an arrow key or a letter, and not after a click. For a key that the list doesn't know, such as Delete: it is for this item, or, when there is none, for what is selected.
}

interface CategoryListProps {
    names?: string[];
    items?: undefined;
    value?: string;
    separator?: string | null;
    rootLabel?: string;
    countOf?: (value: string) => number | undefined;
    onChange?: (value: string, item: CategoryItem) => void;
    onOpen?: (item: CategoryItem) => void; // A double click, or Enter.
    selectable?: boolean; // `false`: the user can't select, and one click opens.
    menu?: (item: CategoryItem | undefined) => MenuItem[]; // Its context menu. `undefined` stands for the empty place below the rows.
    label?: HTMLElement | string; // The element with the label, or the name, when none is shown.
    search?: HTMLInputElement | boolean; // An input of the page. What is typed there filters the list, and its arrow keys and Enter work in the list. `true`: the list has an input of its own, above the rows.
    maxRows?: number; // As high as its rows, up to this number. Without it the list is as high as its container.
    size?: "small";
    compact?: boolean; // Lower rows with the same text, to see more of them.
    scrollbar?: "hover" | "always"; // "hover", the default: it is seen only while the mouse is on the list.
    rowHeight?: number; // In pixels, when rows of the normal height don't fit.
    loading?: boolean; // Shows a spinner instead of the rows.
    empty?: string | Element;
    draggable?: boolean | ((item: CategoryItem) => boolean); // The user can drag the rows, or those for which it returns `true`.
    canDrop?: (drop: Drop<CategoryItem>) => boolean; // Whether this may be dropped there. Without it only the own rows may: a list between its rows, a tree also in a branch.
    onDrop?: (drop: Drop<CategoryItem>) => void; // Something was dropped. The page changes its items, for example with `moveItem`, and gives the new ones.
    onDragStart?: (item: CategoryItem, event: DragEvent) => void; // A row begins to be dragged. `event.dataTransfer.setData(…)` makes it known to something that isn't of the kit: with "text/plain" its text can be dropped into an input or an editor. Without it nothing else takes the row.
}

interface CategoryItem {
    value: string;
    label: string;
    icon?: IconName | Element; // The name of an icon, or an element.
    trailing?: string | Element | (() => string | Element); // Stands at the right end: a text, an element, or, in a long list, a function that makes it when the row is drawn.
    trailingVisibility?: "always" | "hover"; // "hover": only while the mouse is on the row. For buttons.
    tooltip?: string | (() => TooltipContent | Promise<TooltipContent>); // More than the label says, or, as for `setTooltip`, a function that makes it when it is shown. A label that is cut off is shown as a tooltip anyway.
    disabled?: boolean;
    section?: boolean; // A heading above the items that follow. It can't be chosen.
}

function isInCategory(name: string, value: string, separator?: string | null): boolean;
```

Elsewhere: `moveItem` in [List](../../../core/docs/components/list.md), `Drop` in [List](../../../core/docs/components/list.md), `MenuItem` in [Menu](../../../core/docs/components/menu.md), `setTooltip` in [Tooltip](../../../core/docs/components/tooltip.md), `TooltipContent` in [Tooltip](../../../core/docs/components/tooltip.md), `RowAlign` in [List](../../../core/docs/components/list.md).

## Examples

### Tags beside what they filter

The breadcrumb above shows the same place

```html
<section class="pk-panel" style="width: 220px; height: 280px">
    <header class="pk-panel-header"><h3 class="pk-panel-title">Tags</h3></header>
    <div class="pk-panel-body" data-flush></div>
</section>
<section class="pk-panel" style="width: 340px; height: 280px">
    <header class="pk-panel-header"></header>
    <div class="pk-panel-body" data-flush></div>
</section>
```

```js
const pages = [
    { name: "Harbour of Odesa", tags: ["place:sea", "favourite"] },
    { name: "Lighthouse", tags: ["place:sea", "kind:station"] },
    { name: "Lviv, castle hill", tags: ["place:city:centre", "kind:station"] },
    { name: "Lviv, airport", tags: ["place:city:airport", "kind:station", "favourite"] },
    { name: "Hoverla", tags: ["place:mountains"] },
    { name: "Warnings for today", tags: ["kind:news", "favourite"] },
    { name: "How a barometer works", tags: ["to read"] },
];
const pagesIn = (value) => pages.filter((page) => value === "" || page.tags.some((tag) => isInCategory(tag, value, ":")));
const [left, right] = root.querySelectorAll(".pk-panel");
const show = (value) => {
    tags.update({ value });
    place.update({ value });
    found.update({ items: pagesIn(value).map((page) => ({ value: page.name, label: page.name, icon: "bookmark" })) });
};

const tags = new CategoryList({
    label: left.querySelector("h3"),
    names: pages.flatMap((page) => page.tags),
    separator: ":",
    countOf: (value) => pagesIn(value).length,
    onChange: show,
});
const place = new Breadcrumb({ label: "Tag", rootLabel: "All pages", separator: ":", keepSeparator: true, onChange: show });
const found = new List({ label: "Pages" });
left.querySelector(".pk-panel-body").append(tags.mount());
right.querySelector(".pk-panel-header").append(place.mount());
right.querySelector(".pk-panel-body").append(found.mount());
show("place:");
```

### Without categories, and with a search

```html
<section class="pk-panel" style="width: 240px; height: 260px">
    <div class="pk-panel-body" data-flush></div>
</section>
<span class="result"></span>
```

```js
const counts = { "maps.example": 12, "news.example": 4, "radar.example": 31, "sea.example": 7, "stations.example": 118, "tides.example": 2 };
const sites = new CategoryList({
    label: "Sites",
    search: true,
    names: Object.keys(counts),
    separator: null,
    rootLabel: "All sites",
    countOf: (site) => (site === "" ? 174 : counts[site]),
    onChange: (site) => (root.querySelector(".result").textContent = "Selected: " + (site || "all")),
});
root.querySelector(".pk-panel-body").append(sites.mount());
```

### Many names, compact

The open category stays in view

```html
<section class="pk-panel" style="width: 240px; height: 260px">
    <div class="pk-panel-body" data-flush></div>
</section>
```

```js
const areas = ["Coast", "Islands", "Lakes", "Mountains/North", "Mountains/South"];
const stations = new CategoryList({
    label: "Stations",
    compact: true,
    search: true,
    names: areas.flatMap((area) => Array.from({ length: 200 }, (_, index) => area + "/Station " + (index + 1))),
    value: "Mountains/South/",
});
root.querySelector(".pk-panel-body").append(stations.mount());
```

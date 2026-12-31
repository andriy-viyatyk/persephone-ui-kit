---
title: "List with checkboxes"
summary: "A list in which any number of items can be selected: files to copy, columns to show, stations for a report."
---

# List with checkboxes

`import { MultiList } from "@persephone-ui/core";`

## Rules

- Everything that a list has works here too: headings, icons, trailing, context menu, search, maxRows, scrollbar, loading. See List.
- Up to about 7 fixed choices are simpler as checkboxes below each other, with pk-choices.
- In a form, or where there is little room, take a MultiSelect.
- Every change works at once. When the user has to confirm, read value when they press the button.
- Set search: true for more than about 20 items, or connect an input that the page has already.
- When the order counts too, set draggable and onDrop, and show it with the icon drag-handle as trailing.
- Set selectAll when selecting everything makes sense. While searching it is for what was found.

## Options and members, besides those of a list

- `value`: The values of the selected items, an array. list.value is always the current one.
- `onChange(value, items)`: The user has changed something. Both are in the order of the items. Not called after update.
- `selectAll`: Has a checkbox for all items above the rows, and beside it how many are selected.
- `search`: true: the list has an input of its own. Or an input of the page.
- `readOnly`: The user sees what is selected, but can't change it.
- `Item: locked`: Its checkbox can't be changed. Unlike a disabled item it isn't pale, and can be dragged.
- `Keys`: Arrows, Page up and down, or the first letters go to an item. Space or Enter selects or clears it. A click with Shift does it for all from the last click on.

## Types

```ts
class MultiList<Item extends MultiListItem = MultiListItem> {
    constructor(props?: MultiListProps<Item>);
    readonly value: Item["value"][];
    focus(): void;
    refresh(): void; // Reads the items again and shows the rows as they are now, for a change that no option tells: the items were changed in place, or a class that extends the list finds others.
    scrollTo(value: Item["value"], align?: RowAlign): void; // Brings an item into view.
    itemOf(event: Event): Item | undefined; // The item that an event in the list is about, for what the list doesn't do itself: that of the row under the mouse, or, when a context menu is asked for with a key, that where the keyboard is. `undefined` for the place below the rows.
    readonly keyItem: Item | undefined; // The item where the keyboard is, while the list shows it there with an outline: after an arrow key or a letter, and not after a click. For a key that the list doesn't know, such as Delete: it is for this item, or, when there is none, for what is selected.
}

interface MultiListProps<Item extends MultiListItem> {
    value?: Item["value"][];
    onChange?: (value: Item["value"][], items: Item[]) => void;
    selectAll?: boolean;
    readOnly?: boolean;
    items?: Item[];
    menu?: (item: Item | undefined) => MenuItem[]; // Its context menu. `undefined` stands for the empty place below the rows.
    label?: HTMLElement | string; // The element with the label, or the name, when none is shown.
    search?: HTMLInputElement | boolean;
    maxRows?: number; // As high as its rows, up to this number. Without it the list is as high as its container.
    size?: "small";
    compact?: boolean; // Lower rows with the same text, to see more of them.
    scrollbar?: "hover" | "always"; // "hover", the default: it is seen only while the mouse is on the list.
    rowHeight?: number; // In pixels, when rows of the normal height don't fit.
    loading?: boolean; // Shows a spinner instead of the rows.
    empty?: string | Element; // What stands there when there are no items.
    draggable?: boolean | ((item: Item) => boolean); // The user can drag the rows, or those for which it returns `true`.
    canDrop?: (drop: Drop<Item>) => boolean; // Whether this may be dropped there. Without it only the own rows may: a list between its rows, a tree also in a branch.
    onDrop?: (drop: Drop<Item>) => void; // Something was dropped. The page changes its items, for example with `moveItem`, and gives the new ones.
    onDragStart?: (item: Item, event: DragEvent) => void; // A row begins to be dragged. `event.dataTransfer.setData(…)` makes it known to something that isn't of the kit: with "text/plain" its text can be dropped into an input or an editor. Without it nothing else takes the row.
}

interface MultiListItem {
    locked?: boolean;
    value: string | number;
    label: string;
    icon?: IconName | Element; // The name of an icon, or an element.
    trailing?: string | Element | (() => string | Element); // Stands at the right end: a text, an element, or, in a long list, a function that makes it when the row is drawn.
    trailingVisibility?: "always" | "hover"; // "hover": only while the mouse is on the row. For buttons.
    tooltip?: string | (() => TooltipContent | Promise<TooltipContent>); // More than the label says, or, as for `setTooltip`, a function that makes it when it is shown. A label that is cut off is shown as a tooltip anyway.
    disabled?: boolean;
    section?: boolean; // A heading above the items that follow. It can't be chosen.
}
```

Elsewhere: `moveItem` in [List](list.md), `Drop` in [List](list.md), `MenuItem` in [Menu](menu.md), `setTooltip` in [Tooltip](tooltip.md), `TooltipContent` in [Tooltip](tooltip.md), `RowAlign` in [List](list.md).

## Examples

### With a search and “Select all”

Click with Shift for several at once

```html
<section class="pk-panel" style="width: 340px; height: 320px">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Stations in the report</h3>
    </header>
    <div class="pk-panel-body" data-flush></div>
</section>
<span class="result">3 selected</span>
```

```js
const names = ("Lviv, airport|Lviv, centre|Odesa, harbour|Odesa, lighthouse|Kharkiv, north|Kharkiv, university|Poltava, station|" +
    "Uzhhorod, castle|Chernivtsi, roof|Dnipro, bridge|Dnipro, island|Rivne, park|Lutsk, tower|Ternopil, lake|Sumy, garden").split("|");

const stations = new MultiList({
    label: root.querySelector("h3"),
    search: true,
    selectAll: true,
    items: names.map((name, index) => ({
        value: index,
        label: name,
        trailing: name === "Dnipro, island" ? "offline" : "",
        disabled: name === "Dnipro, island",
    })),
    value: [0, 1, 4],
    onChange: (value) => (root.querySelector(".result").textContent = value.length + " selected"),
});
root.querySelector(".pk-panel-body").append(stations.mount());
```

### As high as its rows, with headings and icons

```html
<div class="pk-panel" style="width: 340px"></div>
```

```js
const columns = new MultiList({
    label: "Columns",
    maxRows: 8,
    items: [
        { value: "place", label: "Place", section: true },
        { value: "city", label: "City", icon: "home" },
        { value: "height", label: "Height", icon: "home", tooltip: "Above the sea, in metres" },
        { value: "weather", label: "Weather", section: true },
        { value: "temperature", label: "Temperature", icon: "sun" },
        { value: "wind", label: "Wind", icon: "globe" },
    ],
    value: ["city", "temperature"],
});
root.querySelector(".pk-panel").append(columns.mount());
```

### Only to read

```html
<div class="pk-panel" style="width: 340px"></div>
```

```js
const rights = new MultiList({
    label: "Rights",
    readOnly: true,
    maxRows: 5,
    items: ["Read files", "Change files", "Start programs"].map((label) => ({ value: label, label })),
    value: ["Read files"],
});
root.querySelector(".pk-panel").append(rights.mount());
```

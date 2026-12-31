---
title: "Tree with multi-selection"
summary: "A tree as in a file manager: several items are selected with Ctrl and Shift, to delete, copy or drag them together."
---

# Tree with multi-selection

`import { MultiTree } from "@persephone-ui/advanced";`

## Rules

- Everything that a tree has works here too. See Tree.
- A click goes to an item and selects only that: value and onChange, as in a tree. With Ctrl or Shift nothing is gone to; only selected changes.
- When the user selects one item at a time, take a Tree. When selecting is the purpose of the list, such as columns to show, take a MultiList: its checkboxes are found without knowing Ctrl and Shift.
- What a button does, it does to tree.selectedItems: they are what the user sees. A key, such as Delete, is for tree.keyItems: after an arrow key the outline may be on a row that isn't selected, and the key is for that one then.
- In menu(item) take selectedItems too: the menu of a selected item is for all selected ones, that of another item selects it first.
- What lies in a branch that is closed isn't selected any more. A search only hides.
- In onDrop use items, not item. moveItem moves all of them.
- Say how many it is for: “Delete 3 files”.

## Options and members, besides those of a tree

- `selected`: The values of the selected items, an array. Without it the one of value. tree.selected is always the current one.
- `onSelectedChange(selected, items)`: The user has selected or cleared something. Both are in the order of the rows. Not called after update.
- `value`: The item that the page shows, as in a tree. A new one that isn't selected becomes the only selected one.
- `selectedItems`: The selected items that can be seen, in the order of the rows.
- `keyItems`: What a key of the page is for: the selected items, or, when the arrow keys have gone to another one, only that.
- `selectAll()`: Selects all that can be seen.
- `onDrop({ items, target, place, … })`: items are all that were dragged. An item in a branch that is dragged too isn't among them: it goes along anyway.
- `Mouse`: Ctrl adds an item or takes it out, Shift selects from the last one up to this one.
- `Keys`: As in a tree, and: Shift with the arrows, Page up, Page down, Home and End selects up to there, Space adds an item or takes it out, Ctrl+A selects all. Enter goes to an item.

## Types

```ts
class MultiTree<Item extends TreeItem = TreeItem, Props extends MultiTreeProps<Item> = MultiTreeProps<Item>> {
    constructor(props?: MultiTreeProps<Item>);
    readonly selected: Item["value"][];
    readonly selectedItems: Item[];
    readonly keyItems: Item[];
    selectAll(): void;
    readonly expanded: Item["value"][]; // The values of the open branches, also of those that aren't loaded yet.
    expand(value: Item["value"]): void; // Opens a branch.
    collapse(value: Item["value"]): void; // Closes a branch. What was open in it is open again when it is opened.
    expandAll(): void; // Opens every branch that has its items.
    collapseAll(): void; // Closes every branch.
    reload(value: Item["value"]): void; // Loads the items of a branch again. Until they are there, the old ones stay.
    refresh(): void; // Reads the items again and shows the rows as they are now, for a change that no option tells: the items were changed in place, or a class that extends the list finds others.
    scrollTo(value: Item["value"], align?: RowAlign): void; // Opens the branches around an item, and brings it into view.
    itemOf(event: Event): Item | undefined; // As in a list. In an open branch that has nothing to show, “No items” and “Couldn't be loaded” stand for the branch.
    readonly value: Item["value"] | null;
    focus(): void;
    readonly keyItem: Item | undefined; // The item where the keyboard is, while the list shows it there with an outline: after an arrow key or a letter, and not after a click. For a key that the list doesn't know, such as Delete: it is for this item, or, when there is none, for what is selected.
}

interface MultiTreeProps<Item extends TreeItem> {
    selected?: Item["value"][];
    onSelectedChange?: (selected: Item["value"][], items: Item[]) => void;
    expanded?: "all" | Item["value"][]; // The values of the open branches, or "all" for every one that has its items.
    onExpandedChange?: (expanded: Item["value"][]) => void; // Branches were opened or closed. To remember them for the next time.
    loadItems?: (branch: Item) => void | Promise<Item[]>; // An open branch with `hasItems` has no `items`, or the user wants to try again. It returns a promise with the items, which the tree keeps. Or nothing, when the page loads and keeps them itself: then `loading`, `items` and `error` of the branch say how it goes.
    branchesOpenAsItems?: boolean; // A double click or Enter on a branch calls `onOpenItem` too, instead of opening and closing it.
    value?: Item["value"] | null;
    onChange?: (value: Item["value"], item: Item) => void; // The user has selected another item.
    onOpenItem?: (item: Item) => void; // A double click, or Enter.
    selectable?: boolean; // `false`: the user can't select, and one click opens.
    items?: Item[];
    menu?: (item: Item | undefined) => MenuItem[]; // Its context menu. `undefined` stands for the empty place below the rows.
    label?: HTMLElement | string; // The element with the label, or the name, when none is shown.
    search?: HTMLInputElement | boolean; // An input of the page. What is typed there filters the list, and its arrow keys and Enter work in the list. `true`: the list has an input of its own, above the rows.
    maxRows?: number; // As high as its rows, up to this number, or, with `Infinity`, whatever there are. Without it the list is as high as its container.
    size?: "small";
    compact?: boolean; // Lower rows with the same text, to see more of them.
    scrollbar?: "hover" | "always"; // "hover", the default: it is seen only while the mouse is on the list.
    rowHeight?: number; // In pixels, when rows of the normal height don't fit.
    loading?: boolean; // Shows a spinner instead of the rows.
    empty?: string | Element; // What stands there when there are no items.
    draggable?: boolean | ((item: Item) => boolean); // The user can drag the rows, or those for which it returns `true`.
    canDrop?: (drop: Drop<Item>) => boolean; // Whether this may be dropped there. Without it only the own rows may: a list between its rows, a tree also in a branch.
    onDrop?: (drop: Drop<Item>) => void;
    onDragStart?: (item: Item, event: DragEvent) => void; // A row begins to be dragged. `event.dataTransfer.setData(…)` makes it known to something that isn't of the kit: with "text/plain" its text can be dropped into an input or an editor. Without it nothing else takes the row.
}
```

Elsewhere: `Drop` in [List](../../../core/docs/components/list.md), `MenuItem` in [Menu](../../../core/docs/components/menu.md), `TreeItem` in [Tree](../../../core/docs/components/tree.md), `RowAlign` in [List](../../../core/docs/components/list.md).

## Examples

### Files

Ctrl, Shift, dragging into a folder, Delete. The first folder can’t be closed

```html
<section class="pk-panel" style="width: 320px; height: 380px">
    <header class="pk-panel-header"><h3 class="pk-panel-title">Files</h3></header>
    <div class="pk-panel-body" data-flush></div>
</section>
<span class="result">1 selected</span>
```

```js
class FileTree extends MultiTree {
    staysOpen(folder) {
        return folder.value === "weather";
    }
}
const folder = (name, ...items) => ({ value: name, label: name, icon: "folder", openIcon: "folder-open", hasItems: true, items });
const file = (name) => ({ value: name, label: name, icon: "log" });
let items = [
    folder("weather",
        folder("data", file("harbours.csv"), file("mountains.csv"), file("stations.csv")),
        folder("reports", file("autumn.html"), file("winter.html")),
        folder("old"),
        file("index.html"),
        file("notes.md"),
        file("todo.md"),
    ),
];
const result = root.querySelector(".result");
const without = (all, gone) => all.filter((one) => !gone.includes(one.value)).map((one) => (one.items ? { ...one, items: without(one.items, gone) } : one));
const remove = (some) => {
    const gone = some.map((item) => item.value);
    files.update({ items: (items = without(items, gone)), selected: [] });
    result.textContent = "Deleted: " + gone.join(", ");
};
const files = new FileTree({
    label: root.querySelector("h3"),
    compact: true,
    items,
    expanded: ["data"],
    value: "notes.md",
    onSelectedChange: (selected) => (result.textContent = selected.length + " selected"),
    menu: (item) => (item && item.value !== "weather" ? [{ label: files.selectedItems.length > 1 ? "Delete " + files.selectedItems.length + " files" : "Delete", icon: "delete", onClick: () => remove(files.selectedItems) }] : []),
    draggable: (item) => item.value !== "weather",
    // The order is that of the names, so only into a folder
    canDrop: ({ item, target, place }) => item !== undefined && place === "inside" && target.hasItems === true,
    onDrop: (drop) => files.update({ items: (items = moveItem(items, drop)) }),
});
root.querySelector(".pk-panel-body").append(files.mount());
files.root.addEventListener("keydown", (event) => {
    if (event.key === "Delete" && files.keyItems.every((item) => item.value !== "weather")) remove(files.keyItems);
});
```

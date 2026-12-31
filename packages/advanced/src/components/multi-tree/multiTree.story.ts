import type { Story } from "@persephone-ui/core/stories";

export const multiTree: Story = {
    id: "multi-tree",
    name: "Tree with multi-selection",
    summary: "A tree as in a file manager: several items are selected with Ctrl and Shift, to delete, copy or drag them together.",
    rules: [
        "Everything that a tree has works here too. See Tree.",
        "A click goes to an item and selects only that: value and onChange, as in a tree. With Ctrl or Shift nothing is gone to; only selected changes.",
        "When the user selects one item at a time, take a Tree. When selecting is the purpose of the list, such as columns to show, take a MultiList: its checkboxes are found without knowing Ctrl and Shift.",
        "What a button does, it does to tree.selectedItems: they are what the user sees. A key, such as Delete, is for tree.keyItems: after an arrow key the outline may be on a row that isn't selected, and the key is for that one then.",
        "In menu(item) take selectedItems too: the menu of a selected item is for all selected ones, that of another item selects it first.",
        "What lies in a branch that is closed isn't selected any more. A search only hides.",
        "In onDrop use items, not item. moveItem moves all of them.",
        "Say how many it is for: “Delete 3 files”.",
    ],
    exports: ["MultiTree", "MultiTreeProps"],
    apiTitle: "Options and members, besides those of a tree",
    api: [
        { name: "selected", description: "The values of the selected items, an array. Without it the one of value. tree.selected is always the current one." },
        { name: "onSelectedChange(selected, items)", description: "The user has selected or cleared something. Both are in the order of the rows. Not called after update." },
        { name: "value", description: "The item that the page shows, as in a tree. A new one that isn't selected becomes the only selected one." },
        { name: "selectedItems", description: "The selected items that can be seen, in the order of the rows." },
        { name: "keyItems", description: "What a key of the page is for: the selected items, or, when the arrow keys have gone to another one, only that." },
        { name: "selectAll()", description: "Selects all that can be seen." },
        { name: "onDrop({ items, target, place, … })", description: "items are all that were dragged. An item in a branch that is dragged too isn't among them: it goes along anyway." },
        { name: "Mouse", description: "Ctrl adds an item or takes it out, Shift selects from the last one up to this one." },
        { name: "Keys", description: "As in a tree, and: Shift with the arrows, Page up, Page down, Home and End selects up to there, Space adds an item or takes it out, Ctrl+A selects all. Enter goes to an item." },
    ],
    examples: [
        {
            title: "Files",
            note: "Ctrl, Shift, dragging into a folder, Delete. The first folder can’t be closed",
            layout: "row",
            html: `
<section class="pk-panel" style="width: 320px; height: 380px">
    <header class="pk-panel-header"><h3 class="pk-panel-title">Files</h3></header>
    <div class="pk-panel-body" data-flush></div>
</section>
<span class="result">1 selected</span>`,
            script: `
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
});`,
        },
    ],
};

---
title: "A tree in the grid"
summary: "treeColumn: rows that open and close, also with children that are loaded."
---

# A tree in the grid

One column gets lines and an arrow before its content. **The rows are yours**: the grid gets only those that are visible now, in their order, and says when the user opens
or closes one. Without other columns take the [Tree](../../core/docs/components/tree.md) of the kit.

```js
const folders = [
    { id: "src", name: "src", items: [{ id: "main", name: "main.ts", size: 4 }, { id: "ui", name: "ui", items: [{ id: "tabs", name: "tabs.ts", size: 12 }] }] },
    { id: "readme", name: "readme.md", size: 2 },
];
const open = new Set(["src"]);
const visible = (items, depth = 0) =>
    items.flatMap((item) => [{ ...item, depth }, ...(open.has(item.id) ? visible(item.items ?? [], depth + 1) : [])]);

const grid = AVGrid.create(element, {
    rows: visible(folders),
    columns: [
        { key: "name", name: "Name", width: "100%" },
        { key: "size", name: "KB", width: 80, dataType: "number" },
    ],
    treeColumn: {
        key: "name",
        depth: (row) => row.depth,
        hasChildren: (row) => row.items !== undefined,
        expanded: (row) => open.has(row.id),
    },
    onTreeToggle: (row, isOpen) => {
        if (isOpen) open.add(row.id);
        else open.delete(row.id);
        grid.setRows(visible(folders));
    },
    disableSorting: true, // sorting and filtering know nothing of the branches
    disableFiltering: true,
});
```

- The rows need a stable key, here `id`.
- Without `onTreeToggle` the arrows only show the state. Right and left arrow on the cell do the same as a click.
- `chevrons: (row) => row.depth > 0`: no arrow for some rows, such as a first level that is always open; `false`: for none.
- `indentSize`: pixels per level, 16.
- `path: (row) => "src / ui"`: what is copied.
- An icon before the name: `render` of the column.
- To sort or filter, do it with your items, inside of each branch, and call `setRows`.

## Children that are loaded

`busy(row)` shows a spinner in place of the arrow, and the row can't be opened meanwhile. `spinner(row)` draws another one.

```js
const loading = new Set();
const opened = new Set();
const flat = () => rows.slice(0, 5).flatMap((row) => [row, ...(opened.has(row.id) ? [{ ...rows[9], id: "child of " + row.id, depth: 1 }] : [])]);
const grid = AVGrid.create(element, {
    rows: flat(),
    columns: [{ key: "title", name: "Title", width: "100%" }],
    treeColumn: {
        key: "title",
        depth: (row) => row.depth ?? 0,
        hasChildren: (row) => row.depth === undefined,
        expanded: (row) => opened.has(row.id),
        busy: (row) => loading.has(row.id),
    },
    onTreeToggle: async (row, isOpen) => {
        if (isOpen) {
            loading.add(row.id); // drawn right after this function returns
            await ask("/children", { of: row.id });
            loading.delete(row.id);
            opened.add(row.id);
        } else opened.delete(row.id);
        grid.setRows(flat());
    },
});
```

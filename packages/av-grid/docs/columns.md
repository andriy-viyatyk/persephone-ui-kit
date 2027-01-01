---
title: "Columns of the grid"
summary: "Name, width, type and format, pinned columns, groups, hidden columns, the button to choose columns, remembering the layout."
---

# Columns

```js
AVGrid.create(element, {
    rows,
    columns: [
        { key: "id", name: "#", width: 80, dataType: "number", pinned: "left" },
        { key: "title", name: "Title", width: "100%", hideable: false },
        { key: "created", name: "Created", width: 120, displayFormat: "date" },
        { key: "owner", name: "Owner", hidden: true },
        { key: "tags", name: "Tags", formatValue: (column, row) => row.tags.join(", ") },
    ],
});
```

`key` is the property of the row, and the name of the column everywhere in the API. It may be empty, as in `{"": 1}`: then give a `name`. A column whose key isn't in the rows needs a `render` or `formatValue`. The rest is optional.

| Property | |
|---|---|
| `name` | Text of the header. Without it the key |
| `width` | Pixels, or `"100%"`: a share of the width that the others leave. Without it: measured from the header and the first 50 rows, 60 to 300px |
| `dataType` | `"string"`, `"number"`, `"boolean"`. Says how it is edited, aligned and filtered. A boolean column shows a tick, and nothing for false and empty; its `formatValue`, such as "Yes", is only for the filter, the search and copying |
| `displayFormat` | `"date"`, `"dateTime"`, `"phone"`. For another format `formatValue`: see [cells.md](cells.md) |
| `align` | Without it each cell goes by its own value: a number is at the right, a boolean in the middle, a text at the left, also when the same column has all of them |
| `hideZero` | A `0` is shown as empty |
| `resizable: false` | The user can't change the width |
| `headerRender`, `headerClass` | The header drawn by you, or its classes. `({ column, colIndex }) => html, element or undefined` |

Editing (`readonly`, `options`, `validate`, `editor`) is in [editing.md](editing.md), filters (`filterType`, `filterPresets`, …) in
[filters.md](filters.md), `render`, `cellClass`, `sortValue`, `copyValue` in [cells.md](cells.md).

- **No sideways scrolling**: give one column a width in percent. Fixed widths are never stretched. A column in percent is at least 20px wide.
- `dataType` doesn't change how it is sorted: numbers that are texts sort as texts. Give a `sortValue`.
- Without `columns` there is one per key of the first rows: `firstName` gets the name "First Name", and booleans, numbers and `Date` are
  recognised. `inferColumns(rows)` gives this list, to change it before you use it.
- `grid.setColumns(columns)` replaces them. For other data give both in one call: `grid.update({ columns, rows })`.

## Fewer columns in a narrow window

```js
const narrow = matchMedia("(width < 600px)");
const forWidth = () => columns.map((column) => ({ ...column, hidden: narrow.matches && !["title", "state"].includes(column.key) }));
const grid = AVGrid.create(element, { rows, columns: forWidth() });
narrow.onchange = () => grid.setColumns(forWidth());
```

Keep two or three: the name, and what the user has come for. The rest is in the details. The search looks only in visible columns: [rows.md](rows.md#search).

## Pinned

`pinned: "left"` or `"right"`: it stays while the others scroll sideways. All columns that are pinned at the left are the first in the
array, those at the right the last. They need a width in pixels, or none. No other column can be dragged past them, so a column of buttons is pinned at the right.

## Not data: a row number, a handle

`isStatusColumn: true`: at the left edge, without focus, editing, copying, sorting and filter. It needs a `render`; its key needn't be in the row.

```js
AVGrid.create(element, {
    rows,
    columns: [{ key: "number", name: "", width: 48, isStatusColumn: true, render: (cell) => String(cell.rowIndex + 1) }, ...columns.slice(1)],
});
```

Checkboxes for rows are the option `selectColumn: true`, not a column: see [selection.md](selection.md).

## Groups

Columns with the same `group` get a common header above theirs. They are put beside each other, and can't be dragged then. Pinned columns
have no group, and there is only one level.

```js
AVGrid.create(element, {
    rows,
    columns: [
        { key: "title", name: "Title", group: "Ticket" },
        { key: "state", name: "State", group: "Ticket" },
        { key: "owner", name: "Name", group: "Owner" },
    ],
    columnGroupClass: ({ group }) => (group === "Owner" ? "is-people" : undefined),
});
```

`columnGroupRender: ({ group, columns }) => html, element or undefined` draws the header of a group.

## The user chooses, orders and widens columns

By default the user drags a header to another place, and its edge to another width. `disableColumnReorder: true` ends the first.
`hidden: true` takes a column off the screen; its sort and its filter stay. `getColumns()` has it still, but an index, as in `selectRange`, counts only what is
on the screen: [selection.md](selection.md#cells). To give the user a list of all columns:

```js
const grid = AVGrid.create(element, {
    rows,
    columns: [...columns, { key: "owner", name: "Owner", hidden: true }],
    persistColumns: { name: "tickets" }, // the browser remembers order, widths and hidden columns
});
AVGrid.createColumnsButton(toolbar, { grid }); // with label: "Columns" it has a text
```

- The same button in the bar above the grid: `filterBar: { columnsButton: true }`.
- `hideable: false`: the user can't hide this column.
- A column with an empty `name` is in the list under its key, "(actions)". Together with `hideable: false` it isn't there: for a column with buttons.
- `grid.resetColumns()`: as you have written them. The list has a button for it.
- `persistColumns` stores only what the user has changed, under `Columns-tickets`. Every grid needs a name of its own; `storage` takes
  another place than `localStorage`.

To store the layout yourself:

```js
const save = () => sessionStorage.setItem("layout", JSON.stringify(grid.getColumnState()));
grid.update({ onColumnResizeEnd: save, onColumnsReorder: save });
save();
grid.applyColumnState(JSON.parse(sessionStorage.getItem("layout") ?? "[]"));
```

`getColumnState()` is `{ key, width?, hidden? }[]` in the order of the columns. `applyColumnState` changes only what it says, and skips
columns that no longer exist; for another order give it all columns. `onColumnsChange(columns, source)` hears every change, also each step of a drag; `source` is `"user"` or `"api"`.

---
title: "Selection, clipboard, menu and keys of the grid"
summary: "Checkboxes for rows, the focused cell and ranges, copy and paste, the context menu, all keys."
---

# Selection, clipboard, menu, keys

There are two selections, and they don't depend on each other: **rows with a checkbox**, and **cells**, one or a range.

## Rows

```js
const grid = AVGrid.create(element, { rows, columns, selectColumn: true, onSelectionChange: (keys) => showCount(keys.length) });
grid.setSelected(["1", "2"]); // keys are texts
grid.getSelected(); // the keys
grid.getSelectedRows(); // the row objects; goes through all rows
```

Also `selectAll()` (the visible rows), `clearSelected()`, `toggleSelected(key)`, `isSelected(key)`, and the option `selected`. The selection stays when the user sorts or filters.

A list of rows in which one click selects one, as beside a panel with details:

```js
AVGrid.create(element, { rows, columns, onFocusChange: (focus) => showDetails(focus?.rowKey), onCellDoubleClick: (cell) => open(cell.row) });
```

`onFocusChange` hears the mouse and the arrow keys. To show the whole row as selected, and not only its cell, call `grid.setSelected([key])` in it; that works without `selectColumn` too.

## Cells

```js
grid.focusCell(0, 1); // row, column
grid.focusCellByKey("3", "title", true); // true: scroll there
grid.selectRange(0, 1, 4, 2); // to row 4, column 2
grid.getSelection(); // { rows, columns, rowRange, colRange, … }
grid.focus(); // the keyboard
```

An index counts what is on the screen: rows that pass the filters, and columns that aren't hidden. For a column by its key:

```js
const at = grid.getColumns().filter((column) => !column.hidden).findIndex((column) => column.key === "hours");
grid.selectRange(0, at, grid.getVisibleRows().length - 1, at);
```

After a sort or another order of the columns only the focused cell is selected: the cells of a range don't lie together any more.

`getFocus()` and `setFocus(focus)` store it and bring it back, also as the option `focus`; `clearFocus()`. `onCellClick`, `onCellDoubleClick` and `onCellContextMenu` get
`(cell, event)`, with the same `cell` as [`render`](cells.md). `grid.getCellAt(event.target)` gives it for any other event, with `text` and `truncated`.

## Clipboard

Copy and paste work without an option, also with a spreadsheet; paste and cut need `editable`. By code: `await grid.copySelection()`, `paste()`, `cut()`, and without the clipboard
`getSelectionText()`, `pasteText("a\tb")`. The first and the last take `"copyWithHeaders"`, `"copyAsJson"` or `"copyAsHtmlTable"`. `disableClipboard: true` ends all of it.
What a column copies: `copyValue` in [cells.md](cells.md#sort-copy).

As CSV, with a header, what is on the screen:

```js
const csv = rowsToCsvText(grid.getVisibleRows(), grid.getColumns().filter((column) => !column.hidden), true) ?? "";
```

`rowsToCsvText` is a function of the package. It writes what the cells show (`formatValue`, `displayFormat`), not what `render` draws, and `undefined` without rows. Leave columns out
that are only buttons.

## Context menu

It has copy, paste, and what the options allow for rows and columns. Yours come above:

```js
AVGrid.create(element, {
    rows,
    columns,
    getContextMenuItems: ({ target, row }) => (target === "cell" ? [{ label: "Open", icon: "open-link", onClick: () => open(row) }] : []),
    menuIcons: { "pk-grid-copy": "duplicate" },
});
```

- The items are those of the [Menu](../../core/docs/components/menu.md). The event also has `column`, `rowKey`, `rowIndex`, `colIndex`, `selectedCount`, and `selection`, which is slow for
  very many rows.
- `disableContextMenu: true` leaves the menu of the browser, or of Persephone. `onGridContextMenu(event, items)` shows a menu of your own; `items` are the built-in ones, to be filtered by `id`.
- Ids: `pk-grid-copy`, `pk-grid-copy-as`, `pk-grid-copy-as-headers`, `pk-grid-copy-as-json`, `pk-grid-copy-as-html`, `pk-grid-paste`, `pk-grid-insert-rows`, `pk-grid-add-rows`, `pk-grid-delete-rows`,
  `pk-grid-insert-columns`, `pk-grid-add-columns`, `pk-grid-delete-columns`; in a header `pk-grid-insert-column`, `pk-grid-delete-column`.

## Keys

| Key | |
|---|---|
| Arrows, Page up, Page down | Another cell; with Shift a range |
| Home, End; Ctrl+Home, Ctrl+End | First or last row; first or last cell |
| Ctrl+Left, Ctrl+Right | First or last column |
| Tab, Shift+Tab | Next or previous cell, and out of the grid after the last one. `tabWraps: true` keeps it inside |
| Ctrl+A | All cells |
| Alt+Down | The filter of the column |
| Enter, F2, a letter | Edit; Space and Enter switch a boolean |
| Escape; Enter, Tab, Up, Down | In the editor: cancel; write |
| Delete | Empties the selected cells |
| Ctrl+C, Ctrl+Shift+C, Ctrl+V, Ctrl+X | Copy, copy with headers, paste, cut |
| Ctrl+Insert, Ctrl+Delete | Insert or delete rows; with Shift columns |

Sorting has no key.

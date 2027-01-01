---
title: "Data grid"
summary: "AVGrid: a table of any size with sorting, filters, search, editing, copy and paste. Start here, then open the one page that your task needs."
---

# Data grid: `@persephone-ui/av-grid`

A table for 100,000 rows and more, in plain TypeScript, in the look of the kit. For single items take a
[List](../../core/docs/components/list.md), for branches without columns a [Tree](../../core/docs/components/tree.md).

```js
import "@persephone-ui/core/core.css";
import "@persephone-ui/dates/dates.css"; // the filters use both
import "@persephone-ui/advanced/advanced.css";
import "@persephone-ui/av-grid/av-grid.css";
import { startTooltips } from "@persephone-ui/core";
import { AVGrid } from "@persephone-ui/av-grid";

startTooltips(); // once per page: cut off texts in cells and headers are shown as tooltips

const grid = AVGrid.create(element, {
    rows,
    columns: [
        { key: "id", name: "#", width: 80, dataType: "number", pinned: "left" },
        { key: "title", name: "Title", width: "100%" },
        { key: "state", name: "State", width: 110 },
        { key: "created", name: "Created", width: 120, displayFormat: "date" },
        { key: "isUrgent", name: "Urgent", width: 90, dataType: "boolean" },
    ],
    filterBar: true,
});
```

In a board, or a page without a build: [the files to copy](../../core/docs/board.md).

`element` is an element or a selector. Only `rows` is required: without `columns` they are found in the rows.

## Which page

Read only what the task needs. Every example runs as it is; what `rows`, `columns`, `element` and `grid` are is
[below](#the-examples).

| The task | Page |
|---|---|
| Name, width, format, order, groups, pinned or hidden columns; a button to choose columns; remember the layout | [columns.md](columns.md) |
| Draw a cell, colour it, sort by something else, copy something else | [cells.md](cells.md) |
| Change the rows, row keys, sort, search, a total below, "Load more", height | [rows.md](rows.md) |
| Edit cells, choices, own editor, check values, add and delete rows, save | [editing.md](editing.md) |
| Filters: conditions, ready values, the filter bar, a filter of your own | [filters.md](filters.md) |
| A server filters and sorts | [server.md](server.md) |
| Rows that open and close | [tree.md](tree.md) |
| Checkboxes for rows, the focused cell, ranges, copy and paste, context menu, keys | [selection.md](selection.md) |
| Colours, CSS classes, attributes for tests; clicking in a grid by script | [look.md](look.md) |
| The exact name or type of any option, column property, method or export | [api.md](api.md): search in it, it is long |
| Code that uses the old package `av-grid` | [moving-from-av-grid.md](moving-from-av-grid.md) |

## Rules

- **The container needs a height**; the grid fills it. In a panel that is a flex column: `flex: 1; min-height: 0`. A container
  without a height gets a grid of 400px. For a grid as high as its rows: `growToHeight: "300px"`, its greatest height.
- **The grid keeps its own state**: sort, filters, search, selection, widths. Read it with a method, or listen to a callback. Don't keep
  a second copy that you push back on every change.
- **Everything is an option**, in `create()` and later in `grid.update({ … })`; a wrong one throws an `AVGridError` that says what
  to write. `undefined` means the default again.
- **Changed rows**: give a new array to `grid.setRows(rows)`. After changing a row object in place call `grid.refresh()`.
- **Rows need a stable key** when they are loaded again: a property `id`, `key`, `_id`, `uuid` or `rowKey`, or the option `getRowKey`.
  Without one the selection and an open editor are lost.
- **`render` returns HTML.** Put every text from the data through `cell.highlight(text)`, which escapes it.
- **A cell's element is used again for other rows.** Never keep one, never change one from outside, and don't attach a popover to one. Use
  `render`, `cellClass`, `onCellClick`.
- `grid.dispose()` when the page takes the grid away.
- Rows all have one height, there is no undo, and more than about 1.3 million rows can't be scrolled to.

## When something is wrong

`grid.getState()` is plain JSON with all that the grid thinks: rows, columns, sort, filters, focus, what is in view. Log it first.

| You see | Look at |
|---|---|
| Nothing, or an empty box | `getState().viewport`: `height: 0` or `width: 0` is a container without a size. `rowCount: 0` with `sourceRowCount > 0`: a filter or the search |
| No look at all, or none in the filters | The four stylesheets |
| Changed data isn't shown | `setRows`, or `refresh()` after a change in place |
| A computed column isn't sorted | `sortValue`: see [cells.md](cells.md#which-function-is-used-for-what) |
| A click in a test does nothing | [look.md](look.md#in-a-test) |

## The examples

`element` is a `<div>` with a height, `grid` a grid that exists, `columns` those above, and `rows` are such tickets:

```ts
interface Ticket {
    id: number;
    title: string;
    owner: string | null; // "Ada", "Alan", "Grace", "Linus"
    state: "open" | "waiting" | "closed";
    hours: number;
    created: string; // "2026-03-11"
    isUrgent: boolean;
    tags: string[]; // "bug", "idea", "docs"
}
```

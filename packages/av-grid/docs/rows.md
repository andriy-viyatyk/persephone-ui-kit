---
title: "Rows of the grid"
summary: "Change the rows, their keys, sort, search, rows below the last one, height of the rows and of the grid, scrolling."
---

# Rows

## Change them

```js
grid.setRows([...rows, { ...rows[0], id: 9999, title: "New" }]); // other rows: keeps scroll position, selection, sort and filters
rows[0].title = "Changed"; // the same rows with other values
grid.refresh();
```

`getRows()` are all rows, `getVisibleRows()` those that pass the filters and the search, in the order of the screen. Every index in
the API counts the visible ones; a **row key** is always the same row. Use the key when you remember a row.

The key is the first of `id`, `key`, `_id`, `uuid`, `rowKey` that the rows have, as a text. Otherwise:
`getRowKey: (row) => row.path`. It has to be unique, cheap, and the same after loading again.

The user may also add, edit and delete rows: [editing.md](editing.md).

## Sort

A click on a header: ascending, descending, not sorted.

```js
AVGrid.create(element, { rows, columns, sort: { key: "created", direction: "desc" }, onSortChange: (sort) => console.log(sort) });
grid.setSort({ key: "title", direction: "asc" });
grid.setSort(undefined);
```

- `multiSort: true`: Ctrl and a click add a column. `sort`, `getSort()` and `onSortChange` then have arrays.
- `disableSorting: true`: the headers don't sort, `setSort` still does. Not for a single column.
- To sort by something else than the value: `sortValue` in [cells.md](cells.md#sort-copy).

## Search

```js
search.oninput = () => grid.update({ searchString: search.value });
```

Shows the rows that have all the words, in any order, in one or several of the visible columns, and marks them.
`highlightString` marks words and hides no row: for words that come from somewhere else, such as a search on a server.
`highlightSearch` is `"background"`, `"both"` or `false`.

To search in columns that are hidden too, or only in some of them, without numbers for example, choose the rows yourself:

```js
const searched = columns.filter((column) => ["title", "state"].includes(column.key)); // hidden or not
search.oninput = () => {
    grid.setRows(filterRows(rows, searched, search.value));
    grid.update({ highlightString: search.value });
};
```

## Below the last row

```js
const more = Object.assign(document.createElement("button"), { className: "pk-button", textContent: "Load more" });
AVGrid.create(element, {
    rows,
    columns,
    footerRows: [{ title: "Total", hours: rows.reduce((sum, row) => sum + row.hours, 0) }], // always in view, drawn like rows
    footerRowClass: () => "is-total",
    extraElement: more, // one element that scrolls with the rows
    whiteSpaceY: 40, // the room for it
});
```

Footer rows have the look of the columns: `formatValue`, `render` and `cellClass` are called for them too, with your footer row, so these must not
expect what only a real row has. They are only shown: never sorted, filtered, selected, edited or copied. `extraElement` is taken away with `null`.

A total that follows filters, search and editing. `onVisibleRowsChange` doesn't come at the beginning, nor after a cell was edited:

```js
const showTotal = () => {
    const visible = grid.getVisibleRows();
    grid.update({ footerRows: [{ title: `${visible.length} tickets`, hours: visible.reduce((sum, row) => sum + row.hours, 0) }] });
};
const grid = AVGrid.create(element, { rows, columns, editable: true, onVisibleRowsChange: showTotal, onDataChange: showTotal });
showTotal();
```

An empty grid has no text of its own. Show one with `extraElement`, or instead of the grid, with the look of [an empty panel](../../core/docs/page.md#a-panel-with-nothing-to-show):

```js
const empty = Object.assign(document.createElement("p"), { textContent: "No tickets yet", hidden: true });
element.after(empty);
const showRows = (rows) => {
    grid.setRows(rows);
    element.hidden = rows.length === 0;
    empty.hidden = rows.length > 0;
};
showRows([]);
```

## Height

| Option | |
|---|---|
| `rowHeight` | 24. All rows have the same |
| `headerHeight` | As `rowHeight`. With groups the header is twice as high |
| `growToHeight` | `"300px"`: as high as its rows, up to this, instead of as high as its container |
| `growToWidth`, `fitToWidth` | The same sideways; no room after the last column |
| `cellBorders: false` | Without the lines |

## Scroll

```js
await grid.scrollToRow(50, "center"); // "top", "center", "bottom", "nearest"
grid.setRows(rows.slice(0, 60));
grid.scrollToRowAfterPaint(59); // right after the rows, a sort or a filter have changed
```

`scrollToCell(row, column)` does both directions. All of these, and the scrolling of `focusCellByKey`, know only the rows that are drawn already: for a row that was just added take `scrollToRowAfterPaint`. `initialScroll: { top, left }` and `onScrollChange` bring a place back after a reload.
After moving the grid to another place in the page, call `grid.revalidate()`.

---
title: "Cells of the grid"
summary: "Draw a cell, format it, give it classes, sort or copy by something else, and which function is used for what."
---

# Cells

## A text: `formatValue`

`formatValue(column, row)` returns the text of a cell. Search, filters and copy use the same text. Take it whenever a text is enough.

```js
AVGrid.create(element, {
    rows,
    columns: [
        { key: "hours", name: "Hours", dataType: "number", formatValue: (column, row) => row.hours.toFixed(1) + " h" },
        { key: "summary", name: "Summary", formatValue: (column, row) => `${row.owner ?? "Nobody"}: ${row.title}`, sortValue: (row) => row.owner },
    ],
});
```

## HTML or an element: `render`

```js
const tones = { open: "info", waiting: "warning", closed: "success" };
AVGrid.create(element, {
    rows,
    columns: [
        { key: "state", name: "State", render: (cell) => `<span class="pk-tag" data-tone="${tones[cell.value]}">${cell.highlight(cell.value)}</span>` },
        { key: "title", name: "Title", render: (cell) => `<span class="pk-grid-cell-text"><b>#${cell.row.id}</b> ${cell.highlight(cell.value)}</span>` },
        // A state: a dot and a word. A cell of a number looks the same, with align: "right".
        { key: "waiting", name: "Late", render: (cell) => (cell.row.hours > 30 ? `<span class="pk-grid-cell-text"><span class="pk-dot" data-tone="warning"></span> Late</span>` : undefined) },
    ],
});
```

- `cell` is `{ value, row, column, rowIndex, colIndex, rowKey, highlight }`. Return HTML, an `Element` (also an icon of the kit), or `undefined`
  for an empty cell.
- **`cell.highlight(text)` escapes a text** and marks the words of the search in it. Use it for everything that comes from the data.
- `<span class="pk-grid-cell-text">` cuts a long text off with "…", and shows all of it in a tooltip. **It is the cell's own child, with everything in it**: icon, dot and text.
  Inside of an element of yours it cuts nothing, and a long number at the right loses its beginning, so it looks like another number. The cell is a flex box: a space between two
  children of it disappears.
- A `render` is drawn for every visible cell while scrolling. Keep it short; no `new Select()` in it.
- The cell is still sorted by its value, and searched and filtered by `formatValue` or its value, not by what is drawn.

**Buttons in a cell.** Draw them, and listen on the grid, because the cells are used again:

```js
AVGrid.create(element, {
    rows,
    columns: [
        ...columns,
        {
            key: "actions",
            name: "",
            width: 40,
            filterType: null,
            hideable: false,
            render: () => {
                const button = document.createElement("button");
                button.className = "pk-icon-button";
                button.dataset.size = "small";
                button.title = "Open";
                button.setAttribute("aria-label", "Open");
                button.append(icon("open-link"));
                return button;
            },
        },
    ],
    onCellClick: (cell, event) => {
        if (event.target.closest("button")) open(cell.row);
    },
});
```

## Classes

| Hook | Of | Gets |
|---|---|---|
| `cellClass` of a column | its cells | `cell`, or it is a text |
| `headerClass` of a column | its header | `{ column, colIndex }`, or it is a text |
| `onCellClass`, an option | every cell | `cell` |
| `rowClass`, an option | every cell of a row | `{ row, rowIndex, rowKey }` |

They return a class, an array of them, or `undefined`. In the stylesheet write two classes, `.pk-grid-data-cell.is-late`; one alone is
weaker than the grid's own rule.

```js
AVGrid.create(element, {
    rows,
    columns: [{ key: "hours", name: "Hours", cellClass: (cell) => (cell.value > 30 ? "is-late" : undefined) }, { key: "title" }],
    rowClass: ({ row }) => (row.state === "closed" ? "is-done" : undefined),
});
```

```css
.pk-grid-data-cell.is-late { color: var(--pk-danger); }
.pk-grid-data-cell.is-done { color: var(--pk-text-muted); }
```

A row has no element of its own, so `rowClass` is asked for each cell.

## Sort, copy

- `sortValue: (row) => any`: the column is sorted by this. For an order such as critical, high, low, return numbers.
- `rowCompare: (a, b) => number`: only when two rows have to be compared. It is slower. The grid turns it round for descending.
- `copyValue: (cell) => any`: what is copied, when the text on the screen is wrong for a spreadsheet.

```js
const order = { open: 0, waiting: 1, closed: 2 };
AVGrid.create(element, {
    rows,
    columns: [{ key: "state", name: "State", sortValue: (row) => order[row.state], copyValue: (cell) => cell.value.toUpperCase() }],
});
```

## Which function is used for what

The first one that the column has:

| For | |
|---|---|
| The screen | `render`, the tick of a boolean, `formatValue`, `displayFormat`, the value |
| Sorting | `rowCompare`, `sortValue`, the value. **Never `formatValue`**: a computed column needs a `sortValue` |
| Search, and filters with a text | `formatValue`, `displayFormat`, the value |
| The list of a filter | `filterValues`, `formatValue`, the value |
| Copy | `copyValue`, `formatValue`, `displayFormat`, the text of `render`, the value |
| Paste | `validate`, or `options` and `dataType` |

The text of a cell outside of the grid: `columnDisplayText(column, row)`.

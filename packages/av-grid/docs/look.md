---
title: "Look and markup of the grid"
summary: "CSS variables, classes and attributes that are safe to use, and how to click in a grid by script."
---

# Look and markup

The grid has the look of the kit in every theme by itself. Don't style it to match a page. For one that differs, set these on `grid.element`, or on
anything around it:

| Variable | |
|---|---|
| `--pk-grid-cell-padding` | Left and right in a cell, 8px |
| `--pk-grid-cell-bg`, `--pk-grid-cell-text` | |
| `--pk-grid-header-bg`, `--pk-grid-header-text` | The background can't be see-through: rows scroll below it |
| `--pk-grid-line` | Between the cells |
| `--pk-grid-hover` | The row under the mouse |
| `--pk-grid-selection`, `--pk-grid-selection-edge` | Selected cells and rows |
| `--pk-grid-search-match` | Words that were searched |
| `--pk-grid-tree-indent`, `--pk-grid-tree-spinner` | |

They are declared on `.pk-grid`, so a stylesheet needs a stronger selector, such as `.my-page .pk-grid { … }`. Colours for cells come from classes: see [cells.md](cells.md#classes).
Use the variables of the kit for them, `var(--pk-danger)`, never a fixed colour. The height of the rows is the option `rowHeight`, not CSS.

## Classes and attributes

Only these are for you. How the elements lie in each other can change.

| | |
|---|---|
| `.pk-grid` | The root, `grid.element`; `data-name` is the option `name` |
| `.pk-grid-header-cell`, `.pk-grid-group-cell`, `.pk-grid-data-cell`, `.pk-grid-footer-cell` | The cells. Also `data-type="header-cell"`, `"group-cell"`, `"data-cell"`, `"footer-cell"` |
| `data-row`, `data-col`, `data-column-key` | Of a data cell: index of the visible row and column, and the key of the column |
| `.pk-grid-focused`, `.pk-grid-in-selection`, `.pk-grid-row-selected`, `.pk-grid-row-hovered`, `.pk-grid-editing` | States of a cell |
| `.pk-grid-cell-text` | A text that is cut off with "…" |
| `data-sort="asc"`, `data-type="filter-button"`, `.pk-grid-column-filtered` | In a header |
| `data-type="cell-editor"` | The open editor |
| `.pk-grid-filter-bar`, `.pk-grid-filter-chip`, `.pk-grid-filter-popover` | The filters |
| `data-type="columns-button"`, `.pk-grid-columns` | The button for the columns, and its list |
| `data-name="grid-filter"`, `"grid-columns-list"` | What opens for a filter and for the columns, for tests. The names of the buttons in them: [testing.md](../../core/docs/testing.md#names) |
| `.pk-render-viewport`, `.pk-render-sticky-top` | What scrolls; the whole header |

Never change `position`, `overflow`, `transform`, `width` or `height` of them.

## In a test

- Only what is in view is in the page. Row 5,000 has no element until `await grid.scrollToRow(5000)`. It is drawn in the next frame, so wait for one.
- First try methods: `focusCell`, `selectRange`, `startEdit`, `setCellValue`, `pasteText`, `setSort`, `setFilters`, and look at `getState()`, `getSelectionText()`.
- `element.click()` doesn't move the focus: the grid listens to `pointerdown`. By script send all of it:

```js
const cell = grid.element.querySelector('[data-type="data-cell"][data-row="3"][data-col="1"]');
const { left, top } = cell.getBoundingClientRect();
const at = { bubbles: true, cancelable: true, clientX: left + 9, clientY: top + 9, button: 0, buttons: 1, pointerId: 1, isPrimary: true };
cell.dispatchEvent(new PointerEvent("pointerdown", at));
window.dispatchEvent(new PointerEvent("pointerup", { ...at, buttons: 0 }));
cell.dispatchEvent(new MouseEvent("click", at));
grid.element.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
```

- Keys work this way too, but not Ctrl+C and Ctrl+V: the browser starts those only for a real key.
- What opens above the page (menu, filter, list of an editor) isn't inside of the grid, but at the end of the page or in the open dialog.

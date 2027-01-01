---
title: "Moving from av-grid"
summary: "What to change in code that uses the old package av-grid 2.x: imports, options, filters, menu, stylesheet."
---

# Moving from `av-grid` 2.x

`AVGrid`, its options, methods and callbacks have the same names and do the same, where nothing is written here. A wrong option throws and says what to write. A method with an old name is missing: `grid.destroy is not a function`.

1. Change the imports, and load the stylesheets.
2. Rename what is in the tables below. Search for `destroy`, `setOptions`, `.element`, `invisible`, `avg-`, `textFilter`, `showMenu`, `Popover`, `injectStyles`, `menuIcons`, and for code that reads `filter.value`.
3. Delete the stylesheet that made the old grid look like the page.
4. Open the page: sort, filter, edit, copy, context menu, and one filter stored by the old version.

## Imports

| `av-grid` | Now |
|---|---|
| `import { AVGrid } from "av-grid"` | `from "@persephone-ui/av-grid"` |
| the script `av-grid.umd.js` with the global `avGrid` | modules. In a board, or a page without a build: [the files to copy](../../core/docs/board.md) |
| styles come by themselves; `injectStyles`, `avGridCss`, `AVGRID_STYLE_ID` | `core.css`, `dates.css`, `advanced.css` and `av-grid.css`, loaded by the page in this order. The three are gone |
| `av-grid/react` | gone. Create the grid in an effect, and call `grid.dispose()` at its end |
| `showMenu`, `Menu`, `Popover` | `Menu`, `Popover` of `@persephone-ui/core`, with other options |
| `VirtualList` | `List`, `MultiList` of `@persephone-ui/core` |
| `createButton`, `createIconButton` | `<button class="pk-button">`, `<button class="pk-icon-button">` |
| `OptionsFilterContent`, `TextFilterContent`, `CustomFilterContent` | gone; the popover is `grid.showFilterPopover()` |
| `TEXT_FILTER_OPS`, `textFilterOpLabel(op)` | `FILTER_OPS`, `filterOpLabel(op)`, now for all conditions |
| `optionsFilterValues(filter, …)` | `grid.describeFilter(filter).values` |
| `av-render-grid` | `@persephone-ui/render-grid` |
| `RenderGrid` and the other parts of the engine, from `av-grid` | from `@persephone-ui/render-grid` |
| `recordsToCsv`, `csvToRecords` | `toCsv`, `parseCsv` of `@persephone-ui/core`: rows of cells, a header is a row. What the grid shows: `rowsToCsvText` |
| `AVGridModel`, `FiltersModel` and the other models | gone; use the methods of `AVGrid` |

Without a build this is the larger part of the work, because the page becomes a module:

- The global of the old script was `avGrid`, or `AVGrid` in some copies, with the grid in it: `AVGrid.AVGrid.create(…)`. Now it is `import { AVGrid }`.
- What is at the top of a module isn't global. Other scripts of the page that use it become modules too, or get it as an argument.
- A library that is only there as a classic script stays one: `<script src="lib/xlsx.js"></script>` before the module, which then reads its global.

## Names

As in all components of the kit:

| Before | Now |
|---|---|
| `grid.destroy()`, `grid.isDestroyed()` | `grid.dispose()`, `grid.isDisposed`, without brackets |
| `grid.setOptions({ … })` | `grid.update({ … })` |
| `grid.element` | `grid.root` |
| The same of a `FilterBar` and a `ColumnsButton`; `setOptions` and `destroy` of a `RenderGrid` and a `MeasuredRowGrid` | `root`, `dispose()`, `update({ … })` |
| `destroy` in what an `editor` of a column, or the body of a filter, returns | `dispose`; `element` stays |
| `invisible` of an item of the context menu | `hidden` |
| `destroyed` in `grid.getState()` | `isDisposed` |

## Filters: `value` is always a condition

This changes code that reads `getFilters()`, `onFiltersChange` or a stored filter, above all a server.

| | Before | Now |
|---|---|---|
| A list | `[{ value, label }]` | `{ op: "in", values: [{ value, label }] }` |
| A text | `{ op: "contains", text }` | the same, with more conditions |
| `type` | `"options"`, `"text"` | only there for a filter of your own |

- The old forms are still read: `setFilters([{ columnKey, value: ["open"] }])`, and filters that the old version has stored.
- `filter.value.map(…)` becomes `filter.value.values.map(…)`, after a look at `filter.value.op`. Test `op` and not `type`.
- The user can choose conditions that your server doesn't know: `notIn`, `containsAny`, `range`, … **With `externalFilter` give every column `filterOps`**, for example `["in"]`.
- `textFilterOps` of a column is `filterOps`. Without it a column has all that fit.
- `contains` finds all words in any order; it looked for the whole text.
- Columns with `displayFormat: "date"` or `"dateTime"` open with a range of days. `filterType: "options"` brings the list back.
- A filter of your own for a range of dates or numbers can probably go: `filterType: "date"` or `"number"`.
- `showFilterPopover(key, { anchor })` has no `offset`, `size` and `onResize`.

## Columns

- A status column needs a `render`; the value of its key was enough before.
- A `render` that was only there to make a text safe can go: the text of a cell, and what `formatValue` returns, is never read as HTML. Without the `render` the words of a search are marked and a long text has
  a tooltip.
- The user can hide columns when there is a columns button. Code that counts `getColumns()` has to leave out those with `hidden`: [selection.md](selection.md#cells).

## Context menu

`icon` is the name of an icon of the kit or an element, no longer SVG as a text; the same in `menuIcons`. `minor` is gone. The ids begin with `pk-grid-` instead of `avg-`, such as `pk-grid-copy`.

## Look

Rows are 24px high, as before. A yes / no column looks as it did; header, filter bar, popovers and menu have the look of the kit. Classes are `pk-grid-…` instead of `avg-…`, those of the engine
`pk-render-…`; `data-type` attributes are the same. Most old rules aren't needed any more: look at the page without them first.

| Before | Now |
|---|---|
| `--avg-header-bg`, `--avg-header-text`, `--avg-grid-line` | `--pk-grid-header-bg`, `--pk-grid-header-text`, `--pk-grid-line` |
| `--avg-hover-bg`, `--avg-selection-bg`, `--avg-selection-border` | `--pk-grid-hover`, `--pk-grid-selection`, `--pk-grid-selection-edge` |
| `--avg-cell-bg`, `--avg-cell-text`, `--avg-cell-padding-x` | `--pk-grid-cell-bg`, `--pk-grid-cell-text`, `--pk-grid-cell-padding` |
| `--avg-search-match`, `--avg-tree-indent`, `--avg-tree-spinner` | `--pk-grid-search-match`, `--pk-grid-tree-indent`, `--pk-grid-tree-spinner` |
| `--avg-font-size`, `--avg-accent`, `--avg-menu-…`, `--avg-button-…` and the others | the variables of the kit: [theme](../../core/docs/theme.md) |

The new ones can be set on anything around the grid; the old ones worked only on the grid itself.

- Texts of the grid are in `gridTexts`, for a translation. All of them have the type `GridTexts`, see [helpers](../../core/docs/helpers.md#the-texts-of-the-kit).
- With `growToHeight` the root has an inline `display: flex`. Hiding it from a stylesheet needs `!important`.

## New, and often a reason to delete code

`AVGrid.createColumnsButton`, `persistColumns`, `resetColumns()`, `hideable`: a list of columns, and remembering them ([columns.md](columns.md)). `filterPresets`, `filterOps`, `filterType: "number"` and
`"date"` ([filters.md](filters.md)). Cut off texts get a tooltip when the page has called `startTooltips()`.

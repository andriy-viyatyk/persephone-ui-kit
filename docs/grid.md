# Inside the grid

For whoever changes `packages/render-grid` or `packages/av-grid`. How to *use* the grid is in
[`packages/av-grid/docs`](../packages/av-grid/docs/index.md).

## Three rules that carry the speed

Each one is easily broken by a change that looks like tidying up, and no unit test notices.

1. **The scroll offset stays out of `RenderGridModel.inputChanged()`.** Scrolling draws only the cells that have come into view. With the offset
   in there every frame would draw all of them.
2. **A cell gets its element in this order**: `p.previous ?? p.recycle?.() ?? document.createElement("div")`; in the grid that is `cellElement(p)`.
   - `previous` keeps the element, so the focus and an open editor survive a repaint. Without it a full repaint costs twelve times as much.
   - `recycle` gives an element of another cell, as that one has left it: write every property that you ever set. After it `applyCellStyle` puts it in its place.
3. **Listeners are on the root, never on a cell** (`GridInteractions.ts`). They find the cell by `data-row`, `data-col` and `data-column-key`.
   - A state that a handler wants to show goes into the model (`model.flags`), because a repaint writes `className` anew.
   - What lies *in* a cell, such as a checkbox or the arrow of a tree, reacts to `pointerdown`. The press itself repaints the cell, so a `click` arrives somewhere
     else. A test that sends all events at once doesn't see that; it needs a frame in between.

Also: a scrolled out cell isn't told that it is gone. Who owns something in a cell, as `EditingModel` does, asks on scroll whether it is still in view.

## The engine, `packages/render-grid`

It has no stylesheet; what it needs is inline. The viewport scrolls by itself with the wheel and by touch; its own scrollbar is hidden. The scrollbars that one sees are two empty strips,
and dragging one moves the viewport and draws in the same event, because a drag can pass thousands of rows in a frame. Don't write the strip's `scrollTop` while drawing: it forces a
layout. Don't move the content with a transform: the sticky header would go with it.

When the content gets shorter, the browser moves the strip itself; `pulledBack()` tells that from a drag. With `growToHeight` the root is a flex column, written inline.

## The grid, `packages/av-grid`

| Where | |
|---|---|
| `AVGrid.ts` | The class for the page: only wiring |
| `optionTable.ts` | One entry for each option: how it is checked, and what happens when it changes. `create()` and `setOptions()` both read it. A new option without an entry doesn't compile |
| `validate.ts` | Checks, with messages that say what to write, and what is found in the rows: columns, widths, key |
| `model/` | The state. `AVGridModel` holds the parts; no DOM, except the clipboard |
| `view/` | What is drawn. `DataCell.ts` runs for each cell of each repaint: no allocation without need |
| `cellValue.ts` | What a value *is*: how it reads, what a typed text becomes, which of two is first. Nothing else may answer that |
| `filterRows.ts`, `filterCondition.ts`, `filterOps.ts`, `filterPresets.ts` | The filters without a page |

- Models tell each other through `AVGridEvents` and `AVGridData`, which collects changes into one event.
- `WriteModel` is the only one that writes values. Code of the page (`onEdit`) runs between two cells and may replace the rows, so rows and columns are known by key and never by place.
- `ChangeModel` makes one `onDataChange` of everything that happens in one action. `RowCarry` finds a row again after `setRows`.
- While an edit is going on, `RowsModel` keeps the order of the rows, until the next sort, search or filter.
- The checkbox column is an ordinary column with `render`; it isn't in `getColumns()`.
- A header of a group is no cell: `GroupHeader.ts`.
- There are no elements for rows. That keeps scrolling cheap, and it means that a screen reader gets cells without rows.

### Filters

A filter is a condition, `{ op: "contains", text }`, whatever its column holds:

- `filterOps.ts` is the table of the conditions: what each one needs, and which columns offer it. A new one begins there.
- `filterCondition.ts` reads what a page wrote into the full form, tests a row, and writes the text of a tag. Everything that
  enters the grid goes through `readCondition`; after that only the full form exists. It knows no page.
- `filterPresets.ts` has the periods for dates, such as "Last month", and reads those of a column. A stored period is worked out
  anew from the day of today each time the rows are filtered.
- `view/ConditionFilter.ts` is the popover: the line with the condition, and a part for each kind of input. `ValuesPart.ts` is
  the list, `DatesPart.ts` a date field with two months below it; numbers are the `NumberRange` of `advanced`. What is stored must come back
  from the popover unchanged; `ConditionFilter.test.ts` asks this of every condition.
- A filter of the page's own (`filter` of a column) has none of this: its value is its own (`OwnFilter.ts`).

The cells of a header are used for other columns while the grid scrolls, so the popover is given a function as its anchor.

### Columns

`ColumnArrangement` holds how the page wants the columns, beside `options.columns`, which has what the user has made of them.
Reset and `persistColumns` work with the difference. So the two ways in have to stay apart: `takeColumns` for what the page
gives, `setColumns` for everything else. The list of the button is a `MultiList`; it moves a column with the same event as a
drag in the header.

## Decisions that stay

They come from `av-grid`, and look like mistakes to somebody who doesn't know them:

- Text that is no number, or an emptied one, becomes `0` in a number column; Delete writes `null`. A page changes it with `validate`.
- The grid escapes nothing in `render`: that is up to the page, with `cell.highlight()`.
- `onEdit`, `onAddRows` and the others come before a change and can refuse it; `onDataChange` comes after it. The methods work without the `can…` options.
- A wrong option throws. What is stored and no longer fits is only a warning.

## Test it

- `npx vitest run packages/av-grid`. The tests have no layout, so look at a change in a browser too: scroll far, with the wheel and the scrollbar, edit, drag a range.
- A change on the way of a paint or a scroll is measured with 100,000 rows and 12 columns, before and after. The numbers of step 4 in
  [`dev/tasks/av-grid.md`](../dev/tasks/av-grid.md) are the ones to compare with.

# The data grid: `@persephone-ui/av-grid`

`av-grid` 2.16.1 (`d721966`) is copied with its tests, and its own popover, menu, lists, inputs, buttons, checkboxes and
icons are replaced by those of `core`. The old packages `av-grid` and `av-render-grid` are deprecated when this one is
published.

## Decided

| What | Why |
|---|---|
| The class stays `AVGrid`, and options and methods keep their names, unless `core` has another word for the same thing. | Persephone and nine boards use them. Moving over is then mostly a change of the import. |
| Classes are `pk-grid-…` and variables `--pk-grid-…`, those of the engine `pk-render-…`. | The prefix of the kit. A page can have the old grid and this one at the same time. |
| The engine is called `@persephone-ui/render-grid`. | It needs a name in the scope, and it changes here now. |
| The stylesheet is CSS, imported by the page like that of `core`. The option `injectStyles` goes. | One way for the whole kit. |
| What the owner of `av-grid` decided stays, for example that an emptied number is 0. | See `docs/decisions.md` there. |
| No new features in steps 1, 2 and 4. | A difference is then always a mistake. |
| No React wrapper. | The user: nothing uses it. |

## Steps

Each one is shown to the user and committed after their yes.

1. [x] **The copy.** Engine and grid with all their tests, new names, builds, the first page in the storybook. It works
       as the old one does, and still has its look.
2. [x] **Look and parts.** Colours, sizes and corners of the kit; its menu, tooltip, icons, checkboxes; the
       options editor with its list and popover. The old menu and the old look are deleted.
3. [x] **Filters.** The filter popovers with the kit's lists, inputs and buttons, and extended: each kind of column gets
       conditions of its own, such as contains, is empty, a range of numbers, a period with the calendar. The filter bar
       with the kit's tags. Its plan: [`av-grid-filters.md`](av-grid-filters.md).
4. [x] **The engine.** Its two bugs are repaired, and the workarounds in `ListBase` and `list.css` go. Speed with 100,000
       rows is compared with the old one.
5. [x] **Stories and reference.** All options, written for an agent; `docs/grid.md` for whoever changes the grid; a guide
       for moving over from `av-grid`.
6. [x] **A button to choose and order the columns.** Perhaps with widths and order kept in the browser.

## Progress

- **Step 1.** Copied by a script from `d721966`; the only hand-made changes are the stylesheet as a file, no
  `injectStyles`, version 0.1.0, and three tests that had to do with these. Left out: the React wrapper, the test of the
  documents, `docs/` except `api.md`. That still describes the old look and theming; step 5 replaces it.
- Tested: 397 tests of the engine and 1,674 of the grid. In Edge: sorting, search, filter, menu, scrolling through 100,000
  rows, editing, options, a number, Delete, checkbox, tree; and the lists, selects, tree and calendars of `core`, because
  the classes of the engine have new names.

- **Step 2.**
  - The look is `src/grid.css`, new and only with the kit's variables. `src/oldFilters.css`, `view/Popover.ts`,
    `view/VirtualList.ts` and `view/Button.ts` are the old parts that the filters still use; they go in step 3.
  - The menu is the kit's. Its items may have an `id`; `icon` is the name of an icon or an element, no longer SVG text.
    `minor` is gone, and what deletes is red. `Menu` and `showMenu` are no longer exported by the grid.
  - `view/OptionList.ts` is a `List` of the kit that the options editor moves, because the focus stays in the cell. For it
    `handleKey` of `ListBase` is `protected`, and `widestRow` has a file of its own in `core`.
  - A yes / no column looks as in the old grid, which the user wants: a tick or nothing, and an outlined box only under the
    mouse. The checkboxes that select rows are the kit's.
  - A cut off text in a cell or a header is shown as a tooltip, when the page has called `startTooltips()`. The header had a
    `title` always.
  - All texts are in `gridTexts`, except those of the filters. "Add row" and "Copy as" changed a little.
  - A footer row has no checkbox any more.
  - Tested: 2,046 unit tests of the engine and the grid; in Edge 45 checks with mouse and keyboard in Persephone and
    Persephone Light, 17 of them in Monokai too, also in a dialog; selects and tree of `core`. With 100,000 rows creating,
    repainting and scrolling take as long as in the old grid.

- **Step 4.** In `RenderGrid.ts`:
  - When the content gets shorter, the browser moves the engine's scrollbar to the new end. That is no longer taken for a
    drag, so the view stays where it is or goes to the row that was asked for. The same sideways, with fewer columns.
  - In that case one frame was painted without any row. Now the rows of the new end are in it.
  - With `growToHeight` the root is a flex column with an inline `display`, so in a lower flex container the viewport gets
    lower and scrolls. Who hides the root from a stylesheet needs `!important`.
  - `ListBase.fitScrollbar` and the two rules of `list.css` are gone.
  - Tested: 401 tests of the engine, 2,096 in all; in Edge 32 new checks of the engine and the grid, and the earlier ones
    of the grid, lists, selects, tags, path, tree and calendars.
  - With 100,000 rows and 12 columns, against `av-grid` 2.16.1 (ms, median): create 14.3 / 14.0; 60 jumps of the
    scrollbar 569 / 564; 60 steps of the wheel 76 / 73; draw all cells again 2.0 / 1.5; search 97 / 94; sort 17 / 17.

- **Step 6** (before step 5, so that the reference can describe it).
  - `AVGrid.createColumnsButton(element, { grid })`, or `filterBar: { columnsButton: true }`; for that `filterBar` takes an
    object, with `pinned` and `clearButton` too. The list has a checkbox per column, a handle, a search from 12 columns on,
    and "Reset". Pinned columns and groups keep their place, as in the header.
  - New: `hideable: false` of a column, `resetColumns()`, `persistColumns: { name }`. Stored is only what differs from the
    page's columns, so a later version of the page can change the others.
  - In `core`: Alt with an arrow moves an item of a list that can be dragged; `locked` of an item with a checkbox.
  - Tested: 18 new unit tests, 2,114 in all; in Edge 32 checks with mouse and keyboard in three themes, and the earlier ones
    of the grid, of lists and of selects.

- **Step 5**, and with it the reference for the whole kit.
  - `api.md` of the old grid (3,168 lines) is replaced by an index and ten pages, one for each task, each about 700 to 1,800 tokens, and two generated lists. `core` has
    the same with a page for each component.
  - `scripts/docs` makes the generated ones and tests all: 200 tests.
  - An agent that knew only these pages built a page with list, grid, filters, editing, dialog and CSV, without a build. It worked at the first try; what it had to guess is
    in the pages now.
  - Repaired: a button with a `title` in a cell lost its click when the page had called `startTooltips()`, because the tooltip takes the title off while the mouse is on it. The grid
    now compares what `render` returns with a copy of what it drew (1.5 µs for each such cell).
  - What a page draws itself (cells, `editor` with the date input, `filter` with a slider, a total) is shown in the storybook, "Own cells, editors and filters".

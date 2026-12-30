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

1. [ ] *(in review)* **The copy.** Engine and grid with all their tests, new names, builds, the first page in the storybook. It works
       as the old one does, and still has its look.
2. [ ] **Look and parts.** With it, the checkbox in a footer row goes (see below). Colours, sizes and corners of the kit; its popover, menu, tooltip, icons, checkboxes; the
       options editor with its list. The old parts are deleted.
3. [ ] **Filters.** The filter popovers with the kit's lists, inputs and buttons, and extended: each kind of column gets
       conditions of its own, such as contains, is empty, a range of numbers, a period with the calendar. The filter bar
       with the kit's tags. Its own plan first, because the value of a filter gets a new form.
4. [ ] **The engine.** Its two bugs are repaired, and the workarounds in `ListBase` and `list.css` go. Speed with 100,000
       rows is compared with the old one.
5. [ ] **Stories and reference.** All options, written for an agent; `docs/grid.md` for whoever changes the grid; a guide
       for moving over from `av-grid`.
6. [ ] **A button to choose and order the columns.** Perhaps with widths and order kept in the browser.

## Progress

- **Step 1, in review.** Copied by a script from `d721966`; the only hand-made changes are the stylesheet as a file, no
  `injectStyles`, version 0.1.0, and three tests that had to do with these. Left out: the React wrapper, the test of the
  documents, `docs/` except `api.md`. That still describes the old look and theming; step 5 replaces it.
- Tested: 397 tests of the engine and 1,674 of the grid. In Edge: sorting, search, filter, menu, scrolling through 100,000
  rows, editing, options, a number, Delete, checkbox, tree; and the lists, selects, tree and calendars of `core`, because
  the classes of the engine have new names.

## Found

- With `selectColumn` and `footerRows` a footer row has a checkbox, which does nothing. The old grid has it too.

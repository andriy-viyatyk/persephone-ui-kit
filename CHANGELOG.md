# Changelog

What changes for who uses the kit: a board, a page, Persephone. Newest first, by date, because a board copies the files of a commit: `VERSION.txt` beside them has its date.
**Breaking** is what a page has to be changed for when it updates; the entry says how. How the kit works inside, and its development, isn't here but in [`dev/log.md`](dev/log.md).

## 2027-01-02

- Tab list: the selected tab has an edge in the accent, a thicker one in a narrow list. There only its ground told it from the others, which is hard to see when all have the same icon.
- Slider: the part before the thumb has its colour again in the files for boards, and in a page that is built with Vite. Their minifier had written its rule in a way that no browser reads.
- Image viewport with `canPan`: on Linux and macOS the right button can move the picture. The menu that these systems open with the press comes with the release, and only after a click.

## 2027-01-01

- The packages can be installed from npm, all in the same version: `npm install @persephone-ui/core`. The first version is 0.1.0; 0.1.1 has the same content without a file of the build, `dist/.tsbuildinfo`. Nothing changes for a board, which has its own copy.
- Lists and trees that scroll: the place for the scrollbar is as wide as the thin scrollbar in it. It was wider, which looked like a large padding at the right of the rows.
- Documentation: [Design a view](packages/core/docs/design.md), how a good view looks, which layout fits, and questions to check a finished one.
- Grid: made with `rows: []`, before its rows are loaded, it finds their key, such as `id`, when they come. Until now each row had a key like `r0`, and `onFocusChange`, `setSelected` and others didn't know yours.
  A `getRowKey` written for this reason can stay.
- Documentation of the grid: a dot and a word in a cell, where `pk-grid-cell-text` works, fewer columns in a narrow window, search in hidden columns.
- The board build has `packages.json` too: the files of each package and what it needs, for a program that copies them. A board doesn't need it.
- `TabBar` in `@persephone-ui/advanced`: tabs beside each other, above or below what they show. It has the options of `TabList`, and `edge`.
- **Breaking** for a complete translation of `advancedTexts` in TypeScript: `allTabs`, the tooltip of the button that opens a menu with all tabs of a bar.
- Filters for dates in the grid, and the date range input: in a narrow window the two months are below each other. `DualCalendar` has `orientation: "auto"` for it.
- Filters of the grid: in a low window the buttons stay in view, and what is above them scrolls. They lay over the days. Their scrollbar, and that of a flyout, has the look of all others.
- `showProgress` with `delay: 0` covers at once; it faded in, and work that stops the page stopped it while nothing could be seen. Rules of your own against this, `animation: none`, can go.
- Splitter: it no longer makes the browser report “ResizeObserver loop completed with undelivered notifications”.
- Tree: a branch with `staysOpen` has its icon in line with those beside it, when one of them has an arrow.
- No warning about `position-visibility` in the console of a new Chromium.
- Documentation: [all texts of the kit](packages/core/docs/texts.md) with the components that show them, a narrow window, a panel with nothing to show, branches that only open, writing at the caret of a textarea.
- Tab list: the gap around the dot of a tab is an attribute, and no rule with `:has()` any more. A board with a very long page had found that rule slow.
- `RowDrag` for lists of your own: `isHorizontal`, for rows beside each other.
- `--pk-page-padding`: the room around the panels of a `.pk-page`, 6px as before. A host that leaves this room itself sets `--p-page-padding` to `0px`; Persephone does it for a board with `"ownPanels": true` in its manifest.
- **Breaking**: the grid has the names of all other components, and a menu the word that columns have too. Old → new:

  | Where | Old | New |
  |---|---|---|
  | `AVGrid` | `destroy()`, `isDestroyed()` | `dispose()`, `isDisposed` without brackets |
  | | `setOptions(options)` | `update(options)` |
  | | `element` | `root` |
  | | `destroyed` in `getState()` | `isDisposed` |
  | `FilterBar`, `ColumnsButton` of the grid | `element`, `destroy()` | `root`, `dispose()` |
  | `RenderGrid`, `MeasuredRowGrid` | `setOptions(options)`, `destroy()` | `update(options)`, `dispose()` |
  | What `editor` of a column and the body of a filter return | `destroy` | `dispose`; `element` stays |
  | An item of a menu, also in the grid | `invisible` | `hidden` |

- **Breaking**: `@persephone-ui/av-grid` exports the grid, `FilterBar`, `ColumnsButton`, the texts, and functions that answer as the grid does, such as `filterRows` and `rowsToCsvText`. All of them are in
  [`api-types.md`](packages/av-grid/docs/api-types.md). Gone are the models behind `grid.model`, and the functions that only they need. `RenderGrid` and the rest of the engine come from `@persephone-ui/render-grid`.
- **Breaking**: `recordsToCsv` and `csvToRecords` of the grid are gone. `toCsv` and `parseCsv` of `@persephone-ui/core` take and give rows of cells; a header is the first row.
- Popover and menu: the focus goes back to an editor that works with an `EditContext`, such as Monaco, also when they were opened with the mouse. Somebody who was in a grid, a list or a tree goes on there too.
- Popover and menu: closed with a second press on the button, they give the focus back as with Escape. Closed with a press on something that doesn't take the focus, such as a splitter, too; it was nowhere then.
- `hasLostFocusToOpener` for something of your own that opens above the page: the same for its button. `closeByPress` of a `Layer` gets what was pressed.
- Notification: a long text stays 10 seconds at most, no longer 60 ms for every character. An error stays as before.
- **Breaking** for a complete translation of the grid in TypeScript: `gridTexts.filterQuoted`, `(text) => string`, is new: the quotes around a text in a tag of the filter bar. Without one of yours they are English,
  as before. The name of a period that is left out has them too: `not "Last month"`.
- The focus goes back to the field, grid or list that the user has pressed last, and not to the one where they were writing before: after a context menu, a dialog or a multi-select. “Paste” in a menu of an input
  went into the other one. A press on a button still gives the focus back to where the user was writing.
- `showProgress`: a question that the work asks before its first `await` is no longer covered, so it can be answered. For that give the work as a function.
- Lists and trees:
  - A label with line breaks is shown in one line. Before, its lines lay above the rows around it.
  - When the item that was clicked is gone, the next one is outlined, and is the `keyItem`. Before, Enter opened it without a sign.
  - List with checkboxes, `MultiTree`: when the focus comes back, for example after a menu, the outline is at a selected item, and not at one that Ctrl and a click have just taken out. Delete was for that one. A row to which
    the arrow keys have gone keeps it. A class with a selection of its own overrides `isSelectedAt(index)`.
  - `reload` of a tree asks again also while an older answer is on its way.
  - `refresh()` of a category list reads `names` that were changed in place.
- Dialog: used again while work of the time before is still going on, it isn't closed by that, and its button can be pressed.
- Suggestions: Enter goes on to the form or dialog around the input while the user is at no item. When other items come and theirs is gone, they are at none, and no longer at the next one.
- Panel stack: a `value` whose panel comes later opens it then.
- Date input: a day that is clicked calls `onChange` once, also when the page refuses it.
- Grid:
  - A filter that is opened at an element beside the grid, such as a tag in a filter bar, stays open while the grid is hidden.
  - A filter for days up to 9999-12-31 finds that day also with a time, `9999-12-31T00:00:00`.
  - `rowsToCsvText` with `false` for the last argument writes commas.
- The pages for agents: a grid that a server filters and sorts, with more rows at the end, is one example now. Before, rows of two filters could stand below each other. `ShownNotification` is a type only and is no
  longer in the line to import: in a page without a build that line was an error.

## 2026-12-31

- What the kit draws by itself has a fixed `data-name`, for tests and agents: the x and the title of a dialog, the x of a notification, the progress overlay and its button, “+” of a tab list, the zoom of an
  image, the filter and the list of columns of a grid. A submenu has the name of its item and `-menu`. The rule and all names: [`testing.md`](packages/core/docs/testing.md).
- **Breaking** only for a test that went into the filter or the list of columns of a grid: their buttons had `data-action`, which was never described. `condition`, `clear`, `apply` and `reset` are now
  `data-name="filter-condition"`, `"filter-clear"`, `"filter-apply"` and `"reset-columns"`.
- Grid: a column may have an empty `key`. Rows such as `{"": 1}`, which is valid JSON, no longer end with an error.
- Lists and trees: the accessible name of a row is its label alone. Before, a screen reader also read the buttons in the row, and all that a page had added. A text in `trailing` is read after it, as a description.

- **Breaking**: names, made equal before boards get a copy. Nothing else has changed with them. Old → new:

  | Where | Old | New |
  |---|---|---|
  | CSS variables | `--tone` of a dot, a colour dot, a tag and others | `--pk-tone` |
  | | `--at` in the scale of a slider | `--pk-at` |
  | | all others without `--pk-`, such as `--gap`, `--ground`, `--width`; also `--pk-zoom-x`, `--pk-zoom-y`, `--pk-render-sticky-bottom` | `--_pk-…`: they belong to the kit alone, don't use them |
  | `List`, `Tree`, `MultiTree`, `CategoryList` | `onOpen(item)` | `onOpenItem(item)` |
  | | the method `open(item)`, in a class that extends one | `openItem(item)` |
  | `Tree`, `MultiTree` | `openBranches` | `branchesOpenAsItems` |
  | `Calendar`, `DualCalendar` | `onOpen(value)` | `onOpenDay(value)` |
  | `TabList` | `onClose(item)` | `onCloseItem(item)` |
  | `PanelStack` | `panels` | `items` |
  | `SegmentedControl` | `onChange(value, event)` | `onChange(value, item)` |
  | A button of `blockButtons` in the Markdown viewer | `title` | `label` |
  | What `notify` returns, as a type | `Notification` | `ShownNotification` |
  | `@persephone-ui/av-grid` | `searchWords` | the one of `@persephone-ui/core` |

- **Breaking**: `value` of a `TabList` and a `PanelStack` is `null`, no longer `undefined`, when nothing is selected, as everywhere. Both take `null` too.
- `name` for the items of lists, trees, selects, segmented controls, tab lists, panel stacks and presets, for the buttons of a tab and for the action of a notification, written as `data-name`, as menu items and
  the buttons of a dialog have it.
- `tooltip` may be a function that makes it when it is shown in a segmented control, a tab list and a panel stack too, as in a list. For a component of your own: `tooltipOf`, and the type `ItemTooltip`.
- `onChange` of a `PanelStack` gets the panel as its second argument.
- `focus()` for `TabList`, `PanelStack`, `Breadcrumb`, `FindBar` and `ImageViewport`.
- [`Suggestions`](packages/advanced/docs/components/suggestions.md) in `advanced`: a list below an input of the page, with what the user may mean, such as earlier searches. The path input and the tags input are made with it.
- Path input, tags input: arrow up on the first suggestion goes back to what is typed, and Enter is for that again.
- `ListBase` and `Floating`, for a list and for something above the page that work in another way than those of the kit: [`extending.md`](packages/core/docs/extending.md).
- An `<svg>` of another set of icons has the right size by itself where the kit has icons: in a button, an input, a header, the `icon` of an item. The icon of a tab may be one of another set for its buttons too.
- A frame from another site below the mouse no longer takes over what the user is dragging: a splitter, the handle of a popover, a minimap, an image, days, the edge of a grid column, a range of cells.
- List and tree: `maxRows: Infinity`, as high as all rows.
- The filter of a grid column with an empty `name` says which column it is for, with the key in brackets, as the list of columns does. `columnName` in `getFilters()` is empty still.

- **Breaking**: `update` does nothing for an option that is the same (`===`) as the present one. A page may give its whole state each time now: lists, trees, an open select and tab lists no longer
  go back to the selected item, and a branch that the user has closed stays closed. What to change:
  - An array or object that the page changes in place and gives again isn't noticed: give a new one, `update({ items: [...items] })`, or call the new `refresh()` of a list or tree.
  - A function for `items` of a menu isn't asked again with `update({ items })`: call the new `refresh()` of the menu.
  - A class that extends `View`: `onUpdate` gets only what is different, and isn't called for `update({})`. An option that the user changes has to be written into `this.props`, see
    [`extending.md`](packages/core/docs/extending.md). A class that extends a list and has a method `refresh` of its own needs another name for it.
- **Breaking**: a dragged row brings no text any more, so an input or editor of the page doesn't take its label by mistake. Where it should, write it in `onDragStart`:
  `event.dataTransfer.setData("text/plain", item.label)`.
- **Breaking** for a grid with the columns button: a column with an empty `name` is in the list too, under its key, "(actions)", so the user can hide it. Write `hideable: false` for a column with
  buttons, and it isn't there, as before.
- **Breaking** for a grid that filters texts with a time by day: `2026-03-11T22:30:00Z` is on March 11, the day that stands in the cell, and no longer on that of the browser's time zone. A column with
  `displayFormat` or `formatValue`, and `Date` values, go by the time zone as before.
- **Breaking** for a button of your own that opens something: the tooltip of an element with `aria-expanded="true"` is left out only when it has `aria-haspopup` too. The buttons of a menu, popover or
  select have both. An open branch of a tree has its tooltip now, or its whole name when that is cut off.
- Markdown viewer:
  - **Breaking** for a page that gave another `resolveUrl` to have everything drawn anew, for example to load the same images again: only the parts with other addresses are drawn now. What was drawn, a
    diagram, a selection and opened `<details>`, stays. For all of it give another `blocks`: `update({ blocks: { ...blocks } })`.
  - A link to a heading with an emoji works as GitHub writes it, `#-features` for “🚀 Features”, and so does one to a place that the author has called `links`, `images`, `title` or the like.
  - A link to a heading in a closed `<details>`, and `scrollToAnchor`, open it. `openDetails` of `core` does it for places of your own.
  - `[text]()` is a text and no link; before, it opened the page itself. `resolveUrl` isn't asked for an empty address any more.
  - A footnote is recognized directly below its text too, without an empty line between them.
  - Data at the beginning is recognized also when a comment, an empty line or a key such as `"title"`, `tides.title` or `назва` comes first.
  - A text that can't be read, for example with thousands of `>` in each other, or when `resolveUrl` throws an error, is shown as it is written, and the error goes to `reportError`. Before, `mount` or
    `update` failed.
  - The button “Copy” of a block has the `data-name` `copy`.
- Minimap: `leaveOut`, the attributes that the copy doesn't get, such as `data-testid`.
- Image viewport: with `keepView` zoom and place stay also when a version in between couldn't be shown. Ctrl+C copies the picture also when a text is selected elsewhere in the page.
- List and tree:
  - When the item where the keyboard is goes away or gets another `value`, the arrow keys go on from the next one, and no longer from the top. When a branch is closed around it, from the branch.
  - A click on a button in a row leaves the keyboard in the list, and an empty or loading list keeps it too. `focus()` works for these as well.
  - Tree: Enter in a search takes what was found, and not the selected branch that only holds it.
  - Tree: an item whose `value` is there already is left out, with a message in the console. Before, the whole tree failed.
  - `keyItem` of a list and `keyItems` of a `MultiTree` say what a key of the page is for, such as Delete. `selectedItems` isn't enough: the arrow keys may have gone to another row.
  - An element that `trailing` returns each time, instead of a new one, no longer gets lost while scrolling.
  - Tree: a page that loads the items itself says with `loading` and `error` of a branch how it goes, and its `loadItems` returns nothing. It is asked for every open branch without
    items, also for one that was opened in a search, and again when it gives its items and says nothing about the branch. Until now it had to return a promise that never ended.
  - Tree: when the items of a branch can't be loaded again, “Couldn't be loaded” stands above the old ones; before, these were gone. The button beside it has the `data-name` `try-again`.
  - Tree: `loadItems` isn't called any more for a heading (`section`) without `hasItems`.
- The texts of each package have a type for all of them, for a translation that the compiler checks: `Texts`, `DateTexts`, `AdvancedTexts`, `GridTexts`, `MarkdownTexts`. How to change the language
  while the page runs is in [helpers](packages/core/docs/helpers.md#the-texts-of-the-kit).
- Popover:
  - `content` may be a function that makes it each time the popover opens, an element or a component such as a `List`. A component is disposed when the popover closes.
  - `onClose` gets the reason: “user”, “page”, “dispose” or “anchor”. A page that remembers whether it is open needs to change that only for “user” and “anchor”.
  - When `onCancel` keeps it open, a click outside leaves what is below it open too.
  - With `takesFocus: false` it no longer takes the focus back to the field when it closes because the user leaves that with Tab or a click into a frame.
- Popover and menu: `within`, the part of the page it belongs to. It closes when this is hidden, also when it was opened at the mouse or at a point. The context menus of lists, tab lists and the
  grid, and the filter of a grid column, do so now.
- Popover and menu: opened at a point while a dialog is open and nothing has the focus, it is in front of the dialog and no longer behind it.
- Dialog: Enter in a field of a popover that was opened from the dialog no longer presses the main button of the dialog.
- Dialog and popover: the focus isn't lost any more when a dialog closes before another one that lies above it, or a popover before a dialog that was opened from it.
- `showProgress`: `delay`, `beside` for elements next to the covered panel that can't be used meanwhile, and `onFocusLost`. An element that two covers have made unusable can be used after the second one only.
- Notification: one that comes while the mouse is on the others stays until the mouse has gone.
- `hidden` hides everything of the kit, now also lists, trees, inputs, selects, text areas and fields.
- Splitter: a panel that takes the place of the one that it resizes gets its size.
- Tooltip: a `title` that the page takes away while the mouse is on it doesn't come back.
- `toCsv` writes an invalid date as an empty cell, `parseCsv` leaves out a byte order mark.
- List, tree, category list: a `value` whose item comes later is gone to when the item is there, also in a branch that is still loading, unless the user has scrolled, clicked or used the keys meanwhile.
- Tree: `itemOf` and `menu` get the branch for its rows “No items” and “Couldn't be loaded”, as a drop on them does. Before, a menu was that of the empty place below the rows.
- Splitter: a `size` that comes while the user drags doesn't move the panel under the mouse. It is taken at the end, when the user has chosen no other.
- Segmented control: with new `items` the segments that are still there keep their elements, so a click at that moment isn't lost.
- Date fields: a year before 1900 or after 2100 is refused with a reason of its own, `problem` "year" and `dateTexts.yearFarAway`, and no longer as "text". A date far away that the page has given stays.
- Date fields: after March 31, February 28 the arrow key gives March 31 again, also when the date came from the page, the calendar or a paste.
- The filter of a grid for days takes every year, such as 9999-12-31 for "no end".
- Number range, `calculate`: "0,125" is 0.125 and no longer 125. "1,200" is still one thousand two hundred.
- Path input: what is typed stays when the page only gives its old `value` again, and a path that the user has finished can be put back.
- Calendars: `month` and `months` that are the same as those in view no longer end the scrolling.
- Select: `items` as a function is called again only for another function.
- `View`: `isMounted`, `isDisposed` and `isGiven` for classes that extend it. `dispose` runs everything also when a part of it fails. What is disposed can't be opened any more.

- **Breaking**: `core` is divided. Load the stylesheet of a new package after `core.css`, and change the imports:
  - `@persephone-ui/dates`, `dates.css`: `Calendar`, `DualCalendar`, `DateInput`, `DateRangeInput`, `TimeInput`, `dateDefaults` and all functions for dates and times.
  - `@persephone-ui/advanced`, `advanced.css`: `TabList`, `CategoryList`, `isInCategory`, `PathInput`, `TagsInput`, `NumberRange`, `FindBar`, `ImageViewport`, `Minimap`, `calculate`.
  - The grid needs both, with their stylesheets.
  - Their texts moved from `texts` to `dateTexts` and `advancedTexts`. In `texts` stay the words that several use: `close`, `clear`, `more`, `loading`, `nothingFound`, `from`, `to`, `range`.
- `SegmentedControl`: the segmented control for a page that makes it by script.
- `core` exports what a component of your own needs to behave like those of the kit: [`extending.md`](packages/core/docs/extending.md).

- The files for boards, one or two for each package, to copy into a board. How: [`packages/core/docs/board.md`](packages/core/docs/board.md).

- `SegmentedControl`: new `items` no longer move the focus from the chosen segment to the first one.
- Input in a box: a text that is at an end of the box has the same distance from the edge as in an input without a box, and in a row that is as wide as its content the box has the width of an input instead of none.
- Dialog: the main action is the first button and “Cancel” the last one, as in Windows, also in `ask` and `askText`. The buttons of a page's own dialog stay in the order the page gives: change it there.
- Dialog and popover: `onCancel`, which can keep it open when the user wants to close it. `update({ buttons })` keeps the button elements, so a click isn't lost.
- Menu items and the buttons of a dialog have `name`, written as `data-name`.
- Popover, menu and dialog: when a press on a button opened them while the user was writing, the focus goes back to that text, no longer to the button. Enter or Escape, held down, no longer goes on in what has the focus next.
- Tooltip: when the function of `setTooltip` returns nothing, the tooltip of what is around the element comes. It goes away when its place scrolls, and doesn't come while something is dragged.
- `showProgress` waits with its cover while the work itself asks something in a dialog.
- New exports: `addLayer`, `removeLayer`, `isRestoringFocus`, `keepOnTop`.
- Icon button: `data-tone` colours the icon for a state, with the new tone `accent`.

- List: `itemOf(event)` says which item an event in the list is about, for a context menu, a middle click or a drop of the page's own. `tooltip` may be a function that makes it when it is shown.
- **Breaking** for a class that extends a list: `pick(index, event)` gets the event instead of whether Shift was held.
- Breadcrumb: `separator` may be several.

- Splitter: it also works when it, or one of the two panels, is in a wrapper with `display: contents`.
- Tab list: `itemOf(event)`, as in the list.

- `MultiTree` in `advanced`: a tree in which several items are selected with Ctrl and Shift, and dragged together.
- List and tree: `onDrop` and `canDrop` get `items`, all that are dragged together. `moveItem` moves all of them.
- Tree: when the page gives the items of a branch with `update` while `loadItems` runs or after it has failed, they are shown at once.
- For a class that extends a tree: `staysOpen(branch)`, a branch that can't be closed; `draggedWith(item)`; `expandedChanged()`. See `extending.md`.

- Find bar: `find(text)` looks for a text without opening it, and `text`, `count` and `place` say what was found. Its buttons have classes of their own. Ctrl+F also works on a keyboard with other letters, such as a
  Ukrainian one, for which `core` exports `isCtrlKey`.
- Markdown viewer: `knowsLanguage(name)` says whether the kit colours a language itself, for a page that has another highlighter for the rest. A button of `blockButtons` can have a `name`, written as `data-name`.

This is the first version that can be copied. Changes before it aren't listed.

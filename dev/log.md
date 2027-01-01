# Log

What was done and when, newest first. One entry for each step that the user has approved; the details are in the commit
with the same title (`git log --grep "<title>"`).

## 2027-01-02

### The selected tab of a tab list has an edge
- The user couldn't find the active tab of a browser page among six with the same icon. A green dot was the first idea; the user chose a border in the accent.
- It is an overlay, `::after`. A shadow on the tab itself lost its right side in a narrow list, where the tab is as wide as when it has grown and is cut off.
- 2px in a narrow list and 1px in a wide one, where the title helps. With the keyboard it becomes the focus ring, which was cut off there too. The tab bar keeps its line.

## 2027-01-01

### The packages are on npm
- The six packages are in the organization `persephone-ui`, all with the same version. 0.1.0 was published by hand, because npm lets a workflow publish only a package that exists; 0.1.1 came from the workflow.
- `scripts/release` writes a version everywhere and publishes in the order in which the packages need each other. A test compares their versions, dependencies and files.
- The build goes before the tests: some tests read the types that it writes.
- All versions of `av-grid` and `av-render-grid` are deprecated, with a link to the new packages.

### The place for the scrollbar of a list
- The user saw a large padding at the right of the rows in the Explorer. The engine measured a normal scrollbar of the document, 16px, and the list draws a thin one, 10px. It measures its own strip now, when one is displayed.
- The thin bar has an edge of 2px in itself, so the row leaves 2px less beside it, and the gap looks the same on both sides.
- Tried first and dropped: a bar that floats over the rows. The user wants the scrollbar to have its own place.

### The kit for boards in Persephone
- Persephone makes the files for boards and a copy of these pages from its submodule, and has calls that copy them into a board and update them. So that it needs no list of its own, the board build writes
  `packages.json`; the build fails when a package imports another one that the list doesn't name.
- `design.md` is about how a good view looks, and only that: what a board does, for example when it saves, is decided by the agent that builds it (user). The principles came from the user, the words are our own.
- An agent that knew nothing of this built a board from the pages alone. Its list of gaps is worked in. It also found a fault: a grid made with `rows: []`, as in the finished page here, never looked for the key of its
  rows. The first rows that come decide it now.
- Left out: a stepper for numbers, a helper for the date format of the user, a count in a segment. No second board has needed them yet.

### The faults that two boards have found
- The boards of the trial, a chat and a table, were written from the documentation alone, and both kept a list of what was wrong or missing. Five faults of the kit are repaired, and about 20 gaps in the pages are closed.
- Two months are too wide for a board beside other things. Below each other they fit, and the calendar could do that already; `orientation: "auto"` asks the width of the window. Only the fields and the filters set it: a
  calendar of a page stays as the page has it.
- Tried in Persephone, the filter showed a thick scrollbar with four arrows: the new part that scrolls had no `scrollbar-width`, so the style of the page got through. All parts of the kit that scroll have been searched
  for this; only the flyout had no colour either.
- The splitter changes what it watches, which the browser reports as an error. It stops watching after such a change and goes on in the next frame. In Edge 15 situations were compared with the version before: the same sizes, no report.
- The rule with `:has()` that the chat had found slow, 50 ms for each new element, couldn't be made slow again: not in Edge, not in Electron 44, not with its smallest example. It is gone anyway, and the rule that came for it
  costs nothing that one can measure.
- `texts.md` is generated from the scripts, so that it says which component shows a text.
- Not done, because no board has needed it twice: a message inside a view, an inline disclosure, menu items with a second line, an empty panel as a component, `maxLength` of the textarea.

### Tab bar
- The board Excel Viewer had made its own tabs for the sheets, because the kit had only tabs below each other. `TabBar` is a second component and no option of `TabList`: about half of that one is for the narrow list
  with its flyouts. What both do, selecting, closing, moving and the menus, is in `TabsBase`.
- The line of the selected tab is at the side of what it shows, so `edge` says where the bar stands. It has the colour `--pk-accent-edge`, because the accent of Monokai can't be seen on the ground of the tab.
- `RowDrag` knew only rows below each other.
- The rule for the gap around the dot of a tab was slow in large pages, `:has()` with a `:first-child`. The state is an attribute now.

### A page without room around its panels
- A board with panels lay in the frame that Persephone draws around every board: panels in a panel. Persephone leaves the frame out now when the manifest says `ownPanels`, and has the room around the panels itself.
  So the padding of `.pk-page` is a variable that a host can set, and a board needs no rule of its own for it. In VS Code and an older Persephone nothing changes.

### Repairs after a second review, before boards get copies
- A review of all that had changed since the first one, as a library for strangers: 14 findings, and one more from the review of Persephone. Most came from two repairs that met: the keyboard goes on at the next row, but
  the outline that says so was only for the arrow keys.
- What gets the focus back was asked of the press alone: whoever was writing goes on there. But a press into another field says where the user wants to be. In Edge one saw what no unit test did: the right button gives the
  focus to what scrolls in a grid, and not to the grid.
- The docs showed two examples for a server that didn't work together, and a line to import that a page without a build can't load. A test compares all import lines with the real exports now.
- 31 new unit tests: 25 fail without the repairs, the others hold what has to stay. The focus, the progress, the dialog and the lists were tried in Edge with mouse and keyboard.

### The grid's names and exports, before boards get copies
- Left open in the review. The grid came with the names of `av-grid`; a page that knows the other components wrote `dispose()` and got an error. Renamed by the compiler's own search, so nothing with a
  type was missed. The models of the grid and the engine keep `update(what)` for a repaint: they aren't for a page.
- About 70 names were exported that no page needs, and each would have been a promise. A test finds a type that an exported one uses without being exported itself.
- CSV was written in two places. The grid uses `toCsv` and `parseCsv` of the core directly now.

### The focus after a popover or menu that the mouse opened
- Found by the UI tests of Persephone. The kit knew what one writes in by its element or role; Monaco has neither, it types into an `EditContext`. So the caret was gone after every menu.
- A popover gave the focus back only when it had it at the end. A press on its button, or on what prevents that the focus moves, had taken it before. What is pressed still gets the focus: the browser moves it
  after the event.
- A notification with 500 characters stayed for half a minute above the toolbar. 10 seconds at most now.
- 9 new unit tests.

## 2026-12-31

### Names for tests and agents
- The UI tests of Persephone had to go by classes for what the kit draws by itself. It has fixed names now, one rule for all, in `testing.md`; a test finds a name that isn't described there.
- A row was called “Mail 12 Edit Delete”: by role, everything in it is its name. Its label names it now, and a text at its end describes it.
- 7 new unit tests, and one for the page with the names.

### Grid: a column with an empty key
- `[{"": 1}]` ended the page in Persephone: the check of the columns, and also the header, took an empty key for a missing one. Two new unit tests.

### The filter of a grid column without a name
- Left over from the repairs of the grid: the list of columns called such a column by its key in brackets, its filter called it nothing. One function for both now, `shownName`. One new unit test, which fails without it.

### Equal names and conventions, before boards get copies
- Found in the review of Persephone's move to the kit. The variables of the kit have a prefix now, `--pk-` for pages and `--_pk-` for the kit alone, and a test finds any other.
- What has two meanings has two names: `onOpen` of a list was a wish of the user, `onOpen` of a popover something that has happened. All old and new names are in the changelog.
- `name`, `tooltip` as a function, `focus()`, `null` and the item in `onChange` everywhere where one expects them. Persephone went into the elements of the kit for names.
- `Suggestions` is public, with a header and options as all other components have them, and the path and tags input work with it. `ListBase` and `Floating` are exported and described.
- Frames of another site did take over a drag, also with a pointer capture: seen in Chrome with a splitter between two frames, but not with a frame of the same site.
- 19 new unit tests, and the one for the names of variables. 51 pages of the storybook were compared with those before, element by element, and 17 things that open; Suggestions were tried with mouse and keyboard in three themes.

### Trees whose page loads the items, and types for the texts
- Found in the review of Persephone's move to the kit. Its Explorer loads the folders itself, and the tree had a second state for the same, kept in step by a promise that never ended. A folder that was opened in
  a search could show its spinner until the search ended. Now `loading` and `error` stand in the item, and `loadItems` may return nothing.
- The tree asks again for an open branch when the page gives its items and says nothing about it: that is what happens when a page has dropped the loading.
- Old items stay below the error, for both ways to load.
- A type for all texts of each package: three texts of the kit were English in Persephone in every language, and nobody had noticed.
- 25 new unit tests: 11 for the tree, 14 for the texts. Of the tree, 10 are about what didn't work or wasn't there before; those for the texts keep it as it is. Tried with mouse and keyboard in Chrome, in the storybook.

### Markdown viewer, minimap, image viewport: what real documents have
- Found in the review of Persephone's move to the kit. The hyphen of an emoji is taken off on both sides of a link to a heading, also for the second one of the same name. `SANITIZE_DOM` of DOMPurify is
  off: it dropped ids such as "links", and no id gets into the page anyway.
- Another `resolveUrl` no longer draws everything anew: what it returns stands in the cleaned HTML, and `Parts` compares that. Persephone drew each document of a repository twice.
- An error while a text is read is caught where it is read. What draws it isn't in that `try`: an error in `blockButtons` is one of the page.
- The minimap copies ids and `data-name` still, unless the page says no: styles may need them.
- `openDetails` in `core`, for the find bar and the viewer.
- 39 new unit tests, of which 28 fail without the changes; the first ones of the image viewport. Tried with mouse and keyboard in Chrome.

### Grid, filters and dates: what the cell shows, and dates of real data
- Found in the review of Persephone's move to the kit. A filter for days turned a text with a time into a moment, so it found other rows than those that show the day. Now a text that stands in the cell as it
  is counts by its first ten characters.
- The list of columns left out everything without a name, also the first column of a CSV file with an empty header. A column with buttons says `hideable: false`.
- The mask refused 9999-12-31 as "no complete date". The year is a problem of its own now, and the field in the filter has `min` and `max` for all years; the calendar doesn't, or its list of years would get long.
- Thousands don't begin with a zero, and the day before the arrow keys is remembered wherever it came from.
- 20 new unit tests, of which 18 fail without the changes. Tried with mouse and keyboard in Chrome, east of Greenwich.

### Popovers, dialogs, progress: who closed it, and where the focus goes
- Found in the review of Persephone's move to the kit. A popover says why it was closed, and gives the focus back only when it had it: `activeElement` is the body also while the focus moves on from a field,
  so it remembers whether the focus was in it.
- `content` as a function, called when the popover is on the screen and before it gets its place. The suggestions, the fields for dates and times and the months of the calendar use it. A select does it
  by itself still, because it changes its content while it is open.
- `focusBefore` is in `Layer`: when a layer goes, a dialog above it that stays takes over what its focus would have gone back to.
- `within`, because a point or a function as anchor can't tell that its page was hidden. It also says into which dialog the popover goes.
- `showProgress` got `delay`, `beside` and `onFocusLost`; Persephone had its own timer for that.
- 38 new unit tests, of which 32 fail without the changes. The same script with mouse and keyboard in Chrome, on the old and the new kit.

### Lists and trees: the keyboard keeps its place
- Found in the review of Persephone's move to the kit. The place of the keyboard was known only by the value of its item, so after deleting or renaming one it was at the top. Now it goes by the rows that are
  left around it; when none is, the list shows something else, and it begins anew.
- A button in a row that gets the focus gives it to the list, by `focusin` and not by `preventDefault` on the press: a link in a row can still be dragged, and a popover gives the focus back to the list too.
- An empty list has no height instead of `display: none`, which ended its focus. Tab leaves it out, as before.
- One rule for `hidden`, at the end of `core.css`, instead of one in 24 stylesheets; lists, inputs and fields had none.
- `keyItem` and `keyItems`: Persephone deleted the selected file while the outline was on another one, and had to read an attribute to know that.
- 22 new unit tests, of which 20 fail without the changes. Tried with mouse and keyboard in Chrome, in the storybook.

### "Given" is not "changed"
- Found in the review of Persephone's move to the kit: every component took an option that was given again for a new wish, and Persephone, like any page that hands over its whole state, gives all each
  time. Lists jumped back to the selected item, closed branches opened, a splitter moved under the mouse.
- `View.update` leaves out what is `===` the present option. In return every component writes what the user has changed into its options: the open branches, the selection of a `MultiTree`, the size of a
  splitter, the months of the calendars and the path of a path input weren't there yet.
- `refresh()` of lists and menus for what `update` can't notice; `isGiven`, `isMounted` and `isDisposed` in `View`.
- The first unit tests of lists, trees, selects, splitter, calendars, tab list and path input: 45 new ones, of which 30 fail without the change; the others hold what had to stay, such as a refused choice.
  Tried with mouse and keyboard in the storybook.

### Find bar and markdown viewer: hooks for Persephone
- Found while Persephone's Markdown, search, minimap and pictures moved over. A page can look for a text and ask what was found (`find`, `text`, `count`, `place`); the buttons of the find bar have classes.
- Ctrl+F and Ctrl+A work on a keyboard with other letters, such as a Ukrainian one: `isCtrlKey` in `core`.
- The viewer says which languages it colours itself (`knowsLanguage`); a button of a block can have a `name`.
- 2,617 unit tests; viewer, find bar, minimap and image viewport were tried in Persephone, in two themes.

### MultiTree, and the tree: hooks for Persephone
- Found while Persephone's Explorer and its other trees moved over. `MultiTree` in `advanced`, made from the tree: several items selected with Ctrl and Shift, and dragged together.
- The tree got methods to override (`staysOpen`, `draggedWith`, `expandedChanged`), and `onDrop` gets all dragged items. No new options.
- 2,606 unit tests; the trees were tried by mouse and keyboard in Persephone, dragging several items in the storybook.

### The frame: hooks for Persephone
- Found while Persephone's side panels, splitters, toolbars and browser tabs moved over. The splitter finds its container and the panels beside it through wrappers without a box;
  the tab list says which tab an event is about.
- The page about building a page had the splitter in a container without a gap.
- 2,596 unit tests; splitters, side panels and tabs were tried by mouse and keyboard in Persephone.

### Lists: hooks for Persephone
- Found while Persephone's lists, selects, breadcrumbs, path, tags and date fields moved over. A list says which item an event is about (`itemOf`), an item's
  tooltip may be made when it is shown, `pick` of a class that extends a list gets the event, a breadcrumb takes several separators.
- `extending.md` names the methods of a list that a class may override.
- 2,596 unit tests; the lists were tried by mouse and keyboard in Persephone.

### What lies above the page: hooks for Persephone, order of dialog buttons
- Found while Persephone's popovers, menus, tooltips, dialogs, notifications and progress moved over. `onCancel` keeps a dialog or popover open,
  the focus goes back to the text the user was writing in, buttons and menu items have a `name`; `addLayer` and others are exported.
- In a dialog the main action is the first button and "Cancel" the last one, as in Windows.
- 2,596 unit tests; the parts were tried by mouse and keyboard in Persephone, in two themes.

### Input in a box, focus of the segmented control
- Found while Persephone's small controls moved over. A text in a box has the distance that it has without one, and the box has a natural width.
- New items of a `SegmentedControl` leave the focus on the chosen segment.
- 2,596 unit tests; pictures of all pages compared in two themes: only the date and time inputs moved, by 2 px.

### core is divided into core, dates and advanced
- `dates` and `advanced` use only what `core` exports; `extending.md` tells agents how to make components of their own.
- `SegmentedControl` is new in `core`. The files for boards: `core.js` has 139 KB instead of 256.
- 2,594 unit tests; pictures of all 52 pages of the storybook compared, before and after, in two themes. Not tested: a real board.

### The files for boards
- `npm run build:board` writes minified files that a board copies into its folder. They import each other by path, so no import map is needed.
- `VERSION.txt` with the commit, licenses, and `CHANGELOG.md` for who updates a copy. `packages/core/docs/board.md` for agents, with a small board.
- It replaces the browser build of the Markdown viewer.
- 2,580 unit tests; run in Edge with the security rules of Persephone, Agent Chat and VS Code. Not tested: a real board in either.

### The markdown viewer, step 4: pages for agents
- `packages/markdown-viewer/docs`: an index, a page each for a chat, a long document, links and images, and blocks, and the generated `api.md`.
- An example with contents, search and minimap. A link to a heading scrolls only what is around the text.
- `dist/markdown-viewer.js`: the viewer with its libraries in one file, for a page without a build.
- 2,571 unit tests; the examples and the one file were run in Edge. Not tested: a board, Persephone's own browser, an agent that builds from the pages.

### The markdown viewer, step 3: changing text and search
- A new text changes the old one: only what is different is drawn, so finished code, diagrams, a selection and opened details stay.
  Code and tables that grow keep their buttons and their scroll.
- A block that the page draws itself stays code until its last fence has arrived.
- `FindBar` in `core`: searches any element, with a count, next / previous and Ctrl+F, and follows the content while it changes.
- 2,555 unit tests; tested in Edge in three themes. Not tested: a board, Persephone's own browser, touch, a screen reader.

### The markdown viewer, step 2: blocks
- Buttons on code, tables and images: "Copy" by itself, others from the page (`blockButtons`); `onCopy` for another clipboard.
- A table is copied as text with tabs and as HTML, an image as a PNG. A block also gives a table as CSV and Markdown.
- `toCsv` and `parseCsv` in `core`, taken out of the grid, which uses them now, as the viewer does.
- `blocks`: the page draws a block of code by its language, for example Mermaid in Persephone.
- 2,499 unit tests; tested in Edge in three themes. Not tested: pasting into Excel or Word, a board, touch, an image of another server.

### The markdown viewer, step 1: text
- New package `@persephone-ui/markdown-viewer` with `MarkdownViewer`: normal and compact, footnotes, highlighted code, links, cleaning.
- `marked` makes the HTML, `DOMPurify` cleans it in a document of its own where nothing loads, `highlight.js` colours the code.
- Its tests run in `jsdom`, because `DOMPurify` isn't reliable in `happy-dom`.
- Not tested yet: in a board, and in Persephone's own browser.

### Minimap
- `Minimap` in `core`: a small copy of a scrolled element, or of the whole page, with a mark on what is in view. It follows
  changes, also canvases and what is typed.
- The plan of the markdown viewer: `dev/tasks/markdown-viewer.md`.
- 2,332 unit tests; tested in Edge in three themes, not in Persephone's own browser or with touch.

### The data grid, step 5: the reference for agents
- For the whole kit: `packages/core/docs` and `packages/av-grid/docs`, each with an `index.md` that leads to small pages, one
  for each component or task. They are published with the packages. The one long page of the grid is gone.
- `npm run docs` generates the pages of the components, the theme, the icons and all options of the grid. Tests check that
  they are current, the links, the examples, and that nothing is left out.
- `docs/grid.md` for who changes the grid; a guide for moving over from `av-grid`, not yet tried on a real page.
- Repaired: a button with a `title` in a cell lost its click while the tooltips were on.
- The page "Own cells, editors and filters" in the storybook.
- 2,315 unit tests; the examples and a page that an agent built from the docs alone were run in Edge, not in Persephone's own
  browser, with touch or a screen reader.

### The data grid, step 6: a button for the columns
- `AVGrid.createColumnsButton()`, or `columnsButton` of the filter bar: a list in which the user shows, hides and orders the
  columns, with "Reset". `hideable: false` for a column that has to stay.
- `persistColumns` remembers what the user has changed; `resetColumns()` undoes it.
- In `core`: Alt with an arrow moves an item of a list that can be dragged; an item with a checkbox can be `locked`.
- 2,114 unit tests; tested in Edge in three themes, not in Persephone's own browser. Rows can't be dragged by touch.

## 2026-12-30

### The data grid, step 4: the engine
- After the rows or columns get fewer, the view no longer jumps to the end, a scroll to a row arrives, and no frame is
  painted without rows.
- What grows with its rows (`growToHeight`) gets lower and scrolls in a lower flex container. The workarounds in `ListBase`
  and `list.css` are gone.
- As fast as the old grid with 100,000 rows; the numbers are in `dev/tasks/av-grid.md`.
- 2,096 unit tests; tested in Edge, not in Persephone's own browser or with touch.

### The data grid, step 3, part 2: ranges, periods and ready values
- Conditions "is in the range" and "is outside the range", for numbers and for dates. Columns with dates open with it.
- `NumberRange` in `core`: two fields and a calculator, also for boards; `calculate()` is its arithmetic.
- `filterPresets` of a column: rows above the list, or periods in place of "Last month" and the others. `onGetOptions` may say
  that there are more values. A new example in which a server filters.
- The presets of all calendars stand in one line, the rest in the menu of "…". In a date range input they no longer close it.
- A date field works without its dropdown (`dropdown: false`, `onInput`).
- 2,092 unit tests; tested in Edge in the three themes, not in Persephone's own browser, with touch or a screen reader.

### The data grid, step 3, part 1: conditions in the filters
- The filter of a column is a condition that the user chooses, "State is any of": lists, texts, empty or not. The popover and
  the filter bar are made of the parts of `core`; those of the old grid are deleted.
- `filterOps` of a column replaces `textFilterOps`. Old forms of a filter, also stored ones, are still read.
- The anchor of a popover or menu may be a function, for an element that changes.
- 1,971 unit tests; tested in Edge, not in Persephone's own browser, with touch or a screen reader.
- Part 2 is missing: ranges of numbers and dates, periods, ready values.

### The data grid, step 2: look and parts of the kit
- The menu, the options editor, icons, checkboxes, tooltips and all colours and sizes come from `core`. Its texts are in
  `gridTexts`.
- A footer row has no checkbox any more; it did nothing.
- `widestRow` is exported by `core`, and `ListBase.handleKey` is there for subclasses.
- 2,046 unit tests; tested in Edge in the three themes, not in Persephone's own browser, with touch or a screen reader.

### The data grid, step 1: the copy
- `@persephone-ui/av-grid` and `@persephone-ui/render-grid`, from `av-grid` 2.16.1, with their tests (`npm test`).
- `npm run typecheck` is a script now, `scripts/typecheck.mjs`.
- `Tree` throws when two items have the same value. Below itself, it froze the page.

### Image viewport
- `ImageViewport`: a picture that is zoomed and moved, with an overlay for what belongs to places in it. A new group
  "Media" in the storybook, and the icon `minus`.
- The minimap comes with the markdown viewer.
- Tested in Edge in the three themes. Not tested: the copy button of its third example, a touchpad, touch, a screen reader.
- Not there: zooming with two fingers on a touch screen.

### Path input
- `PathInput`: a field for a path, with what is in the typed folder below it, level by level.
- `Suggestions`: the list below a field, taken out of `TagsInput`, which uses it now. `ListBase.wordsOf` says what to look
  for, when it isn't the whole text of the search.
- Not tested: a screen reader, and Persephone's own browser.

### Time input
- `TimeInput`: hour and minute, typed part by part, with a block of each below the field; AM and PM as an option.
  `dateDefaults.hours24`, `formatTime`, `parseTime`, `toTimeString`, `isTime`; icon `clock`.
- `MaskedField` is the general part of the date field; date, date range and time input extend it.
- Repaired in the date inputs: a typed 31 came back after another day had been chosen, when the month was changed; Enter
  keeps the selected part.
- Tested in Edge in the three themes, not in Persephone's own browser.

### Calendars and date inputs
- `Calendar` for a day or a range, also with weeks that scroll without an end; `DualCalendar` with two months for one range;
  `DateInput` and `DateRangeInput`, which are typed part by part and open them. With `openEnded` a range may have one end.
- Dates are texts, "2026-03-11". `dateDefaults` has format, first day of the week and language for the whole page.
- Written from a description of what such a kit does, not from its code.
- `MaskedInput` and `DateFieldBase` are made for other fields with a fixed form too, such as a time.
- At an emulated scale of 150% fine lines appear between the days of a range. At a real one they aren't there.
- Not there: whole months to choose from.

### Tree in the storybook
- The left panel is a `Tree`: Overview, then a root for every package. `core` is divided into groups, `storyGroups` in
  `packages/core/src/stories.ts`; a new component goes into one of them.
- Every branch has a page that lists what is in it. `render-grid` has its first page.

### Slider, colour dots and tags input
- Slider and colour dots are styles on native inputs. The track of the slider is filled by a scroll timeline that follows
  the thumb, so no script is needed; checked in Persephone's browser (Chromium 152).
- `TagsInput`: tags in the field, suggestions below it in a `List` in a `Popover`, as in a select.
- A dot alone in an icon button stands in its middle, for a button that changes a colour.
- An element that a `click` takes out of the page sends no `change` any more: a radio button in a popover that closes on a
  click tells its value with the click.

### Tab list
- `TabList`: tabs below each other, for browser pages and terminals. Below 70px only the icons are seen, and each tab is a
  flyout. x, middle button, Delete, moving, buttons such as the sound, dot, spinner, groups, "New tab" with a menu.
- A flyout doesn't expand while one of its neighbours is moved. `rowDrag.ts` knows the rows of the tabs.
- Not tested: a narrow tab above a `<webview>`, only possible in Persephone.

### Flyout
- `Flyout` shows a small part of its content on the page, and lifts all of it above the page under the mouse, in one of four
  directions. A toolbar shows its first line and how many controls are out of sight.
- It stays open for a menu or select in it (`hasLayerAbove` in `floating/layers.ts`), and expands for keyboard, touch and
  dragging too.
- Not tested above a `<webview>`, which exists only in Persephone.

### Splitter and collapsible panels
- `Splitter` lies in the gap between two panels, resizes one of them, and leaves room for the other.
- `<details class="pk-panel">` is a collapsible panel; `PanelStack` has several, of which one is always open.
- The storybook uses the splitter beside its page list and on the sample page.

### Breadcrumb, category list, and the scrollbar of a panel
- `Breadcrumb`: a path as text; the first parts go into a menu when there is too little room.
- `CategoryList` extends `List`: names in categories, one level at a time, with numbers. `isInCategory()` is the filter.
- `pk-panel-body` shows its scrollbar only under the mouse; `data-scrollbar="always"` shows it always.
- `ListBase` can keep rows at the top (`fixedRows`); the arrow of a row is shared by tree and category list (`arrow.ts`).

### Scrollbars of lists only under the mouse
- List, list with checkboxes and tree: `scrollbar: "always"` shows it always, as select and multi-select do.

### Tree, dragging rows, and compact lists
- `Tree` extends `List`: branches that open and close, `loadItems` for those that are loaded when opened, search in all
  levels.
- `draggable`, `canDrop` and `onDrop` for all lists (`rowDrag.ts`), also from one list to another and for files from
  outside; `moveItem()` gives the items after a drop.
- `compact`: rows of 22 px with the normal text.
- Small text in a row has a whole line height, 18 px. With 17.4 px it stood 1 px too high.
- The icon `folder-plus` is called `folder`.

### Select, multi-select and list with checkboxes
- `Select`: typing in the field searches; items may be loaded by a function; `clearable`.
- `MultiList`: search and "Select all" above the rows, Shift+click for a range. `MultiSelect` opens one in a popover.
- `List` and `MultiList` extend `ListBase`, `Select` and `MultiSelect` extend `SelectBase`.
- A list that scrolls can be made larger with a handle: `resizable: "limit"` of `Popover`.
- `startClearButtons()` gives every input an x while the mouse is on it.
- The scrolling box of the engine shrinks with a list that has too little room (`list.css`); before, it was cut off and
  couldn't be scrolled.

### The storybook uses the kit's list and toolbar
- The left panel is a `List`, the top panel a `pk-toolbar`.
- `List`: when it gets lower, the item where the keyboard is stays in view.

### List, and render-grid as a copy
- `packages/render-grid` is an unchanged copy of `av-render-grid` 2.16.1 without its tests; `core` depends on it.
- `List`: one selected item, search in an input of the page, headings, buttons in the rows, context menu, 100,000 rows.
- Shared with other components: `typeAhead.ts` (menu), `label.ts` (textarea), `search.ts`.
- The listbox is the box of the engine that scrolls, because a click on a row focuses that one.
- Known: rows can't be dragged yet; that comes with the tree.

### Dialog, notification and progress overlay
- `Dialog`, and for simple cases `ask()` and `askText()`; `notify()`; `showProgress()` over a panel or the page.
- Dialog and page overlay are layers with `isModal` in `floating/layers.ts`; notifications move into the dialog in front,
  because outside of it nothing can be clicked.
- The edge of the dialog has the focus colour: the accent of Monokai is hardly seen.
- `texts.ts` has the few texts that components bring themselves.

### Popover, tooltip and menu
- `Popover` and `Menu` extend `Floating` (`packages/core/src/floating`): place, stack of what is open, closing, focus.
  The arrow of the split button has its menu now.
- `startTooltips()` shows every `title` as a tooltip; `setTooltip()` is for more than a text.
- The hotkey in a menu stands on the baseline of the label. Centred, its smaller letters were a pixel too high.
- Known: when the items of an open menu change, its open submenu closes.
- `pk-panel-body` counts its padding into its width, with and without `board-base.css`.

### Tag, dot, spinner and progress bar
- Styles only, no script. The progress bar is the native `<progress>`; in a panel it is a thin line below the header.
- The attribute `data-tone` (success, warning, danger, info) is shared by tag, dot and progress bar: `theme/tone.css`.
- A tag with a tone has a solid ground, because red text on a green selected row can't be read.

### Segmented control, split button and toolbar
- Styles only, no script. The segmented control is made of native radio inputs, so the browser does the keyboard.
- The arrow of the split button has no menu yet.
- `aria-expanded="true"` keeps any button pressed while its menu is open.

### Textarea that grows with its text or fills its container, and the View base class
- `Textarea`, the first component with a script, and `View`, the base class for the ones to come.
- The native `<textarea>` is no longer supported by `pk-input`.
- Examples in a story can have a `script`; the storybook runs the text that it shows.
- Compared with a native `<textarea>` over about 3,800 random edits. The value differs in one harmless case: a single
  empty line pasted into an empty field.

### Checkbox, radio button and switch
- Classes on native inputs, no script.
- They look the same with Persephone's `board-base.css` on the page, as long as the kit's stylesheet comes after it.

### Workspace with core package, storybook and the first components
- npm workspace, `core` package, storybook with Persephone's 8 themes, private GitHub repository.
- Theme variables, 111 icons, panel, button, icon button, input, field.

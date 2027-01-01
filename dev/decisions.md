# Decisions

What was decided and why, so that it isn't discussed or undone again. How things are built is in
[`docs/architecture.md`](../docs/architecture.md); here is only what one can't see there. New ones go to the end.

| Date | Decision | By |
|---|---|---|
| 2026-12-30 | The whole library is designed first, then boards use it, then Persephone moves over. | user |
| 2026-12-30 | Components are built one by one, and the user reviews each, so that look and behaviour can still change. | user |
| 2026-12-30 | The repository is private until the user makes it public. | user |
| 2026-12-30 | No icons `expand-all` and `collapse-all`: the user doesn't like them. `tree-expanded` and `tree-collapsed` take their place. Persephone still has the old ones. | user |
| 2026-12-30 | Never a native `<textarea>`: its resize handle looks bad. Always `Textarea`, which grows or fills its container. | user |
| 2026-12-30 | A checked mark is filled with the accent; Persephone draws only an outline. The switch has one size, between Persephone's two, that fits a row of 26 px. | agent, approved |
| 2026-12-30 | Checkbox for what is saved later, switch for what works at once. | agent, approved |
| 2026-12-30 | `Textarea` has no "ghost" variant: nothing in Persephone uses it any more. | agent, approved |
| 2026-12-30 | The toolbar has no arrow keys, only Tab: the toolbars of Persephone have none either, only the one in its storybook. So it needs no script. | agent, approved |
| 2026-12-30 | A toolbar that is too narrow takes a second row, so that nothing gets out of reach. Persephone cuts it off. | agent, approved |
| 2026-12-30 | `data-size="small"` on a toolbar makes everything in it small. It changes the variables `--pk-height` and others, so every new control has to be made from them. | agent, approved |
| 2026-12-30 | The spinner is the turning icon of Persephone, not a ring. | user |
| 2026-12-30 | A tag has one look and one size; Persephone has "filled" and "outlined" in two sizes. | agent, approved |
| 2026-12-30 | The progress bar has the accent; Persephone's is blue. | agent, approved |
| 2026-12-30 | A tooltip is written as a normal `title`; one call, `startTooltips()`, shows all of them in the kit's look. Persephone attaches a tooltip to each element. | agent, approved |
| 2026-12-30 | No positioning library; Persephone has `@floating-ui/dom`. What we need of it is about 100 lines. | agent, approved |
| 2026-12-30 | An item of a menu has the same fields as `MenuItem` in Persephone, so that its menus can be passed on as they are. New is `danger`; `minor` is left out, because only a story used it. | agent, approved |
| 2026-12-30 | The highlighted item of a menu has the tint of a button under the mouse. Persephone fills it with the accent; then a red "Delete" can't be read. | agent, approved |
| 2026-12-30 | A menu closes before its action runs, so that a dialog opened by the action keeps the focus. In Persephone it is the other way round. | agent, approved |
| 2026-12-30 | The mouse may cross other items on its way into a submenu; Persephone closes the submenu at once. | agent, approved |
| 2026-12-30 | Menus and popovers have the colour of a panel in a light theme and are a little lighter in a dark one. In Persephone they always have the colour of a panel. | agent, approved |
| 2026-12-30 | The dialog is the native modal `<dialog>`; the browser makes the page behind it unusable. As in Persephone the page isn't darkened, and a click beside the dialog doesn't close it. | agent, approved |
| 2026-12-30 | A button of a dialog closes it, unless its `onClick` returns `false`; for a promise it waits and shows a spinner. In Persephone every dialog does this itself. | agent, approved |
| 2026-12-31 | In a dialog the main action is the first button and “Cancel” the last one, all at the right, as in Windows. It replaces the order of 2026-12-30, main action last. | user |
| 2026-12-30 | A notification keeps the normal text colour, with the tone in ground, edge and icon. It has a button for an action, where in Persephone one clicks on the whole notification. Its time stops while the mouse is on it. | agent, approved |
| 2026-12-30 | `showProgress` can cover one panel; Persephone's always covers the window. The box is in the middle, in Persephone at the top. | agent, approved |
| 2026-12-30 | No `notifyProgress` and `addScreenLock`: a notification and `showProgress` do the same. | agent, approved |
| 2026-12-30 | `render-grid` is a copy that isn't changed here until `av-grid` moves in; what it gets wrong, a component avoids. | agent, approved |
| 2026-12-30 | A list has one look for the selected item: green while the list has the keyboard, grey otherwise, as in the Explorer. Persephone has three looks and two kinds of hover to choose from. | agent, approved |
| 2026-12-30 | A list searches by itself in an input of the page. In Persephone the page filters, and the list only marks what was found. | agent, approved |
| 2026-12-30 | In a list a click or Space selects, a double click or Enter opens. In Persephone Enter does the same as a click. | agent, approved |
| 2026-12-30 | A list keeps its selected value itself, as every component of the kit; in Persephone the page does. | agent, approved |
| 2026-12-30 | The selected item of a list that has the keyboard has a lighter edge, as in Persephone's file tree: it looks better. | user |
| 2026-12-30 | One types into the field of a select to search, as in Persephone. New: while it is open, the old value stays as the placeholder. | agent, approved |
| 2026-12-30 | The list of a select gets wider than the field when its labels need it, up to 480px. In Persephone it is as wide as the field. | agent, approved |
| 2026-12-30 | The value of a select is the `value` of an item; in Persephone it is the item. When items are loaded by a function and there is a value, they load at once, because the label is needed. | agent, approved |
| 2026-12-30 | Enter on a closed select does nothing, so that it can confirm a dialog, as with a native select. In Persephone it opens the list. | agent, approved |
| 2026-12-30 | A multi-select shows the labels and their number; Persephone shows "(3) selected". `format` changes it. | agent, approved |
| 2026-12-30 | A multi-select has a search only when its list scrolls; Persephone always has one. | agent, approved |
| 2026-12-30 | In a list with checkboxes a click with Shift selects up to there, and "Select all" leaves out disabled items. Persephone has no Shift and selects them too. | agent, approved |
| 2026-12-30 | The list of a select or multi-select that scrolls can be made larger with a handle. | user |
| 2026-12-30 | The height that the user drags is the most the list gets, so a search still makes it lower; it keeps the size until the page is closed. | agent, approved |
| 2026-12-30 | Inputs, selects and multi-selects that aren't empty have an x to clear them, only while the mouse is on them. | user |
| 2026-12-30 | An input and a multi-select have the x by themselves, a select only with `clearable`, because most have to have a value. The Delete key does the same in both selects. | agent, approved |
| 2026-12-30 | One button for the whole page lies above the input that the mouse is on (`startClearButtons()`, CSS anchor positioning), so an input stays a plain `<input class="pk-input">`. Textarea has no x. | agent, approved |
| 2026-12-30 | `av-grid` is copied into this repository as `@persephone-ui/av-grid`, and the old package is deprecated. Its two scrolling bugs are repaired in the copy, not in the old repository. | user |
| 2026-12-30 | The name `@persephone-ui/core`. | user |
| 2026-12-30 | A tree is a list whose rows open and close, so search, menu and keyboard are the same. A click selects a branch, the arrow opens it, as in Persephone. New: a double click or Enter opens it too; `openBranches` gives them to `onOpen` instead. | agent, approved |
| 2026-12-30 | The tree loads the items of a branch itself with `loadItems`, and shows that it is loading, is empty, or has failed, with "Try again". In Persephone every page does this. | agent, approved |
| 2026-12-30 | A search in a tree opens the branches with what was found, and afterwards they are as before. Branches are found by their name too; in Persephone only files are. | agent, approved |
| 2026-12-30 | A row can be dropped between two others, into a branch, or below all; `canDrop` limits it. Persephone's tree knows only dropping onto a row. One option, `draggable`, and `onDrop` take the place of its trait types. | agent, approved |
| 2026-12-30 | The icon `folder-plus` of Persephone has no plus: here it is called `folder`. | agent, approved |
| 2026-12-30 | A tree has a compact mode with the row height of Persephone's Explorer (22px, the text stays as it is). | user |
| 2026-12-30 | It is an option of its own, `compact`, for lists too; `size: "small"` is for smaller text. The normal height stays 26px. | agent, approved |
| 2026-12-30 | The scrollbar of a list, a list with checkboxes and a tree is seen only while the mouse is on it, because a page with several scrollbars looks restless; `scrollbar: "always"` shows it always. In a select and multi-select it is always seen, so that one knows there is more. | user |
| 2026-12-30 | The body of a panel hides its scrollbar too while the mouse isn't on it, as in Persephone; `data-scrollbar="always"` shows it. | agent, approved |
| 2026-12-30 | A breadcrumb that is too narrow puts its first parts into a menu; Persephone cuts them off. The last part is white, in Persephone blue. | agent, approved |
| 2026-12-30 | A category list shows one level at a time, as in Persephone, and isn't a tree: it is for a narrow panel. New: categories in categories, search in all levels, keyboard, no arrows and no empty place when there are no categories. | agent, approved |
| 2026-12-30 | In a category list a click on the open category selects all of it, as in Persephone; when it is selected already, the click goes back. | agent, approved |
| 2026-12-30 | Breadcrumb and category list both divide at `/` by themselves. In Persephone the category list divides at `:`. | agent, approved |
| 2026-12-30 | The splitter is the gap between two panels, and is seen only under the mouse; in Persephone it is a bar of its own. It sets the size of the panel itself, and tells the page only at the end of dragging. | agent, approved |
| 2026-12-30 | A splitter always leaves room for the panel on the other side, also when the window gets smaller. In Persephone every page calculates that. New: double click for the first size, keyboard, percent. | agent, approved |
| 2026-12-30 | In a stack one panel is always open, and a click on its header opens the one before it, as in Persephone. The content of a closed panel stays. | agent, approved |
| 2026-12-30 | A collapsible panel is the native `<details>`, so a single one needs no script. | agent, approved |
| 2026-12-30 | A component that is compact on the page and expands above it under the mouse, in any of four directions, without moving the page. | user |
| 2026-12-30 | Of narrow tabs, each one expands by itself, not the whole column. | user |
| 2026-12-30 | A pin isn't part of the flyout: the page has the button, and shows the content in full while it is pinned. The flyout only has `disabled` for that. | user |
| 2026-12-30 | A flyout lifts its content above the page as it is, not a copy, so what is typed or scrolled in it stays. In Persephone a second part is drawn beside the tab. | agent, approved |
| 2026-12-30 | It waits 200 ms, but the next tab in a row expands at once. A click before that only does its job. | agent, approved |
| 2026-12-30 | The tab list is for tabs such as those of the browser page. Persephone's page tabs are special and stay a component of Persephone. | user |
| 2026-12-30 | The tab list becomes narrow by itself below 70px, as in Persephone, so a splitter or a pin of the page only changes the width. | agent, approved |
| 2026-12-30 | The list keeps the selected tab and the order, the page the items. When the selected tab is taken out, the list selects the next one and tells it with `onChange`: the only case without the user. | agent, approved |
| 2026-12-30 | The arrow keys select at once, as in the Terminal board. The browser page has no keys for its tabs. | agent, approved |
| 2026-12-30 | The state of a tab is a dot at its icon, narrow or wide, so nothing moves when it expands. The Terminal board has it at the right end in a wide list. | agent, approved |
| 2026-12-30 | A group has one line that joins its tabs, and a single tab has none; in Persephone every tab has its own. | agent, approved |
| 2026-12-30 | The slider is a native range input; CSS alone fills its track, with a scroll timeline that follows the thumb. It is always filled; in Persephone that is an option. | agent, approved |
| 2026-12-30 | Values beside a slider (`pk-slider-marks`) stand where the thumb would be, as in the zoom popover of the browser page, which calculates that itself. | agent, approved |
| 2026-12-30 | Colour dots are native radio buttons, so the arrow keys work. A page gives the colours; the kit has no palette. | agent, approved |
| 2026-12-30 | The tags stand in the field, before the cursor; in Persephone the field stands behind them. | agent, approved |
| 2026-12-30 | Suggestions of a tags input are searched as a whole ("tides" finds "work:tides"), and the list stays open after a choice. Persephone goes level by level, and closes it. | agent, approved |
| 2026-12-30 | Enter takes what is typed, as in Persephone, not the first suggestion. With `allowNew: false`, new, it takes the first one. | agent, approved |
| 2026-12-30 | A tag that differs only in upper and lower case is the same tag. A comma ends a tag, and a pasted list becomes several. | agent, approved |
| 2026-12-30 | The storybook has a tree at the left: Overview, then a root for every package, with its components in groups. | user |
| 2026-12-30 | The groups of core are Layout, Navigation, Buttons, Inputs, Lists, Overlays and Status. | agent, approved |
| 2026-12-30 | Calendar, date range and time input are part of the kit, although Persephone doesn't need them: boards do. | user |
| 2026-12-30 | A date is a text such as "2026-03-11", never a `Date`, so no time zone can move it. The value of Persephone's date input is the same, but empty it is `null` here, as in a select. | agent, approved |
| 2026-12-30 | `dateDefaults` has format, first day of the week and language for the whole page. Without it: year first, Monday, English. | agent, approved |
| 2026-12-30 | A date is typed part by part, in a form that is always there. Persephone has the native date field, whose calendar can't have the look of the kit. | agent, approved |
| 2026-12-30 | A date that can't be taken stays in the field, marked, and the tooltip says why. April 31 is refused and not changed to another day. | agent, approved |
| 2026-12-30 | `Calendar` has options for a range and for weeks that scroll. Two months are a component of their own, `DualCalendar`, and `DateRangeInput` opens it. | user |
| 2026-12-30 | The value of a calendar is a date, and only with `selection: "range"` { from, to }; never a range of one day for a day. | agent, approved |
| 2026-12-30 | A range is dragged, or clicked with Shift, as in a list. A second click without Shift begins anew. | agent, approved |
| 2026-12-30 | One notch of the mouse wheel is one week, and after a touchpad the strip goes to a whole week, so no week stays cut off. | agent, approved |
| 2026-12-30 | A date range input takes each range at once and stays open, so that the user can correct it. A double click and Enter close it. | agent, approved |
| 2026-12-30 | A preset in a date input closes the calendar, as a click on a day does. | agent, approved |
| 2026-12-30 | With `openEnded` a range may have only one end, in the dual calendar and in the date range input. A switch From, To, Range says what a click chooses. | user |
| 2026-12-30 | The days on the open side are shaded, and without the focus the field says "From 2026-03-05". | agent, approved |
| 2026-12-30 | The time input has two blocks below it, hours and minutes, and is typed in the way the date input is. | user |
| 2026-12-30 | A time is a text with 24 hours, "14:30". The field shows it so too, as the date looks like its value; AM and PM are an option, for one field or the whole page. | user |
| 2026-12-30 | What is chosen below a time input is taken when it closes, with one `onChange`, and not with Escape: an hour alone is only half of a choice. A date is taken at once. | agent, approved |
| 2026-12-30 | Hours and minutes stand one below the other, six in a row, so that every step from 1 to 60 minutes fits. | agent, approved |
| 2026-12-30 | Suggestions of a path go level by level, as in Persephone, and find a part of a name too, not only its beginning. Names that begin with the text come first. | agent, approved |
| 2026-12-30 | A click into a path shows the whole level with the current name marked. In Persephone it shows only what is like that name, often just the name itself. | agent, approved |
| 2026-12-30 | A folder is a path too: Enter on "work/" takes "work". The value never ends with a separator, except a root such as "C:\". In Persephone Enter does nothing there. | agent, approved |
| 2026-12-30 | `onChange` comes when the path is finished, `onInput` with every letter. Any path can be typed; the field doesn't check whether it exists. | agent, approved |
| 2026-12-30 | With `maxDepth` a folder on the last level is a whole path. In Persephone the suggestions only end below it. | agent, approved |
| 2026-12-30 | The kit gets an image viewport. The minimap is built together with the markdown viewer, the only one that uses it. | user |
| 2026-12-30 | In the image viewport every mouse button drags the picture, not an option as in Persephone. The right one opens the menu only when it hasn't moved. | agent, approved |
| 2026-12-30 | A double click changes between all of the picture and its own size. In Persephone it only shows all of it. | agent, approved |
| 2026-12-30 | A strip of the picture always stays in view, and a picture that fits has 8 px around it, for the round corners of a panel. | agent, approved |
| 2026-12-30 | With `keepView` a new version of a drawing keeps zoom and place. In Persephone a diagram jumps back with every letter that is typed. | agent, approved |
| 2026-12-30 | Ctrl+C calls `onCopy`, and `toPng()` makes the picture; the page writes the clipboard, because a board and Persephone do that differently. | agent, approved |
| 2026-12-30 | The grid in six steps, each shown to the user: copy, look and parts, filters, engine, reference. See `dev/tasks/av-grid.md`. | agent, approved |
| 2026-12-30 | The class stays `AVGrid` with its options and methods. Classes are `pk-grid-…`, those of the engine `pk-render-…`; the engine is `@persephone-ui/render-grid`. | agent, approved |
| 2026-12-30 | The grid no longer puts its stylesheet into the page; `injectStyles` is gone. | agent, approved |
| 2026-12-30 | The engine and the grid keep their tests, run by `vitest` with `happy-dom`. | agent, approved |
| 2026-12-30 | A tree with the same value twice throws an error. Below itself, it froze the page. | agent, approved |
| 2026-12-30 | The grid gets no React wrapper. | user |
| 2026-12-30 | The filters of the grid are extended: several conditions for each kind of column. A button to choose and order the columns is a step of its own. | user |
| 2026-12-30 | A yes / no column shows a tick for yes and nothing for no or empty. Where it can be changed there is a box around it, only while the mouse is on the cell, and without the accent as its ground. | user |
| 2026-12-30 | Cells have 8 px left and right, headers and footers a slightly lighter ground. The arrow of a sorted column points down for ascending, as in Persephone. | agent, approved |
| 2026-12-30 | The grid collects its texts in `gridTexts`, for Persephone's translations. Where a number is in a text it is a function. | agent, approved |
| 2026-12-30 | Rows of the grid stay 24 px high; those of a list have 26. | user |
| 2026-12-30 | A filter of the grid is a condition, and the user chooses it in the first line of the popover: "State is any of". Every text column has the list and the conditions for texts. | user |
| 2026-12-30 | "Contains" finds all words in any order, as the search does. | user |
| 2026-12-30 | A column with numbers opens with the list. A range is entered with two fields, a switch From, To, Range, and a small calculator, or typed; not chosen from a grid of round numbers. | user |
| 2026-12-30 | Filters written or stored in the old forms are still read. What a page reads is always the full condition. | agent, approved |
| 2026-12-30 | The list of a filter keeps `null`, `undefined` and an empty text apart, "is empty" finds them all. | agent, approved |
| 2026-12-30 | The number range with its calculator is a component of `core`. After a result, or a click into a field, a digit begins a new number and a sign goes on with the old one. | agent, approved |
| 2026-12-30 | "1,200" is one thousand two hundred, "0,5" is a half. The field shows at once how it was read. | agent, approved |
| 2026-12-30 | A preset below two months, such as "Last month", selects its days, and the filter or the dropdown of the date range input stays open, so that the user can look at the range and change it. | user |
| 2026-12-30 | A day in the filter bar looks as in the date field, 2026-03-11, and not as in the cells, which use the format of the computer. | agent, approved |
| 2026-12-30 | The presets below a calendar stand in one line. Those that have no room are in the menu of the last button, "…". | user |
| 2026-12-30 | The root of the engine is a flex column when it has `growToHeight`, written inline, because the engine has no stylesheet. | agent, approved |
| 2026-12-30 | A button beside the grid, or in the filter bar, shows, hides and orders the columns. Each change works at once. | agent, approved |
| 2026-12-30 | `persistColumns` stores what the user has changed, and not the whole layout. | agent, approved |
| 2026-12-30 | In a grid with groups of columns the list only shows and hides, as the header can't be dragged there either. | agent, approved |
| 2026-12-31 | The reference is for agents, not for people: an index, and a page for each component or task, so that an agent reads only what it needs. | user |
| 2026-12-31 | It lies in `docs` of each package and is published with it, so it always belongs to the version that is used. `docs` at the top is for who changes the kit. | agent, approved |
| 2026-12-31 | The pages of the components are generated from the storybook and the types. The pages of the grid are written by hand, one for each task; only the list of all options is generated. | agent, approved |
| 2026-12-31 | Tests check the pages: links, examples, and that no export, option or variable is left out. | agent, approved |
| 2026-12-31 | The minimap is a component of its own in `core` and knows nothing of the markdown viewer. It is for other pages too, for example a generated report. | user |
| 2026-12-31 | The markdown viewer is a package for boards and Persephone, with highlighted code and buttons on blocks. It has no Mermaid; who uses it can add own kinds of blocks. | user |
| 2026-12-31 | Its compact mode looks like the text of the board Agent Chat, not like Persephone's compact mode of today. | user |
| 2026-12-31 | The copy in the minimap is as wide as the content, not always 800 pixels, so lines break in the same places. | agent, approved |
| 2026-12-31 | The markdown viewer uses `marked`, `DOMPurify` and `highlight.js`, and not `unified` and Monaco as Persephone does. | agent, approved |
| 2026-12-31 | A Markdown text gets no classes, ids or free styles in the page; Persephone allows them. A link to a heading uses a name of its own, so two messages with the same heading aren't in each other's way. | agent, approved |
| 2026-12-31 | The page decides with `resolveUrl` which addresses are used. By itself the viewer loads images from the web, but none from a disk or a network share. An image that is left out becomes a link. | agent, approved |
| 2026-12-31 | Long lines of code scroll, as in Agent Chat; in Persephone they wrap. The normal look is the compact one, larger. | agent, approved |
| 2026-12-31 | The colours of code are made from the theme: violet and turquoise are its link colour with another hue. | agent, approved |
| 2026-12-31 | "Copy" is on every code, table and image by itself; the page adds "Open in…" with `blockButtons`, and draws own kinds of blocks with `blocks`. | agent, approved |
| 2026-12-31 | A table is copied in two forms: as text that can be pasted into Excel and the grid, with tabs, as both don't divide a text at commas; and as HTML for Word and Teams. Not as Markdown. | user |
| 2026-12-31 | Writing and reading CSV is in `core`, for the grid, the markdown viewer and any page. The grid keeps its own functions with columns and records. | user |
| 2026-12-31 | The search is a component of its own in `core`, `FindBar`, and not part of the markdown viewer: a chat has many texts and one search. | agent, approved |
| 2026-12-31 | It finds the words together, as they were typed, and in code too. Persephone marks each word by itself, and nothing in code. The user finds the new one better. | agent, approved |
| 2026-12-31 | A block of code without its last fence isn't given to the page to draw: half a diagram would only be an error. | agent, approved |
| 2026-12-31 | The markdown viewer is built twice: `index.js` for who has a build, and `markdown-viewer.js` with its libraries in it, because a browser can't load `highlight.js` from its package. Since the files for boards exist, the second one is made with them. | agent, approved |
| 2026-12-31 | Persephone gets the kit as a git submodule, so that the kit can be changed for it without publishing each time. npm gets fewer, stable versions. | user |
| 2026-12-31 | Every board has its own copy of the kit and doesn't depend on the version of Persephone: a breaking change must not break a board that works, and boards run in VS Code too. Persephone ships the files only to copy them from. | user |
| 2026-12-31 | Persephone bundles its own UI from the source and doesn't load the files for boards: they lie outside the archive that Electron checks. | agent, approved |
| 2026-12-31 | The repository is public before the kit is finished, because the public Persephone can't have a private submodule. | user |
| 2026-12-31 | The files for boards import each other by path and need no import map. One file for each package, so that a board copies only what it uses. | agent, approved |
| 2026-12-31 | The changelog is sorted by date and not by version, because a board copies the files of a commit. | agent, approved |
| 2026-12-31 | Persephone moves over before boards use the kit, and not the other way round as decided on 2026-12-30: moving Persephone will change much in the kit. | user |
| 2026-12-31 | The kit is a general library and not Persephone's own. What is specific isn't built into a component: it gets stable selectors and hooks, so that the application can do it. Rich functionality goes into a second component made from the basic one. The rules are in [`docs/principles.md`](../docs/principles.md). | user |
| 2026-12-31 | `core` holds only basic, flexible components. What is made from them and does more goes into a package `advanced`; what is large and complicated gets its own, as `av-grid`. Before, `core` wasn't to be divided. | user |
| 2026-12-31 | Several selected items in a tree are a component of their own, `MultiTree` in `advanced`, made from `Tree`. Most trees select one item, and stay as they are. | user |
| 2026-12-31 | In a `MultiTree`, `value` is the item that the page shows and `selected` are all selected ones: with Ctrl and Shift one selects without going anywhere. Space adds an item, because the arrows only move. | agent |
| 2026-12-31 | What lies in a branch that is closed isn't selected any more in a `MultiTree`: nobody would see that it is deleted too. A search only hides, and `selectedItems` leaves out what it hides. | agent |
| 2026-12-31 | `update` compares each option with the present one by `===`, in `View` and not in each component, because then nobody can forget it. Contents of arrays aren't compared: that is slow for long lists, and a new array says clearly that something has changed. | agent |
| 2026-12-31 | What the user has changed is the present option, for all of them, also `expanded` and `month`. So an old one from the page takes it back, as with `value`. | agent |
| 2026-12-31 | What the page gives while the user drags a splitter is older than what the user chooses. | agent |
| 2026-12-31 | When the item where the keyboard is goes away, the keyboard is at the next one, but that isn't selected: selecting is for the user, and shows something in many pages. | agent |
| 2026-12-31 | The outlined item is public (`keyItem`), and not where the keyboard is in any case: after Ctrl and a click it is on an item that was just taken out of the selection, and no key is for that. | agent |
| 2026-12-31 | A dragged row brings no text of its own. An editor that the user drops it on by mistake would get it, and most lists had to take it off again. | agent |
| 2026-12-31 | A popover that closes because what it was opened from has closed says "anchor", not "page": its own page hasn't closed it and has to know. | agent |
| 2026-12-31 | Another function for the `content` of an open popover is for the next time. A page that gives its whole state each time makes a new function each time, and what is typed in the popover would be lost. | agent |
| 2026-12-31 | `showProgress` doesn't look itself for what could have the focus at the end, when what had it is gone: only the page knows what it shows now (`onFocusLost`). | agent |
| 2026-12-31 | A filter for days goes by the day that the cell shows. A text such as `2026-03-11T22:30:00Z` is on March 11, whatever the time zone of the computer; with a `displayFormat` or `formatValue` the time zone counts. | agent |
| 2026-12-31 | A column without a name is in the list of columns, under its key in brackets, unless it has `hideable: false`: a column of data that can't be hidden is worse than a column of buttons in the list. | agent |
| 2026-12-31 | The minimap keeps ids in its copy unless the page gives `leaveOut: ["id"]`: a style such as `#report h2` has to fit the copy too, or its lines break elsewhere. Those in an SVG stay always, for its gradients. | agent |
| 2026-12-31 | Data at the beginning of a Markdown text needs a key in its first line that isn't empty and no comment. Taking everything between two lines `---`, as some programs do, would make a block of code of a text. | agent |
| 2026-12-31 | A picture that can't be shown doesn't end `keepView`, but no `src` does: that is how a page says that another picture comes. | agent |
| 2026-12-31 | A page that loads the items of a tree itself gets them asked for by `loadItems` too, which then returns nothing, and not by an event of its own: `onExpandedChange` isn't called for what a search opens, and one place says when items are missing. | agent |
| 2026-12-31 | Other texts don't change what is shown already: a page that changes its language has to replace its own labels too, and makes its components again. A list of all places in each component would be one more thing that is forgotten. | agent |
| 2026-12-31 | The texts have only a type and no function to set them: `Object.assign` is enough, and the types cost nothing where a package is loaded later. | agent |
| 2026-12-31 | Names are made equal once more before boards get copies, and no old name stays beside the new one: Persephone is the only user, and can change with it. | user |
| 2026-12-31 | What the user wants to do with an item has the item in its name, `onOpenItem`, `onCloseItem`, `onOpenDay`; `onOpen` and `onClose` alone always say that a layer has opened or closed. | agent |
| 2026-12-31 | Private CSS variables are `--_pk-…`, and not `--pk-…` without a description: one sees in a page that they aren't for it, and a test can tell the two apart. | agent |
| 2026-12-31 | `Suggestions` doesn't open by itself when the user types: a path input opens it anew with each folder, and an address bar shows other items as long as nobody has typed. It closes by itself, because that is the same everywhere. | agent |
| 2026-12-31 | Names of whole components aren't an option: the page has `root`, and writes `root.dataset.name`. Items have no element that the page could get at, so they have `name`. | agent |
| 2027-01-01 | Before boards get copies: the grid has the names of the other components (`dispose`, `update`, `root`), exports only what a page needs, `toCsv` and `parseCsv` of `core` are the only CSV functions, and a menu item is `hidden`. The models behind `grid.model` and the engine's keep their names. | agent, approved |

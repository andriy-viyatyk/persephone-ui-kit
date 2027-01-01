---
title: "Persephone UI kit"
summary: "Start here to build a page with the kit: setup, rules for every page, and an index of all components of all packages, with one page for each."
---

# Persephone UI kit

Rounded controls on rounded panels, dense enough for a developer tool, in every theme of Persephone. Plain TypeScript and CSS, no framework.

**How to read this.** Read this page once. Building a whole page: read [design.md](design.md) before you decide how it looks, and [page.md](page.md), which has a finished one to start from. Building a board: [board.md](board.md) first. Then open the page of each component you use,
before you write it. Each has rules, options, exact types and examples that run. Don't read them all.

| Package | |
|---|---|
| `@persephone-ui/core` | theme, icons, and the basic components |
| `@persephone-ui/dates` | fields and calendars for dates and times: [its index](../../dates/docs/index.md) |
| `@persephone-ui/advanced` | components made from the basic ones, which do more, such as tabs, a find bar, a minimap: [its index](../../advanced/docs/index.md) |
| `@persephone-ui/av-grid` | the data grid: **[its own index](../../av-grid/docs/index.md)** |
| `@persephone-ui/markdown-viewer` | shows Markdown: a document, a help page, a chat, the answer of an agent: **[its own index](../../markdown-viewer/docs/index.md)** |
| `@persephone-ui/render-grid` | the engine below lists and grid, which draws only the rows in view. You need it only for rows that no list can show: [api](../../render-grid/docs/api.md) |

## Setup

```js
import "@persephone-ui/core/core.css";
import { fillIcons, startClearButtons, startTooltips } from "@persephone-ui/core";

startTooltips(); // every title="…" is a tooltip in the look of the kit
startClearButtons(); // the x in inputs
fillIcons(); // draws <svg data-icon="save"></svg>; again after you add HTML
```

**In a board, or any page without a build**, copy the files of the kit into its folder and import them by their path: [board.md](board.md).

With a build, install the packages that you use, all in the same version: `npm install @persephone-ui/core`. Load `core.css` after other stylesheets, such as `board-base.css` of a Persephone
board, and those of the other packages after it: `dates.css`, `advanced.css`, `av-grid.css`. The grid needs both of the others too.

## Two kinds of component

**A class on a native element**: button, input, checkbox, panel, tag. HTML and nothing else. Variants and states are attributes: `data-variant="primary"`, `data-size="small"`,
`disabled`, `aria-pressed`, `aria-invalid`.

**A TypeScript class**: select, list, tree, menu, dialog. All of them work like this:

```js
const method = new Select({ label: "Method", items: [{ value: "GET", label: "GET" }], onChange: (value) => console.log(value) });
element.append(method.mount()); // its element, also method.root
method.update({ disabled: true }); // only what changes
method.value; // always the current value
method.dispose(); // when the page takes it away: its element stays, and the page removes that
```

- What the user enters is kept by the component. `value` in `update` is only for a change that comes from you, and doesn't call `onChange`.
- **An option that is the same as the present one does nothing**, so a page may give its whole state each time: a list doesn't scroll, and an open branch isn't closed. What the user has
  changed is the present one: give the old `value` to take a choice back.
- **An array or object is the same as long as it is the same object.** Give a new one, `update({ items: [...items] })`. After a change in place a list, a tree and a grid have `refresh()`.
- `onChange` is a finished change, `onInput` each key where there is one.
- `label`: the element with the text of the label, or a text when none is shown. One of them is always needed.
- Something with items has them as `items`, each with a `value`, which tells it from the others, and a `label`; also `icon`, `tooltip` (a text, or a function that makes it when it is shown), and
  `name`, which is written as `data-name`, for tests and agents. For a whole component write `root.dataset.name` yourself. What the kit draws by itself
  has fixed names: [testing.md](testing.md).
- `null` is “nothing selected”, in `value` and in what you give. The second argument of `onChange` is the item.
- `onOpen` and `onClose` say that a popover, a menu or a dialog has opened or closed. What the user wants to do with an item has it in its name: `onOpenItem`, `onCloseItem`.
- `size: "small"`, `disabled`, `readOnly`, `invalid`, `focus()`, and `open()`, `close()`, `isOpen` mean the same everywhere.
- A menu, a popover and a dialog have no `mount()`: they have a `button`, or you call `open()`.
- `hidden = true` hides every component, whatever `display` its class has.
- `dispose()` of a grid, its filter bar and its columns button takes the element out of the page too.
- A list, a tree, a grid and other things that scroll fill their container, so it needs a height.

## Rules for every page

- **Everything lies on panels**, and panels on the ground of `.pk-page`. No panel in a panel.
- **Take a component before you write your own**, also for small things: `ask()` and not `confirm()`, `notify()` and not `alert()`, a Select and not `<select>`, a Textarea and not
  `<textarea>`, a DateInput and not `<input type="date">`.
- **Colours, sizes and distances are variables**, `var(--pk-…)`: [theme.md](theme.md). No fixed colour: the user changes the theme at any time, also to a light one.
- One main action, `data-variant="primary"`, in a view. What deletes is `danger`, and asks first or can be undone.
- Icons come from the kit: [icons.md](icons.md). A button with only an icon needs `title` and `aria-label`.
- No text smaller than 12px. Don't change the font, heights or corners of components.
- Sentences like in Persephone: “Save”, “Add station”, “Delete 3 rows?”; only the first word has a capital letter.
- Everything works with the keyboard. What opens closes with Escape by itself.
- Show what is going on: `loading` of a list, `showProgress()`, a spinner in the header. An empty list says what to do (`empty`).

## Components

All packages but the grid and the Markdown viewer. The first line of a page has the import.

<!-- The list is made from the storybook: `npm run docs`. -->
<!-- components -->

**Layout.** What a page is divided into, and where the user is.

- [Panel](components/panel.md): The rounded surface that everything lies on. A page is a dark ground with panels on it, close together.
- [Collapsible panels](components/panel-stack.md): Panels that open and close with their header: one alone, or a stack of them in a sidebar, where one is always open.
- [Splitter](components/splitter.md): Lies in the gap between two panels, and the user drags it to give one of them another size.
- [Toolbar](components/toolbar.md): A row of controls for what is below it: the first thing in a panel, a panel of its own, or a status bar at the bottom.
- [Breadcrumb](components/breadcrumb.md): Where the user is, in folders or groups in each other, and the way back to every place above it.

**Buttons.** What the user can do.

- [Button](components/button.md): Starts an action. A class on a normal `<button>`; a link that looks like a button takes the same class on `<a>`.
- [Icon button](components/icon-button.md): An action with an icon only, for toolbars, panel headers and rows, where people know the icon after a day.
- [Split button](components/split-button.md): An action that most people want, and an arrow with its variations: Pull, and behind the arrow Pull with rebase.

**Inputs.** What the user types, chooses or switches on.

- [Input](components/input.md): A line of text. With a label, a hint and an error when it is part of a form.
- [Textarea](components/textarea.md): Text of several lines. It grows with the text, or is as high as its container. Always used instead of a `<textarea>`.
- [Select](components/select.md): A field with a list below it, of which one item is selected. Typing in the field searches in the list.
- [Multi-select](components/multi-select.md): A field with a list below it, in which every item has a checkbox. For filters and forms.
- [Checkbox](components/checkbox.md): Yes or no, or any number of things out of a few. A class on `<input type="checkbox">`.
- [Radio button](components/radio.md): One thing out of a few, all of them visible. A class on `<input type="radio">`.
- [Switch](components/switch.md): Turns something on or off, and it works at once. A class on `<input type="checkbox" role="switch">`.
- [Segmented control](components/segmented-control.md): One of two to five short choices, all of them in view: a view, a mode, the tabs of a small panel. Radio buttons in the look of one control.
- [Slider](components/slider.md): A number that is set by feeling: volume, zoom, opacity. A class on `<input type="range">`.
- [Colour dots](components/color-dots.md): One colour out of a few, each a dot. A class on `<input type="radio">`.

**Lists.** Many items, of which only those in view are drawn.

- [List](components/list.md): Items below each other, of which one can be selected: pages, files, results of a search. Also very long.
- [List with checkboxes](components/multi-list.md): A list in which any number of items can be selected: files to copy, columns to show, stations for a report.
- [Tree](components/tree.md): Items in branches that open and close: folders and files, groups of requests, the parts of a document.

**Overlays.** What opens above the page.

- [Menu](components/menu.md): A list of actions behind a button, or at the mouse as a context menu.
- [Popover](components/popover.md): A small panel beside a button, with anything in it: settings, a filter, details. It closes with a click somewhere else.
- [Tooltip](components/tooltip.md): A short explanation, when the mouse rests on something. Write a title as always; one call shows all of them in the look of the kit.
- [Dialog](components/dialog.md): A window above the page, for a question or a form. Nothing else can be used until it is closed.
- [Flyout](components/flyout.md): Shows a small part of its content, and all of it while the mouse is on it. It expands above the page, so nothing on the page moves.

**Status.** What is going on, what has happened, and what state a thing is in.

- [Notification](components/notification.md): Tells the user at the top right that something has happened, without stopping them. It goes away by itself; an error stays.
- [Progress overlay](components/progress-overlay.md): Covers a panel or the whole page while something is running that the user has to wait for.
- [Progress bar](components/progress.md): How much of something is done. A class on the native `<progress>`.
- [Spinner](components/spinner.md): Something is going on, and nobody knows how long it takes. Stands where the result will be, or in the button that started it.
- [Tag](components/tag.md): A word or a number that belongs to the thing beside it: a state, a kind, a count. On a `<button>` it is a filter that is on or off.
- [Dot](components/dot.md): The smallest sign of a state: connected, running, something new. Stands before a text, or in the corner of an icon button.

**Dates and times.** The package `@persephone-ui/dates`.

- [Date input](../../dates/docs/components/date-input.md): A field for a date: the user types it, or chooses it from a calendar below the field.
- [Date range input](../../dates/docs/components/date-range-input.md): A field for a range of dates: the user types both, or chooses them from two months below the field.
- [Time input](../../dates/docs/components/time-input.md): A field for a time of day: the user types it, or chooses hour and minute below the field.
- [Calendar](../../dates/docs/components/calendar.md): One month that is always in view, of which the user selects a day or a range: a journal, a log, a plan.
- [Dual calendar](../../dates/docs/components/dual-calendar.md): Two months for one range, which can go from one to the other: a period of a report, a stay, a sprint.

**Advanced.** Made from the basic components: the package `@persephone-ui/advanced`.

- [Tab list](../../advanced/docs/components/tab-list.md): Tabs below each other, for pages that the user opens, closes and moves. In a narrow list only the icons are seen, and a tab shows the rest above the page while the mouse is on it.
- [Tab bar](../../advanced/docs/components/tab-bar.md): Tabs beside each other, above or below what they show, such as the sheets of a workbook. When there is no room for all, they scroll, and a button opens a menu with all of them.
- [Find bar](../../advanced/docs/components/find-bar.md): Finds a text in a part of the page, says how often it is there, and goes from one place to the next: in a report, a document, a chat.
- [Path input](../../advanced/docs/components/path-input.md): A field for a path, such as a category or a folder. Below it one finds what is there already, level by level.
- [Tags input](../../advanced/docs/components/tags-input.md): A field with several words that the user types or picks: tags of a note, file patterns, addresses.
- [Suggestions](../../advanced/docs/components/suggestions.md): A list below an input of the page, with what the user may mean, while anything else can be typed too: earlier searches, addresses, names.
- [Number range](../../advanced/docs/components/number-range.md): From a number, up to a number, or both, for a filter. It can be typed, or entered with the mouse alone on a small calculator.
- [Category list](../../advanced/docs/components/category-list.md): Names by which something beside it is filtered, with the number of what each one holds: tags, senders, kinds.
- [Tree with multi-selection](../../advanced/docs/components/multi-tree.md): A tree as in a file manager: several items are selected with Ctrl and Shift, to delete, copy or drag them together.
- [Image viewport](../../advanced/docs/components/image-viewport.md): Shows a picture or a drawing that the user can zoom and move: a photo, a map, a diagram.
- [Minimap](../../advanced/docs/components/minimap.md): A small picture of a long page beside it, with a mark on what is in view: for a report, an article, a log.
<!-- /components -->

## Everything else

| Page | |
|---|---|
| [board.md](board.md) | A board, or a page without a build: the files to copy, a small board to start from, an old copy |
| [design.md](design.md) | How a good view looks: which layout, where things stand, values and states, questions to check it |
| [page.md](page.md) | Layouts, and a finished page to start from |
| [theme.md](theme.md) | All variables: colours, text, heights, corners, distances |
| [icons.md](icons.md) | The names of all icons |
| [helpers.md](helpers.md) | CSV, texts for another language |
| [texts.md](texts.md) | every text of the kit in English, to translate it |
| [testing.md](testing.md) | Finding a component, an item or a button in the page: for tests and agents |
| [extending.md](extending.md) | Your own components: from the beginning, or by extending one of the kit |

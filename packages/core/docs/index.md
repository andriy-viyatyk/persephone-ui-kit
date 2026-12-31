---
title: "Persephone UI kit"
summary: "Start here to build a page with the kit: setup, rules for every page, and an index of all components with one page for each."
---

# Persephone UI kit

Rounded controls on rounded panels, dense enough for a developer tool, in every theme of Persephone. Plain TypeScript and CSS, no framework.

**How to read this.** Read this page once. Building a whole page: read [page.md](page.md) too, it has a finished one to start from. Then open the page of each component you use,
before you write it. Each has rules, options, exact types and examples that run. Don't read them all.

| Package | |
|---|---|
| `@persephone-ui/core` | theme, icons, all components of the [index](#components) |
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

The packages aren't on npm yet. In this repository their names work without a build. Elsewhere run `npm run build` here and take the files:

```html
<link rel="stylesheet" href="./ui/core/core.css">
<link rel="stylesheet" href="./ui/av-grid/av-grid.css">
<script type="importmap">
    { "imports": {
        "@persephone-ui/render-grid": "./ui/render-grid/index.js",
        "@persephone-ui/core": "./ui/core/index.js",
        "@persephone-ui/av-grid": "./ui/av-grid/index.js"
    } }
</script>
```

Each folder is the `dist` of the package. The page has to come from a server: modules don't load from `file://`. Load `core.css` after other stylesheets, such as `board-base.css` of a Persephone board, and `av-grid.css` after it.

## Two kinds of component

**A class on a native element**: button, input, checkbox, panel, tag. HTML and nothing else. Variants and states are attributes: `data-variant="primary"`, `data-size="small"`,
`disabled`, `aria-pressed`, `aria-invalid`.

**A TypeScript class**: select, list, tree, menu, dialog. All of them work like this:

```js
const method = new Select({ label: "Method", items: [{ value: "GET", label: "GET" }], onChange: (value) => console.log(value) });
element.append(method.mount()); // its element, also method.root
method.update({ disabled: true }); // only what changes
method.value; // always the current value
method.dispose(); // when the page takes it away
```

- What the user enters is kept by the component. `value` in `update` is only for a change that comes from you, and doesn't call `onChange`.
- `onChange` is a finished change, `onInput` each key where there is one.
- `label`: the element with the text of the label, or a text when none is shown. One of them is always needed.
- `size: "small"`, `disabled`, `readOnly`, `invalid`, `focus()`, and `open()`, `close()`, `isOpen` mean the same everywhere.
- A menu, a popover and a dialog have no `mount()`: they have a `button`, or you call `open()`.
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

<!-- The list is made from the storybook: `npm run docs`. -->
<!-- components -->

**Layout.** What a page is divided into.

- [Panel](components/panel.md): The rounded surface that everything lies on. A page is a dark ground with panels on it, close together.
- [Collapsible panels](components/panel-stack.md): Panels that open and close with their header: one alone, or a stack of them in a sidebar, where one is always open.
- [Splitter](components/splitter.md): Lies in the gap between two panels, and the user drags it to give one of them another size.
- [Toolbar](components/toolbar.md): A row of controls for what is below it: the first thing in a panel, a panel of its own, or a status bar at the bottom.

**Navigation.** Where the user is, and the way to somewhere else.

- [Tab list](components/tab-list.md): Tabs below each other, for pages that the user opens, closes and moves. In a narrow list only the icons are seen, and a tab shows the rest above the page while the mouse is on it.
- [Breadcrumb](components/breadcrumb.md): Where the user is, in folders or groups in each other, and the way back to every place above it.
- [Find bar](components/find-bar.md): Finds a text in a part of the page, says how often it is there, and goes from one place to the next: in a report, a document, a chat.

**Buttons.** What the user can do.

- [Button](components/button.md): Starts an action. A class on a normal `<button>`; a link that looks like a button takes the same class on `<a>`.
- [Icon button](components/icon-button.md): An action with an icon only, for toolbars, panel headers and rows, where people know the icon after a day.
- [Split button](components/split-button.md): An action that most people want, and an arrow with its variations: Pull, and behind the arrow Pull with rebase.

**Inputs.** What the user types, chooses or switches on.

- [Input](components/input.md): A line of text. With a label, a hint and an error when it is part of a form.
- [Textarea](components/textarea.md): Text of several lines. It grows with the text, or is as high as its container. Always used instead of a `<textarea>`.
- [Select](components/select.md): A field with a list below it, of which one item is selected. Typing in the field searches in the list.
- [Multi-select](components/multi-select.md): A field with a list below it, in which every item has a checkbox. For filters and forms.
- [Tags input](components/tags-input.md): A field with several words that the user types or picks: tags of a note, file patterns, addresses.
- [Path input](components/path-input.md): A field for a path, such as a category or a folder. Below it one finds what is there already, level by level.
- [Date input](components/date-input.md): A field for a date: the user types it, or chooses it from a calendar below the field.
- [Date range input](components/date-range-input.md): A field for a range of dates: the user types both, or chooses them from two months below the field.
- [Time input](components/time-input.md): A field for a time of day: the user types it, or chooses hour and minute below the field.
- [Calendar](components/calendar.md): One month that is always in view, of which the user selects a day or a range: a journal, a log, a plan.
- [Dual calendar](components/dual-calendar.md): Two months for one range, which can go from one to the other: a period of a report, a stay, a sprint.
- [Number range](components/number-range.md): From a number, up to a number, or both, for a filter. It can be typed, or entered with the mouse alone on a small calculator.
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
- [Category list](components/category-list.md): Names by which something beside it is filtered, with the number of what each one holds: tags, senders, kinds.

**Media.** Pictures and drawings, and the overview of a long page.

- [Image viewport](components/image-viewport.md): Shows a picture or a drawing that the user can zoom and move: a photo, a map, a diagram.
- [Minimap](components/minimap.md): A small picture of a long page beside it, with a mark on what is in view: for a report, an article, a log.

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
<!-- /components -->

## Everything else

| Page | |
|---|---|
| [page.md](page.md) | Layouts, and a finished page to start from |
| [theme.md](theme.md) | All variables: colours, text, heights, corners, distances |
| [icons.md](icons.md) | The names of all icons |
| [helpers.md](helpers.md) | Dates and times, sums, CSV, texts for another language, your own component |

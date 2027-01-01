# Architecture

## Packages

Each package may use only the ones above it.

| Package | Holds | State |
|---|---|---|
| `packages/render-grid` | the engine that draws only the rows in view, `@persephone-ui/render-grid` | copied, with its tests |
| `packages/core` | theme, icons, the basic components; long lists use `render-grid` | started |
| `packages/dates` | fields and calendars for dates and times, and dates as texts; uses `core` | started |
| `packages/advanced` | what is made from the basic components: tab list, tab bar, category list, path and tags input, number range, find bar, image viewport, minimap; uses `core`, not `dates` | started |
| `packages/av-grid` | the data grid; its popovers, menus, inputs and lists come from the three above | copied, with the parts of `core` |
| `packages/markdown-viewer` | shows Markdown; uses `marked`, `DOMPurify` and `highlight.js` | started |
| `apps/storybook` | shows everything; never published | started |

- **`core` is for basic components, `advanced` for what is made from them**, and what is large or brings a third-party library with it gets a package of its
  own: [`principles.md`](principles.md). `dates` is large, about 3,300 lines, and belongs together.
- **`dates` and `advanced` use `core` as any page does**, through its exports. What only they and components of others need, such as `showLabel` or
  `RowDrag`, stands at the end of `core/src/index.ts`, and for agents in [`extending.md`](../packages/core/docs/extending.md).
- Each package has its own texts (`dateTexts`, `advancedTexts`, …) with a type for all of them; a word that several use is in `texts` of `core`. A component reads them when it is
  made or drawn, never when its file is loaded: the language may change (`scripts/docs/texts.test.ts`).
- In development the names point to the source (`vite.aliases.ts`, and `paths` in `tsconfig.json`).
- **`render-grid` and `av-grid` come from the repository `av-grid`**, version 2.16.1. How they move in is planned in
  [`dev/tasks/av-grid.md`](../dev/tasks/av-grid.md). They are compiled without `noUncheckedIndexedAccess`, so
  `npm run typecheck` makes their types first, and the rest reads those.
- They have tests, beside what they test: `npm test`, or `npx vitest run packages/av-grid` for one package. The tests run
  without a layout, so a change of what is drawn is looked at in a browser too.

## Theme

Two families of variables, both in [`theme.css`](../packages/core/src/theme/theme.css), and one that isn't for pages:

- **`--p-*` are Persephone's colours.** Persephone already sets them in its own window and in every board. The kit has
  Persephone's default theme as a fallback, in the layer `pk-default-theme`, so a value from the host always wins.
- **`--pk-*` are the kit's**: roles such as `--pk-surface` or `--pk-control-hover`, sizes and corners. They are made from
  `--p-*`. Components use only these. One that a page may set on an element, such as `--pk-tone` of a dot, is in this family too, and described on the page of the component.
- **`--_pk-*` belong to one component**, which sets and reads them itself. Variables are inherited, so without a prefix a `--width` of the page would change the size of the checkboxes in it.
  `scripts/docs/pages.test.ts` fails for any other name, and for a `--pk-*` that is described nowhere.

So a theme that knows nothing of the kit works, also a custom one. That is why a new colour role is calculated from
`--p-*` and not added to the themes. Boards aren't told whether the theme is dark, so nothing may depend on
`color-scheme` or `light-dark()`.

The prefix is `pk-` because `board-base.css` of Persephone already uses `p-` (`.p-btn`, `.p-toolbar`), and a board may
have both. The kit's stylesheet comes after it. `board-base.css` also has rules for native elements (every checkbox, the
focus ring, scrollbars), so a component on one of these needs selectors at least as strong: see
[`choice.css`](../packages/core/src/components/choice/choice.css), where the states only change variables and one strong
rule draws them.

## Two kinds of component

What a component should be able to do, and what is left to the page, is in [`principles.md`](principles.md).

1. **No behaviour: a class on a native element.** Button, input, panel. No script, works in any HTML.
2. **Behaviour: a TypeScript class.** Textarea, popover, menu, dialog, list. They extend
   [`View`](../packages/core/src/view.ts), a small version of Persephone's `VanillaView`: an element (`root`), `mount`,
   `update`, `dispose`. `update` takes only the options that change. What the user enters is kept by the component, so
   `value` is always the current one. `View` gets more, for example child components, when a component needs it.

What two components have in common is in an abstract class: `Floating` (popover, menu), `ListBase` (list, list with
checkboxes), `SelectBase` (select, multi-select). A select makes a list each time it opens, in a popover. A tree and a category list are
lists that work out themselves which rows they have; dragging rows, `rowDrag.ts`, belongs to all lists.
An input with suggestions below it (tags input, path input, or one of a page) has a `Suggestions`: the list, its popover, and what a screen
reader needs. The field says what there is to choose from and when it opens, and keeps the focus and the keys that aren't for the list.
Tab list and tab bar have `TabsBase` in common, which selects, closes and moves tabs. They aren't lists: in a tab list every tab is a flyout. They only use
`RowDrag` too.

An image viewport moves and zooms its picture with a transform; the overlay is inside of it, so it needs no calculation. The
sums are in `zoomSteps.ts`, without the DOM.

A find bar searches any element, and never changes it: places are coloured with the highlights of the browser (`CSS.highlights`). `findText.ts` reads the
element as one long text, with an edge between paragraphs; `reveal.ts` opens and scrolls to a place.

The tooltip and the x of the inputs are neither: `startTooltips()` listens on the document and shows every `title`, so elements come and go freely.
`startClearButtons()` does the same for every input. A page calls both once.

For both:

- The class name says what it is; attributes say its variant, size and state: `data-variant`, `data-size`, or the
  attribute HTML has already (`disabled`, `aria-pressed`, `aria-invalid`).
- The same words everywhere: variants `primary`, `quiet`, `danger`; sizes `small`, `large`.
- Styles aren't in a layer. Persephone imports the stylesheet into its own layer when it needs to.
- No text that a user sees is fixed in a component: Persephone is translated. The few that components bring themselves,
  such as "Cancel", are in [`texts.ts`](../packages/core/src/texts.ts), where a page replaces them.

## What opens above the page

In [`packages/core/src/floating`](../packages/core/src/floating); popover and menu extend `Floating`, the tooltip uses the
parts.

- **It is in the top layer of the browser** (`popover="manual"`): no `z-index`, and no container cuts it off. It is put at
  the end of the page, or into the open `<dialog>`, because everything outside of a modal dialog can't be used.
- `place.ts` calculates the place, without the DOM. `follow.ts` keeps it, and closes when the anchor is gone.
- `layers.ts` has one stack of all that is open: Escape closes the top one, a press closes all that don't hold it. A
  submenu, or a menu in a popover, needs nothing special.
- A dialog and the progress overlay of the page are a native modal `<dialog>`, and layers too, with `isModal`. Whatever
  opens while one is in front is put into it; the notifications move into it, and back when it closes.
- Closed, it isn't in the page and listens to nothing but its button. `end` in `Floating` is the one way in which it closes, with the reason.
- Each layer that takes the focus remembers in `focusBefore` where it goes back to. A dialog stays when what it was opened from closes, and takes that over from it.
- A flyout is different: its content is always in the page, and is lifted into the top layer where it stands. It is a layer
  too, so a menu opened from it keeps it open.

## Dates and times

In [`packages/dates/src`](../packages/dates/src), without the DOM: `dates.ts` (sums, names, `dateDefaults`),
`format.ts` (to a text and back), `dayRules.ts` (what can be chosen), `ranges.ts` (the same for a range). A date is a text, "2026-03-11"; sums use the number
of the day in UTC, never a local `Date`. `times.ts` has the same for a time of day, "14:30".

`MaskedInput` is for everything with a fixed form: it knows parts and digits, and `dateMask.ts` and `timeMask.ts` say what
they mean. `MaskedField` is the field around it: when something typed is taken or refused, and what opens below it.

`CalendarBase` selects days and ranges, with the mouse and the keyboard, and has the presets. `Calendar` and `DualCalendar` say
which days are there and how one gets to others. Days are painted again in place, never replaced, so the pointer and the
focus stay on them. `StripMotion` moves the weeks of a calendar that scrolls: they have numbers, and only those in view are in
the page. `DateFieldBase` is a `MaskedField` with a calendar below it; `DateInput` and `DateRangeInput` say what is typed.
`TimeInput` is one with a `TimePanel`: a choice there counts as typed, and is taken when the panel closes.

## Numbers

`numbers/calculate.ts` works out what is typed into a field for a number, `1200*1.2`, without `eval` and without the DOM.
`NumberRange` is two fields and a calculator that writes into the one that was used last. Its switch From, To, Range is a `SegmentedControl`, as in
the dual calendar.

## The grid

Engine and grid have a page of their own, with the rules that keep them fast: [`grid.md`](grid.md).

## The Markdown viewer

A text goes through `toHtml.ts` (`marked`, with footnotes and the data at the beginning), then `clean.ts`, then headings get names, code
its colours, and code, tables and images a box with buttons.

- **Everything up to `clean.ts` is unsafe.** It works in a document of its own, where nothing loads, and only what it returns gets into the page. `DOMPurify`
  has a list of what is allowed; addresses, styles, classes and ids are decided after it. What is added later may not take HTML from the text again.
- A text has no ids and classes in the page: a chat has many texts with the same headings. A place that a link leads to is in `data-anchor`.
- Only then come the parts of the viewer itself: the boxes with buttons (`buttons.ts`) around code, tables and images, and the blocks that the page draws.
  These are put in when the text is already in the page, so that they can measure themselves, and are disposed with the text.
- **A new text changes the old one.** `parts.ts` compares both from the top down by what `clean.ts` has returned, and leaves alone what is the same. As the
  viewer has put boxes and colours into the page since, it remembers for every code, table, image and `<details>`, and all around them, how they were before. So
  whoever changes the content of the page later has to tell `Parts`. Another `resolveUrl` goes this way too; other `blocks`, `blockButtons` or `highlight` begin anew. A test compares it, letter by letter, with a text that is drawn at once.
- `BlockDrawer.ts` draws the blocks. A code or table that gets longer keeps its box, so one can press its buttons and scroll in it meanwhile.
- `blocks.ts` says what a block is and copies it; `table.ts` makes a table into Markdown, CSV and HTML, from what is shown and not from the source, as a
  table may be written in HTML too.
- Its tests run in `jsdom`, because `DOMPurify` isn't reliable in `happy-dom`.

## The files for boards

A board has its own copy of the kit, see [`dev/tasks/boards-and-persephone.md`](../dev/tasks/boards-and-persephone.md) for why. `npm run build:board` writes the files to
`dist/board`; `node scripts/board/build.mjs <folder>` writes them elsewhere, for example into Persephone.

- One minified file for each package, made from the source and not from its `dist`. They import each other as `./core.js`, so a page needs no import map.
- The libraries of the Markdown viewer are in its file, because a browser can't load `highlight.js` from its package. Their licenses lie beside it.
- `files.mjs` says which files a package has, and what is checked after each build: that no import leads out of the folder and no stylesheet loads anything.
- `VERSION.txt` has the commit. Files that were made with changes in the source say so too; don't give those to anybody.
- What a page has to be changed for goes into [`CHANGELOG.md`](../CHANGELOG.md), in the same commit as the change.

## The pages for agents

Who builds a page with the kit is mostly an agent. It gets [`packages/core/docs`](../packages/core/docs/index.md), whose index lists the components of `dates` and `advanced` too,
[`packages/dates/docs`](../packages/dates/docs/index.md), [`packages/advanced/docs`](../packages/advanced/docs/index.md),
[`packages/av-grid/docs`](../packages/av-grid/docs/index.md) and [`packages/markdown-viewer/docs`](../packages/markdown-viewer/docs/index.md): an index each, and small pages, so that it reads only what it needs. They are
published with the packages, and their folders lie beside each other here and in `node_modules/@persephone-ui`, so links between them work in both.

- **Generated** by `npm run docs`: a page for each component from its story and its types, the list in the index, theme, icons, `api.md` and
  `api-types.md` of the grid, and `api.md` of the Markdown viewer. Never change these by hand; change the story, or the comment in the code. The first sentence of a comment stands in `api.md`.
- **Written by hand**: all others. Say what to write and what goes wrong, not how it works inside, and not what another page says.
- `scripts/docs/*.test.ts` fails when a generated page is out of date, a link leads nowhere, an export, option or variable is described nowhere, or an example
  of a page doesn't run. In these examples `rows`, `columns`, `element` and `grid` are there already; `root` is the element around the HTML before it.
  The folders are listed in `examples.ts`; those of the viewer run in a test of their own, in `jsdom`.

## Add a component

0. Choose the package: [`principles.md`](principles.md#which-package). `core` is only an example here; stories of the others are listed without groups.
1. `packages/core/src/components/<name>/<name>.css`, listed in `src/index.css`.
2. `<name>.story.ts` beside it, listed in a group of `src/stories.ts`: what it is for, rules, all classes and attributes, examples.
   It is written for an agent that has never seen the component. `exports` names the types that belong to it.
3. For behaviour, `<Name>.ts`, exported from `src/index.ts`. The examples in its story have a `script`: the storybook
   runs exactly the text that it shows.
4. `npm run docs` writes its page for agents.
5. `npm run typecheck`, then look at it: hover, pressed, keyboard focus, disabled, and the themes.

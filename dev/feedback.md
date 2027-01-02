# Feedback from pages and boards

What the kit was missing, or made harder than necessary, while a board was built or moved to it. It is collected here first and reviewed with the user
later; nothing here is decided, and nobody changes the kit because of a line in this file alone.

**Write here** when a board needs a class that extends a component, a rule with `!important` or against a part of the kit, a helper that another board has
already, or when a page of the documentation led to a mistake. Look first whether the entry exists: then add the board to "Seen in", because how many
need it is what the review goes by. An entry says:

- **Need**: what the user of the board gets from it, not the option that one thinks of first;
- **Today**: what the board does instead, with its file;
- **Idea**: what could help, if there is one, by the order in [`docs/principles.md`](../docs/principles.md): nothing, a way to reach it, a hook, a component
  made from the basic one, an option.

**After a review** the entry goes: to [`plan.md`](plan.md) when it is wanted, or to [`decisions.md`](decisions.md) with the reason when it isn't.

Boards are in `persephone-boards/boards/`, unless it says "in Persephone" (`assets/boards/` there).

## To review

### Seen in several boards

#### 1. Rows with a second, lighter text

- **Seen in:** Agent Chat (models, commands), AiVision Explorer (search results, events), Audio Player (tracks, playlist preview). Also open in [`plan.md`](plan.md), for the tree: "a second, paler label".
- **Need:** a name, and beside or below it what it is, in lists where the name alone says too little.
- **Today:** four classes that override `showItem`: `ChoiceList` in `claude-agent/src/choice-menu.js`, `CommandList` in `claude-agent/src/commands.js`, `TwoLineList` in
  `aivision-explorer/src/rows.js` and in `audio-player/src/track-list.js`. Each has its own CSS, its own `rowHeight`, and a rule for the colour in the selected row.
- **Idea:** `description` of an item, below the label or behind it. It is the strongest wish here. Whether the search of the list finds it has to be decided.

#### 2. A message in place of the content

- **Seen in:** Agent Log Viewer, AiVision Explorer, Excel Viewer, Terminal (in Persephone).
- **Need:** nothing is open yet, it can't be read, it is connecting: a title, a text, a button, perhaps a spinner, in the middle of the panel.
- **Today:** each board has its copy of the CSS in "A panel with nothing to show" in `page.md` (`.log-message`, `.av-message`, `.xl-message`, `#empty`), with a tone for errors added.
- **Idea:** a class, such as `pk-message` with `data-tone`, without a script. Lists and grids have `empty` already, and could look the same.

#### 3. A line that opens what is below it, inside of a text

- **Seen in:** Agent Chat (`disclosure` in `src/dom.js`), Agent Log Viewer (`.fold` in `src/items.js` and `style.css`).
- **Need:** a tool call, or thinking: one quiet line with a label, a detail that is cut off, and a state at the end; a click shows the rest.
- **Today:** both made it from `<details>` by hand, and it should look the same in both. The collapsible panels of the kit are panels, and these lines lie in one.
- **Idea:** a class on `<details>`, without a script.

#### 4. Branches that only open

- **Seen in:** Agent Chat (`SessionTree`), REST Client (`RequestTree`, in Persephone), Audio Player (`CatalogTree` in `src/catalog-tree.js`).
- **Need:** folders that aren't things to select: a click anywhere on one opens and closes it.
- **Today:** the recipe in `extending.md` with three methods. Agent Chat wrote its own version, which differs from it.
- **Idea:** export the class of the recipe, or let an item say that it can't be selected. The third use is there now, and it speaks for the item: in the tree
  of Audio Player "Folder" and "Category" only open, while the folders and categories in them are branches that can be selected.

#### 5. The texts of the kit in another language

- **Seen in:** Agent Log Viewer, AiVision Explorer, Audio Player, Excel Viewer, REST Client (in Persephone); all boards that will have several languages.
- **Need:** the kit speaks the language of the board.
- **Today:** each has about 15 lines that go through `texts`, `dateTexts` and the others, with functions and with placeholders that have to stay. Each also finds out by itself which
  of the texts it can show at all, and copies their translations from another board.
- **Idea:** decided on 2026-12-31: no function, `Object.assign` is enough. With boards that take their texts from `i18n.t(key)` it isn't quite. Either a tested example in `board.md`,
  or the translations themselves as a file of the kit for boards.

#### 6. A splitter in a narrow window

- **Seen in:** Agent Log Viewer, AiVision Explorer, Audio Player.
- **Need:** below 620 px the panels stand below each other, or only one is seen; in another view the panel fills the place alone.
- **Today:** `flex: … !important` against what the splitter has written on the panel, and a rule that hides the splitter. `page.md` describes it, but a page with two such states
  gets selectors that are hard to read (`aivision-explorer/style.css`, `#value:has(~ #hint[hidden])`).
- **Idea:** the splitter writes its size into a variable and a class of the kit uses it, so that a rule of the page wins without `!important`. Or: it takes its size back while it isn't displayed.

#### 7. The width of an input in a toolbar

- **Seen in:** Agent Log Viewer, AiVision Explorer, with `!important` both times; Audio Player, where the search fills the toolbar (`.pk-toolbar > .ap-filter`).
- **Need:** a search that is wider than 220 px.
- **Today:** `.pk-toolbar > .pk-input` is stronger than a class of the page, so a plain `.my-search { flex: … }` does nothing, and one looks for the reason.
- **Idea:** `:where()` around it. `principles.md` asks for selectors that are as weak as they can be. The same for `.pk-toolbar > .pk-panel-title:first-child`.

### Seen in one board, or differently in two

#### 8. Scrollbars of plain elements

- **Seen in:** AiVision Explorer (`.av-code`, `.av-members`), Audio Player (`.track-tags`). A `<pre>` or a `<div>` of the page that scrolls has the scrollbar of the browser beside those of the kit.
- **Need:** they look the same everywhere on a page.
- **Today:** `scrollbar-color` and `scrollbar-width` by hand. Of the older boards nobody has checked it yet.
- **Idea:** inherit both from `.pk-page`. `scrollbar-color` is inherited, `scrollbar-width` isn't.

#### 9. A block of code, or a value as JSON

- **Seen in:** AiVision Explorer (`showValue` in `src/elements.js`), and Agent Log Viewer nearly (`.code`, without colours).
- **Need:** read a value of any size, with colours, and copy it.
- **Today:** 25 lines that colour JSON, a rule against very long texts, and a copy button. The Markdown viewer can do all of it, but only inside of a Markdown text, and it is a large package for that.
- **Idea:** the block of code of the Markdown viewer also alone. At least a page that says which variables to take for keys, texts and numbers: the theme has none for code.

#### 10. A copy button

- **Seen in:** AiVision Explorer, three times on one page (`startCopyButton`).
- **Need:** copy, and see for a moment that it has worked.
- **Idea:** a helper, as `startClearButtons`. Other boards probably need it too: wait for the second.

#### 11. Textarea: a font, a limit, and Enter

- **Seen in:** Agent Chat (a limit of characters, `profile-editor.js`; the caret, `composer.js`), AiVision Explorer (Enter starts, Shift+Enter is a new line; letters of equal width).
- **Need:** the textarea as the field of a command, a message, a piece of JSON.
- **Today:** `keydown` on its root; the limit is kept by writing the text back, after which the caret is somewhere else.
- **Idea:** `maxLength`, which is what most forms expect. `onEnter` perhaps. The caret is a wish of one board.

#### 12. Suggestions above something that isn't an input

- **Seen in:** Agent Chat (`commands.js`): `/` in the message box opens the commands.
- **Need:** complete a command or a name in the middle of a text.
- **Today:** a `Popover` with `takesFocus: false`, a list, and all keys by hand, because `Suggestions` is only for an `<input>`.
- **Idea:** `Suggestions` for a `Textarea` too.

#### 13. Groups of rows in the grid

- **Seen in:** Agent Log Viewer (`showRows` in `src/session-list.js`).
- **Need:** sessions by project or by day, each group with its sums, that opens and closes.
- **Today:** the board filters, sorts and groups by itself (`externalFilter`, `externalSort`), and mixes rows that are groups into the others.
- **Idea:** look at the tree of the grid first, whether it can do this with a hook for the sums.

#### 14. Filters of the grid compare the text that is shown

- **Seen in:** Agent Log Viewer: a filter for the value `codex` found nothing, because the cell shows "Codex".
- **Need:** documentation. `onGetOptions` has to give the shown texts as values, and nothing says so where one looks for it.
- **Idea:** one sentence at `onGetOptions`, or a filter that compares values.

#### 15. A note of one colour inside of a panel

- **Seen in:** AiVision Explorer (`.av-callout`): "Caution: reading it creates a page".
- **Need:** something the user has to know before they act, in the place it is about. A notification goes away, and a tag is for one or two words.
- **Idea:** a class with `data-tone`. Wait for the second.

#### 16. A find bar for what isn't drawn

- **Seen in:** Agent Log Viewer: only a window of a long session is in the page, so `FindBar` can't search it. The board has its own field, buttons and marks.
- **Need:** the same find bar, while the page says what was found and goes there.
- **Idea:** a hook for the search and for going to a place, in `FindBar`.

#### 17. Icons for the parts of a program

- **Seen in:** AiVision Explorer: signs for method, property and node are letters (`ƒ`, `◇`, `◆`) in its own CSS.
- **Need:** trees of code, schemas, databases. SQLite Viewer and PE Viewer may want the same.
- **Idea:** wait for them.

#### 18. A rating

- **Seen in:** Audio Player, in three places and two sizes (`src/rating.js`).
- **Need:** none to five stars, set with one click, and read at a glance in a list. Hovering shows what the click would give.
- **Today:** six buttons with the role of radio buttons, and 17 lines of CSS. In the context menu the same as a submenu with "★★★☆☆".
- **Idea:** a class on radio buttons, as the colour dots are. Notebook or Todo may want it: wait for the second.

#### 19. A click on the item that is selected already

- **Seen in:** Audio Player: a click on an entry of the tree shows its list, and the list can be closed. A second click on the same entry has to show it again.
- **Need:** the page hears of the click, and not only of another value.
- **Today:** `CatalogTree` overrides `pick` and `enter`. `onOpenItem` comes only with a double click, and on a branch not at all.
- **Idea:** a sentence in `extending.md` may be enough, next to "Branches that only open". Or `onPick(item)`.

#### 20. A list over a picture

- **Seen in:** Audio Player: the list of tracks is see-through, and the visualizer moves behind it.
- **Need:** rows without a ground of their own: an edge under the mouse, and a tint for the one that plays.
- **Today:** rules with an id against `.pk-list-item` and its `:hover`. They work and need no `!important`; they would break when the kit changes the names of these classes.
- **Idea:** nothing, as long as it is one board. It shows that `.pk-list-item` and `.pk-list-label` are used from outside, so they are part of the interface.

#### 21. `title` is gone while the mouse is on the element

- **Seen in:** Audio Player: a test that looked for `[title="calm"]` found nothing, because `startTooltips` keeps the title elsewhere while the tooltip may be shown.
- **Need:** documentation, in `testing.md`: look for `data-name` or `aria-label`, and not for `title`.

# Persephone moves over

Persephone comes first, boards after it (user, 2026-12-31): moving Persephone will change the kit, and boards shouldn't live through that.
Boards wait in [`boards-and-persephone.md`](boards-and-persephone.md).

## What was found in Persephone (2026-12-31)

- **Its compiler takes the source of the kit**, tried with its own settings: 10 errors in all four packages, 11 with strict null checks.
  All are small and are repaired here. With the types that the kit builds there are none.
- **The colours are there already.** Its own window sets the `--p-*` variables (`theme/p-vars.ts`). Heights and font sizes are the same;
  corners are rounder in the kit.
- **The kit's stylesheet has to go into Persephone's layer `uikit`.** Without a layer it would win over all of Persephone's own rules.
- **Its own components are used widely:** panel in 153 files, text in 109, button in 81, icon button in 73, input in 48.
- **Tests, scripts and agents find elements** by `data-type`, `data-part` and `data-name`: 83 files of its UI tests use the first.
- Both show what lies above the page differently: the kit in the top layer of the browser and as a native modal dialog, Persephone with
  `z-index` in one element. An old menu opened from a new dialog would lie behind it and couldn't be clicked.

## The rules

- **The old components are dropped, not wrapped** (user). Persephone uses the classes of the kit directly; only for what is just a stylesheet here, such as the
  button, it keeps a small view of its own.
- **What Persephone misses isn't simply added to the kit** (user). Each wish goes through [`docs/principles.md`](../../docs/principles.md). What only Persephone
  has stays there: page tabs, Mermaid, its tree providers.
- **Each step makes its components ready for others too:** their parts and states are listed on their pages, and base classes are exported where Persephone
  builds on them. See below.
- **An old component is deleted in the step that replaces it.** There are never two for long.
- **The kit's commit is pushed before** Persephone's pointer to it.
- The kit may break its interfaces meanwhile, as nobody else uses it. The changelog is kept all the same.

## Steps

1. **Ground, with the button.** Submodule, names of the packages for Vite and TypeScript, the stylesheet in its layer, lint and checks without
   the submodule, builds on GitHub that fetch it. The button and the icon button go first, to try the way on something small.
2. **Small controls:** checkbox, radio, switch, slider, segmented control, tag, dot, spinner, progress bar, input, textarea, label.
3. **All that lies above the page, together:** popover, menu, tooltip, dialog, notification, progress, split button. Together because of the two ways above.
   To check: above a `<webview>` and a board, and that a press inside of them closes it.
4. **Lists:** list, select, multi-select, category list, breadcrumb, path, tags and date input.
5. **Frame:** panels, toolbars, splitters, collapsible panels, the tabs of the browser page. Here Persephone gets its rounded panels.
6. **Tree and Explorer**, with what the Explorer still misses; see the table below.
7. **Data grid:** `av-grid` 2.16.1 is replaced by `@persephone-ui/av-grid`, with its filters and its choice of columns.
8. **Markdown:** the viewer with Mermaid added by Persephone, search, minimap, image viewport.
9. **Cleaning up:** what is left of the old components, its storybook, its guide for components, documents.

## Looked at again with the principles (2026-12-31)

**What is missing for applications that want to go their own way:**

- Of 137 classes in the stylesheets of `core`, 102 are on no page for agents. Inner parts, such as `pk-list-label`, can be styled today, but nobody has promised that they stay.
- An item of a list can't bring a class or a state of its own to its row. So a page can't mark a row, for example as changed or ignored.
- The base classes (`ListBase`, `SelectBase`, `Floating`, `CalendarBase`, `Suggestions`) aren't exported, so one can extend only the finished components.

All three are repaired component by component, when its turn comes, and not all at once without a use to try them on.

**Wishes that were planned as options.** A proposal; each is decided in its step:

| Wish | Common? | What it becomes |
|---|---|---|
| Several selected items in the tree, dragged together | yes, but most trees select one | a component made from the tree, as `MultiList` is from `ListBase` |
| A root that can't be closed | hardly | a hook: which branches may be closed |
| A paler second label | no | nothing of its own: the page draws it, with the general hook for a row |
| Colours of Git states on files | no | the same hook |
| Folders of the path input one at a time | yes | a hook as in the tree, `loadItems` |
| Whole months in the calendars | yes, but not in a calendar for days | if at all, a component of its own |

# Persephone moves over

Persephone comes first, boards after it (user, 2026-12-31): moving Persephone will change the kit, and boards shouldn't live through that.
The steps are a proposal, not approved yet. Boards wait in [`boards-and-persephone.md`](boards-and-persephone.md).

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

- **A component is exchanged behind its present class.** `ButtonView` keeps its options and its `data-*` attributes and draws the kit's
  button. So 81 files don't change at once, and each step can be looked at and undone by itself.
- **What Persephone needs and others could use goes into the kit**; what only Persephone has stays there: page tabs, Mermaid, its tree providers.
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
6. **Tree and Explorer**, with what the tree still needs: several selected items, dragging them together, a root that can't be closed, a paler second label.
7. **Data grid:** `av-grid` 2.16.1 is replaced by `@persephone-ui/av-grid`, with its filters and its choice of columns.
8. **Markdown:** the viewer with Mermaid added by Persephone, search, minimap, image viewport.
9. **Cleaning up:** what is left of the old components, its storybook, its guide for components, documents.

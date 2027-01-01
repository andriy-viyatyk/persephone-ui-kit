# Plan

All steps, done and to do. What is going on right now is in [`status.md`](status.md).

The order is a proposal: the user names the next component. The names in brackets are the counterparts in Persephone.

## 1. First components — done

- [x] Look: colours, sizes, corners, distances (page *Sample page*)
- [x] Panel (`Panel`)
- [x] Button, icon button (`Button`, `IconButton`)
- [x] Input, field (`Input`, `Label`)
- [x] Icons (`theme/icons.ts`)

## 2. Components, one by one

- [x] Checkbox, radio button, switch (`Checkbox`, `RadioGroup`, `Switch`)
- [x] Textarea (`Textarea`), instead of the native `<textarea>`; with it the base class for behaviour
- [x] Segmented control, split button, toolbar (`SegmentedControl`, `SplitButton`, `Toolbar`)
- [x] Tag, dot, spinner, progress (`Tag`, `Dot`, `Spinner`, `ProgressBar`)
- [x] Popover, tooltip, menu (`Popover`, `Tooltip`, `Menu`); the split button gets its menu
- [x] Dialog, notification, progress overlay (`Dialog`, `Notification`, `Progress`)
- [x] `render-grid` moves in; list (`ListBox`)
- [x] Select, multi-select, list with checkboxes (`Select`, `MultiSelect`, `MultiListBox`)
- [x] Tree (`Tree`); dragging rows, for the list too
- [x] Breadcrumb, category list (`Breadcrumb`, `CategoryList`)
- [ ] What Persephone's Explorer needs of the tree besides: several selected items (Ctrl, Shift, Ctrl+A), dragging them
      together, a root that can't be closed, a second, paler label
- [x] Splitter, collapsible panels (`Splitter`, `CollapsiblePanelStack`)
- [x] Flyout: expands above the page under the mouse. For the narrow tabs of Persephone's browser page and Terminal board,
      and for toolbars with many controls
- [x] Tab list, narrow or wide: highlight, close button, sound icon, groups, moving tabs (`BrowserTabsPanel.ts` in
      Persephone; not its page tabs). Narrow, each tab is a flyout; check it there above a `<webview>`
- [x] Slider, tags input (`Slider`, `TagsInput`); choosing a colour by clicking on dots (`BrowserProfilesSection.ts` in
      Persephone)
- [x] Calendar for a day or a range, weeks that scroll without an end, date input (`DateInput`)
- [x] Dual calendar, date range input. Persephone has none of them; they are for boards
- [ ] If it is wanted: whole months to choose from
- [x] Time input, for boards too
- [x] Path input (`PathInput`), with the suggestions that the tags input has too (`Suggestions`)
- [ ] If it is wanted: paths that are loaded one folder at a time, for folders on a disk
- [x] Image viewport (`ImageViewport`)

## 3. Large parts

- [x] `av-grid` is copied and becomes `@persephone-ui/av-grid`, which uses `core`. With it `render-grid` gets its tests back
      and is changed here, and its two bugs are repaired. Its steps: [`tasks/av-grid.md`](tasks/av-grid.md)
- [ ] The old packages `av-grid` and `av-render-grid` are deprecated, when the new ones are published
- [x] Minimap (`Minimap`), a component of `advanced` for any long content, for example a report
- [x] `markdown-viewer`, for boards and Persephone. Its steps: [`tasks/markdown-viewer.md`](tasks/markdown-viewer.md)

## 4. Persephone

Its steps: [`tasks/persephone.md`](tasks/persephone.md)

- [x] The repository is public
- [x] Persephone gets the kit as a submodule
- [x] `core` is divided into `core`, `dates` and `advanced`, before Persephone uses more of it
- [x] Persephone moves over, component by component; its own `uikit` components are dropped

## 5. Boards, after Persephone

How it fits together, the rules and the details: [`tasks/boards-and-persephone.md`](tasks/boards-and-persephone.md)

- [x] The board build: files that a board copies into its folder, with their version, and a changelog
- [x] A trial in a copy of the board Agent Chat, and in VS Code with a simpler board: Excel Viewer. Both are in the repository of the boards now
- [x] Tab bar (`TabBar`), which the trial has shown to be missing
- [ ] Persephone ships the board build and copies it into boards; template and guide for agents
- [ ] The packages are published on npm

## Open questions

- **Names on npm.** The names are decided: `@persephone-ui/core`, `@persephone-ui/av-grid`. Before the first publish the
  scope has to be made on npm, and `av-render-grid` needs a name in it too.
- **Weak themes.** In Monokai the accent (`#49483e`) is hardly different from a normal button, so the main action doesn't
  stand out. Muted text has a contrast below 4.5 in Monokai (3.0), both Solarized themes (2.8, 2.5) and Quiet Light (4.1).
  These are values of Persephone's themes; the kit can't repair them well.

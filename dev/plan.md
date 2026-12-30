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

- [ ] `av-grid` is copied and becomes `@persephone-ui/av-grid`, which uses `core`. The old package `av-grid` is deprecated
      then. With it `render-grid` gets its tests back and is changed here, and its two bugs are repaired:
    - After the rows get fewer, its scrollbar jumps to the end and takes the view along, also when a scroll to another
      row was asked for. `ListBase.fitScrollbar` avoids it and goes then.
    - With `growToHeight` in a container that is lower, it is cut off and can't be scrolled. Two rules in `list.css`
      (`.avg-viewport`) avoid it and go then.
- [ ] `markdown-viewer`, with the minimap (`Minimap`), which only Persephone's markdown view uses

## 4. Boards

- [ ] One script file and one stylesheet for a board without a build
- [ ] A reference for agents, generated from the stories, and a skill or guide "build a board in the style of Persephone"

## 5. Persephone moves over

- [ ] Component by component, behind its existing `uikit` views

## Open questions

- **Names on npm.** The names are decided: `@persephone-ui/core`, `@persephone-ui/av-grid`. Before the first publish the
  scope has to be made on npm, and `av-render-grid` needs a name in it too.
- **Weak themes.** In Monokai the accent (`#49483e`) is hardly different from a normal button, so the main action doesn't
  stand out. Muted text has a contrast below 4.5 in Monokai (3.0), both Solarized themes (2.8, 2.5) and Quiet Light (4.1).
  These are values of Persephone's themes; the kit can't repair them well.

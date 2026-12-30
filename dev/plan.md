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
- [ ] Tree, breadcrumb, category list (`Tree`, `Breadcrumb`, `CategoryList`); dragging rows, for the list too
- [ ] Splitter, collapsible panels (`Splitter`, `CollapsiblePanelStack`)
- [ ] Date, path, tags, slider (`DateInput`, `PathInput`, `TagsInput`, `Slider`); choosing a colour by clicking on dots
      (`BrowserProfilesSection.ts` in Persephone)
- [ ] Image viewport, minimap (`ImageViewport`, `Minimap`): decide whether they belong here

## 3. Large parts

- [ ] `av-grid` moves in and uses `core`. It has users outside of Persephone, so this is a major version of `av-grid`
      with the same package name.
- [ ] `markdown-viewer`

## 4. Boards

- [ ] One script file and one stylesheet for a board without a build
- [ ] A reference for agents, generated from the stories, and a skill or guide "build a board in the style of Persephone"

## 5. Persephone moves over

- [ ] Component by component, behind its existing `uikit` views

## Open questions

- **Names on npm.** `@persephone-ui/core` is a working name; the scope has to be free, or the packages are named without one.
- **Weak themes.** In Monokai the accent (`#49483e`) is hardly different from a normal button, so the main action doesn't
  stand out. Muted text has a contrast below 4.5 in Monokai (3.0), both Solarized themes (2.8, 2.5) and Quiet Light (4.1).
  These are values of Persephone's themes; the kit can't repair them well.

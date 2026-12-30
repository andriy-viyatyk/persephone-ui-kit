# Status

Read this first. It says where the work stands today; keep it to one screen.

**Updated:** 2026-12-30

## In progress

Nothing. Select, multi-select and the list with checkboxes were the last step; the user has approved them.

## Waiting for the user

- A yes to start the next step.
- A bug in `av-render-grid`: after the rows get fewer, its scrollbar jumps to the end and takes the view along, also when a
  scroll to another row was asked for. `List.fitScrollbar` avoids it. To be fixed in `av-grid`, when the user agrees.
- Also in `av-render-grid`: with `growToHeight` in a container that is lower, it is cut off and can't be scrolled. Two rules in
  `list.css` avoid it (`.avg-viewport`).
- Is `@persephone-ui/core` a good package name? Asked, not answered; needed before the first publish.

## Next

Tree, breadcrumb, category list, and dragging rows: [plan](plan.md), section 2.

# Status

Read this first. It says where the work stands today; keep it to one screen.

**Updated:** 2026-12-31

## In progress

Persephone moves over: its epic is `doc/epics/EPIC-293.md` in the branch `ui-kit` of Persephone. The submodule, the button and the icon
button are done and approved. What Persephone misses goes through [`docs/principles.md`](../docs/principles.md) first.

The small controls, what lies above the page (popover, menu, tooltip, dialog, notification, progress, split button), the lists with their fields, the frame, the trees with the Explorer, the data grid, and Markdown
with its search, minimap and pictures are done and approved.
The hooks that they needed are in the changelog.

The move was reviewed (`doc/epics/EPIC-294.md` in Persephone); its repairs are being made. Done in the kit: `update` does nothing for an option that is the same; lists and trees; what lies above the page; grid, filters and dates; Markdown viewer, minimap and image viewport; trees whose page loads the items, and types for the texts; equal names, private variables and what was missing in the API, before boards get it; fixed names for tests and agents.

## Waiting for the user

- Whether `paths` of the path input should also be a function that brings one folder at a time, for real folders.
- Whether whole months to choose from (a year as twelve tiles) are wanted in the calendars.

## Next

1. Cleaning up in Persephone, then the review of the whole epic. The order is in [`tasks/persephone.md`](tasks/persephone.md).

Boards come after Persephone: [plan](plan.md), section 5.

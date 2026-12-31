# Basic and advanced components

`core` keeps the basic components, `advanced` gets what is made from them (user, 2026-12-31). The rule is in [`docs/principles.md`](../../docs/principles.md).
Approved by the user on 2026-12-31.

## What goes where

| Package | Components |
|---|---|
| `core` | all that is only a class; textarea, popover, menu, tooltip, dialog, notification, progress overlay; list, list with checkboxes, tree, select, multi-select; splitter, collapsible panels, breadcrumb, flyout |
| `advanced` | tab list, category list, path input, tags input (with `Suggestions`), number range, find bar, image viewport, minimap; later the tree with several selected items |
| `dates` | calendar, dual calendar, date input, date range input, time input (with `MaskedInput`) |

- No component that stays in `core` uses one that leaves: checked with the imports.
- `dates` is a package of its own because it is the largest part of `core`, about 3,300 lines, and belongs together.
- `av-grid` uses the dual calendar, the date range input and the number range in its filters, so it needs all three packages.
- A board copies two files more when it uses the grid. A page without dates and advanced components gets a smaller `core.js`.

## When

Before the small controls of Persephone. Nobody imports these components yet: Persephone has only `core.css`, no board has the kit, and nothing is published.

## What it takes

1. `core` exports what the others need: base classes and helpers that are imported by path today. Each becomes public, so look at its name and form first.
2. Move the sources with stories and tests; packages, stylesheets, `vite.aliases.ts`, `paths`, storybook groups.
3. `build:board` with the new files; pages for agents, with an index for each package and links between them.
4. Changelog, **Breaking**: the imports.
5. Persephone: the names in its `tsconfig.json`; the stylesheets when the first component is used.

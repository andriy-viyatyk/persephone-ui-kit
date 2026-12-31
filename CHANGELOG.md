# Changelog

What changes for who uses the kit: a board, a page, Persephone. Newest first, by date, because a board copies the files of a commit: `VERSION.txt` beside them has its date.
**Breaking** is what a page has to be changed for when it updates; the entry says how. How the kit works inside, and its development, isn't here but in [`dev/log.md`](dev/log.md).

## 2026-12-31

- **Breaking**: `core` is divided. Load the stylesheet of a new package after `core.css`, and change the imports:
  - `@persephone-ui/dates`, `dates.css`: `Calendar`, `DualCalendar`, `DateInput`, `DateRangeInput`, `TimeInput`, `dateDefaults` and all functions for dates and times.
  - `@persephone-ui/advanced`, `advanced.css`: `TabList`, `CategoryList`, `isInCategory`, `PathInput`, `TagsInput`, `NumberRange`, `FindBar`, `ImageViewport`, `Minimap`, `calculate`.
  - The grid needs both, with their stylesheets.
  - Their texts moved from `texts` to `dateTexts` and `advancedTexts`. In `texts` stay the words that several use: `close`, `clear`, `more`, `loading`, `nothingFound`, `from`, `to`, `range`.
- `SegmentedControl`: the segmented control for a page that makes it by script.
- `core` exports what a component of your own needs to behave like those of the kit: [`extending.md`](packages/core/docs/extending.md).

- The files for boards, one or two for each package, to copy into a board. How: [`packages/core/docs/board.md`](packages/core/docs/board.md).

- `SegmentedControl`: new `items` no longer move the focus from the chosen segment to the first one.
- Input in a box: a text that is at an end of the box has the same distance from the edge as in an input without a box, and in a row that is as wide as its content the box has the width of an input instead of none.
- Icon button: `data-tone` colours the icon for a state, with the new tone `accent`.

This is the first version that can be copied. Changes before it aren't listed.

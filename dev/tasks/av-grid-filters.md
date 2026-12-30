# The data grid, step 3: extended filters

Part of [`av-grid.md`](av-grid.md). The user approved the plan on 2026-12-30; the calculator for numbers is their wish.

## What the user gets

The popover of every column begins with a line that says what the filter does. A click on it offers the other conditions.
Whoever only wants to tick values does the same as today.

```text
┌──────────────────────────────┐   ┌──────────────────────────────┐   ┌───────────────────────────────────────┐
│ Status  is any of ▾          │   │ Name  doesn't contain ▾      │   │ Created  is in the range ▾            │
│ ┌──────────────────────────┐ │   │ ┌──────────────────────────┐ │   │ [2026-03-01 – 2026-03-31           ×] │
│ │ Search or paste values   │ │   │ │ draft                  × │ │   │ [From | To | Range]                   │
│ └──────────────────────────┘ │   │ └──────────────────────────┘ │   │  ‹ March 2026       April 2026 ›      │
│ ☐ Select all             5   │   │ ☑ Also rows without a value  │   │  …                  …                 │
│ ☑ Open                 120   │   │                              │   │ Last 7 days · This month · Last month │
│ ☑ Waiting               31   │   │             [Clear] [Apply]  │   │ ☐ Also rows without a value           │
│ ☐ Done                 902   │   └──────────────────────────────┘   │                      [Clear] [Apply]  │
│             [Clear] [Apply]  │                                      └───────────────────────────────────────┘
└──────────────────────────────┘
```

| Column | Conditions, with a line between the groups |
|---|---|
| any | is any of, is none of · contains, doesn't contain, contains any of, doesn't contain any of, starts with, equals · is empty, is not empty |
| numbers | is any of, is none of · is in the range, is outside the range · is empty, is not empty |
| dates | is in the range, is outside the range · is any of, is none of · is empty, is not empty |
| yes / no | is any of · is empty, is not empty |

- **The user chooses the kind of filter, not the column.** Today a column has either the list or the text filter, and in
  Persephone one has to open "Edit columns" to change that. Now `filterType` only says what a filter opens with.
- **Changing the condition keeps what was entered** where it means the same: ticked values between "is any of" and "is
  none of", a text between all conditions with one text, and as the first line of several texts.
- **The list** also takes a column pasted from Excel. Values that no row has now stay in it, at the top. "is empty" finds
  `null`, `undefined`, an empty text and spaces; the list keeps them apart as today, because that matters in a JSON file.
- **Texts:** "contains" finds all words in any order, as the search of the grid does. "contains any of" has one text per line.
- **Numbers:** a switch From, To, Range as in the dual calendar; one or two fields; and a small calculator below them, so that
  a range can be entered with the mouse alone. Its buttons write into the field that was used last: digits, the point, +, −, ×,
  ÷, =, delete one, clear. The same can be typed, `1200*1.2`; "=", Enter and leaving the field work it out. The smallest and the
  largest number of the column stand in the empty fields in grey.
- **Dates:** the kit's range field and dual calendar, with one end or both, and buttons for periods: last 7 days, last 30
  days, this month, last month, this year, next 30 days. The filter remembers "Last month", not its days.
- **"Also rows without a value"** is shown when the column has such rows.
- **Keyboard:** the focus is in the field at once. Enter applies a text, a number or a date; in the list it ticks the
  highlighted value, and Ctrl+Enter applies. Escape closes.
- **The filter bar** has the kit's tags: `Status: Open, Waiting +2`, `Name: doesn't contain "draft"`, `Created: Last month`,
  `Size: from 100`; at the end "Clear all". The tooltip has all values.

## What a page writes and reads

One form for all kinds, `{ columnKey, value }`:

| `value.op` | With |
|---|---|
| `in`, `notIn` | `values`, each `{ value, label }` |
| `contains`, `notContains`, `startsWith`, `equals` | `text` |
| `containsAny`, `notContainsAny` | `texts` |
| `range`, `notRange` | `from`, `to`; one may be `null`. Both ends belong to it. Dates are texts such as "2026-03-11", with `period: "last-month"` when the user chose one |
| `blank`, `notBlank` | |

`empty: true` or `false` says whether rows without a value count too. Without it the conditions with "not" keep them and the
others don't. `in` and `notIn` don't have it: there it is a value of the list.

- **Everything written today still works:** `["open", "closed"]` is `in`, `"smith"` is `contains`, `{ op, text }` stays as it
  is. So filters saved in the browser, and those that Persephone saves with a file, open as before.
- **What a page reads changes for the list:** `getFilters()` and `onFiltersChange` give `{ op: "in", values: [...] }` and no
  longer an array. That concerns the two boards whose agent commands read filters, Excel viewer and SQLite viewer, when
  they move over. The migration guide says it.
- Column option `filterOps: ["in", "notIn"]`: only these conditions, the first one is the default. For a server that doesn't
  know all of them. It replaces `textFilterOps`; whoever writes that gets a message that says so. A filter with another
  condition, from code or the storage, still works and opens.
- Column option `filterPresets`: ready values. Rows above a list, `{ label, values }`, which apply with one click, such as "My
  projects"; or periods of its own for dates, `{ id, label, value }`.
- `onGetOptions` may also give `{ options, more: true }`: the list then says that these are not all values.
- `filterType` also knows `"number"` and `"date"`. A column whose `displayFormat` is `date` or `dateTime` has `"date"` by itself.
- A filter of the page's own (`filter`) stays as it is. Its popover gets the kit's margins and buttons.

What the owner of `av-grid` decided stays: a filter outlives its column, text conditions look at the text on the screen, and
a wrong filter from the page throws while one from the storage is dropped with a warning.

## How it is built

| File | Does |
|---|---|
| `filterOps.ts` | the table of the conditions: what each needs, which kinds of column offer it, its text. Replaces `textFilterOps.ts` |
| `filterCondition.ts` | reads every written form into the full one, tests a row, writes the text of a tag. No page needed, because `filterRows` uses it |
| `filterPeriods.ts` | the periods, computed from the day of today |
| `view/FilterPopover.ts` | opens the kit's `Popover`, for a condition or for a filter of the page's own |
| `view/ConditionFilter.ts`, `view/filterParts.ts` | the line with the condition, and one part for each kind of value |
| `view/FilterBar.ts` | the tags |
| in part 2: the number fields with the calculator | a component of `core`, because a board can use it too; the arithmetic is a file of its own, without `eval` |

- From `core`: `Popover`, `Menu`, `MultiList`, `Textarea`, `DateRangeInput`'s field and `DualCalendar`, input, button, tag. If one of them
  lacks something, it gets it there and in its story.
- Deleted: `view/Popover.ts`, `view/VirtualList.ts`, `view/Button.ts`, `OptionsFilterContent.ts`, `TextFilterContent.ts`,
  `oldFilters.css`. With them the options `offset`, `size` and `onResize` of `showFilterPopover`; nothing uses them.
- Texts go into `gridTexts`. The form in the storage gets version 3; versions 1 and 2 are still read.
- A condition is prepared once for each pass, not for each row, as now.

## Two parts, each shown to the user

1. [x] **Conditions, list, texts, filter bar.** The new form with its tests; the popover with list and texts; the bar; the
       old parts are deleted, except what dates and numbers still need.
2. [x] **Numbers, dates, periods, `filterPresets`, `more`.** With an example in the storybook in which a "server" filters.

## Tests

- A table of condition × value × `empty` for the test of a row, also for cells with several values (`filterValues`).
- Every condition that can be stored opens in the popover and comes back unchanged.
- Every form of 2.16.1, written by a page or stored in version 1 or 2, finds the same rows as before. The one exception is
  "contains" with several words.
- The periods at the ends of months and years, and on February 29.
- In Edge, in the three themes: mouse, keyboard alone, pasting from Excel, in a dialog, in a low window.
- 100,000 rows: each condition compared with the old list and text filter.

## Decided by the user

- A column with numbers opens with the list, as today; `filterType: "number"` opens with the range.
- "Contains" finds all words in any order.
- A range of numbers is entered with a calculator or typed, not chosen from a grid of round numbers.

## Progress

- **Part 1** is approved.
  - The popover says how many rows have a value, unless each value is there once.
  - A value that nothing is found for can be added with a button or Enter, so a filter can have it before a row does. Not for
    dates and yes / no; in a column of numbers only a number.
  - `type` of a filter is only there for a filter of the page's own. `"options"` and `"text"` are still accepted.
  - `Anchor` of `core` can be a function, for an element that is used for something else later.
  - `Popover`, `VirtualList`, the buttons, and the contents of the filters are no longer exported by the grid.
  - `filterRows` and `AVGridError` have files of their own.
  - Tested: unit tests of engine and grid; in Edge 21 steps with mouse and keyboard in Persephone and Persephone Light, pictures
    in Monokai too, and the checks of step 2 again. With 100,000 rows a filter takes at most 0.6 ms longer than in the old grid;
    "contains any of" with 20 texts takes 26 ms, and opening a list of 100,000 values 70 ms.
- **Part 2** is approved.
  - `core` has `NumberRange` with `calculate`. A digit begins a new number after a result or a click into a field, a sign goes on with it.
  - The first Enter works a sum out, the second one applies. While a range is wrong, "Apply" is off.
  - A period only selects its days in the calendar, and its button is switched on; the user applies it.
  - The periods stand in one line, and those without room in the menu of "…" (`PresetRow.ts` in `core`, for all calendars). When the chosen
    one is in there, "…" is switched on.
  - The date field can be used without its dropdown (`dropdown: false`), and tells what is typed (`onInput`).
  - A list that isn't complete (`more`) doesn't offer "Select all".
  - The periods and presets are in `filterPresets.ts`, not in `filterPeriods.ts`.
  - With `filterType: "options"` a column with dates opens with the list, as in 2.16.1.
  - Tested: 2,092 unit tests; in Edge 39 steps with mouse and keyboard, and the older checks of filters, grid, calendars and date fields again;
    pictures in the three themes. With 100,000 rows a range takes 2 to 4 ms, 16 ms for texts with a time.

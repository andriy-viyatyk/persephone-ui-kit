---
title: "Dates and times"
summary: "Fields and calendars for dates, ranges of dates and times, and functions for dates as texts."
---

# Dates and times: `@persephone-ui/dates`

```js
import "@persephone-ui/core/core.css";
import "@persephone-ui/dates/dates.css";
import { DateInput } from "@persephone-ui/dates";

const start = new DateInput({ label: "Start", value: "2026-03-11", onChange: (value) => console.log(value) });
element.append(start.mount());
```

They work like all components of the kit; read [its index](../../core/docs/index.md) first. In a board, or a page without a build: [the files to copy](../../core/docs/board.md).

## Components

<!-- The list is made from the storybook: `npm run docs`. -->
<!-- components -->
- [Date input](components/date-input.md): A field for a date: the user types it, or chooses it from a calendar below the field.
- [Date range input](components/date-range-input.md): A field for a range of dates: the user types both, or chooses them from two months below the field.
- [Time input](components/time-input.md): A field for a time of day: the user types it, or chooses hour and minute below the field.
- [Calendar](components/calendar.md): One month that is always in view, of which the user selects a day or a range: a journal, a log, a plan.
- [Dual calendar](components/dual-calendar.md): Two months for one range, which can go from one to the other: a period of a report, a stay, a sprint.
<!-- /components -->

## Dates are texts

A date is a text, `"2026-03-11"`, and a time `"14:30"`: no `Date`, so no time zone. They are compared with `<` and `>`. All components take and give these.

```js
dateDefaults.format = "dd.MM.yyyy"; // once for the page, before the first component; also hours24, weekStart, locale, today
formatDate("2026-03-11"); // "11.03.2026"
parseDate("11.3.26"); // "2026-03-11", or null
addDays(today(), -7);
```

| | |
|---|---|
| `today()`, `toDateString(date)`, `toTimeString(date)` | From the clock, or from a `Date`, as this computer has it |
| `addDays(date, days)`, `addMonths(date, months)` | A month after January 31 is the last day of February |
| `weekdayOf(date)` | 0 is Sunday |
| `isDate(value)`, `isTime(value)` | Whether it is such a text |
| `formatDate(date, format?)`, `parseDate(text, format?)` | |
| `formatRange({ from, to }, format?)`, `parseRange(text, format?)` | Between the days stands `RANGE_SIGN` |
| `formatTime(time, hours24?)`, `parseTime(text, hours24?)` | |

`dateDefaults`: `format` is `"yyyy-MM-dd"`, `hours24` is `true`, `weekStart` is `1` for Monday, `locale` is the language of the months, `today` replaces the clock, for a test.

## Another language

`dateDefaults.locale` for the names of the months, `dateTexts` for the texts of these components, and `from`, `to`, `range`, `more` in [`texts`](../../core/docs/helpers.md#the-texts-of-the-kit) of the core:

```js
dateDefaults.locale = "uk";
Object.assign(dateTexts, { month: "Місяць", year: "Рік", chooseDate: "Виберіть дату" });
```

All of them have the type `DateTexts`, see there.

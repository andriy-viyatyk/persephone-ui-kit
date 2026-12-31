---
title: "Helpers"
summary: "Functions of core without a look: dates and times as texts, sums, CSV, the texts of the kit, and the base class for your own component."
---

# Helpers

All of them are exports of `@persephone-ui/core`.

## Dates and times

A date is a text, `"2026-03-11"`, and a time `"14:30"`: no `Date`, so no time zone. They are compared with `<` and `>`. All components with dates take and give these.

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

## Numbers

`calculate("1200*1.2")` gives `1440`, and `undefined` when it isn't finished. The fields for a range of numbers use it.

## CSV

```js
toCsv([["Station", "Level"], ["North pier", 4.2]]); // "Station,Level\nNorth pier,4.2\n"
parseCsv('Station,Note\nNorth pier,"new, closed"'); // [["Station", "Note"], ["North pier", "new, closed"]]
toCsv([["North pier", "4,2"]], { delimiter: "\t" }); // "North pier\t4,2\n"
```

- For the clipboard take tabs: Excel and the grid divide a pasted text at tabs, not at commas.
- `toCsv` puts quotes where they are needed. No value is an empty cell, a `Date` is written as ISO, an object as JSON.
- `parseCsv` gives texts only, and leaves empty lines out; with `keepEmptyLines` each is a row with one empty cell.
- What the grid shows, as CSV: `rowsToCsvText`, see [selection](../../av-grid/docs/selection.md).

## The texts of the kit

The few texts that components bring themselves, such as “Cancel” or “Nothing found”, are in `texts`. Replace them before the first component, for another language:

```js
Object.assign(texts, { cancel: "Скасувати", search: "Пошук", nothingFound: "Нічого не знайдено" });
```

Those of the grid are in `gridTexts` of `@persephone-ui/av-grid`.

## A component of your own

Extend `View`: it has `root`, `mount`, `update` and `dispose` like all others.

```js
class Counter extends View {
    constructor(props = {}) {
        super(document.createElement("button"), props);
    }

    onMount() {
        this.root.className = "pk-button";
        this.listen(this.root, "click", () => this.update({ count: (this.props.count ?? 0) + 1 })); // ends with dispose
        const timer = setInterval(() => {}, 1000);
        this.own(() => clearInterval(timer)); // so does this
        this.onUpdate();
    }

    onUpdate() {
        this.root.textContent = `Clicked ${this.props.count ?? 0} times`;
    }
}
element.append(new Counter({ count: 3 }).mount());
```

Use only `--pk-*` variables in its CSS, and classes with a prefix of your own, not `pk-`.

`widestRow(items, hasCheckbox?)` is an invisible element as wide as the longest item: put it above a list in a [Popover](components/popover.md), so that the popover is wide enough.

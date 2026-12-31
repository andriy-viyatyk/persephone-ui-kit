---
title: "Helpers"
summary: "CSV, and the texts of the kit for another language. For dates and sums, see the packages that have them."
---

# Helpers

Exports of `@persephone-ui/core`. Functions for dates and times are in [dates](../../dates/docs/index.md#dates-are-texts), sums in [advanced](../../advanced/docs/index.md#sums), and what your own
components need in [extending.md](extending.md).

## CSV

```js
toCsv([["Station", "Level"], ["North pier", 4.2]]); // "Station,Level\nNorth pier,4.2\n"
parseCsv('Station,Note\nNorth pier,"new, closed"'); // [["Station", "Note"], ["North pier", "new, closed"]]
toCsv([["North pier", "4,2"]], { delimiter: "\t" }); // "North pier\t4,2\n"
```

- For the clipboard take tabs: Excel and the grid divide a pasted text at tabs, not at commas.
- `toCsv` puts quotes where they are needed. No value, and an invalid number or date, is an empty cell; a `Date` is written as ISO, an object as JSON.
- `parseCsv` gives texts only, takes no notice of a byte order mark at the beginning, and leaves empty lines out; with `keepEmptyLines` each is a row with one empty cell.
- What the grid shows, as CSV: `rowsToCsvText`, see [selection](../../av-grid/docs/selection.md).

## The texts of the kit

The few texts that components bring themselves, such as “Cancel” or “Nothing found”, are in `texts`. Replace them before the first component, for another language:

```js
Object.assign(texts, { cancel: "Скасувати", search: "Пошук", nothingFound: "Нічого не знайдено" });
```

The other packages have their own besides: `dateTexts`, `advancedTexts`, `gridTexts`, `markdownTexts`.

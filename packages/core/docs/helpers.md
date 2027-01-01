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

The few texts that components bring themselves, such as “Cancel” or “Nothing found”, are in `texts`. Replace them for another language, before the first component:

```js
Object.assign(texts, { cancel: "Скасувати", search: "Пошук", nothingFound: "Нічого не знайдено" });
```

Every package has its own, and a type for all of them. What isn't replaced stays English. [texts.md](texts.md) has all names and English texts, and where each is shown.

| Texts | Type | Package |
|---|---|---|
| `texts` | `Texts` | `core`. The others use some of these too |
| `dateTexts` | `DateTexts` | `dates`, and `dateDefaults.locale` for the names of the months |
| `advancedTexts` | `AdvancedTexts` | `advanced` |
| `gridTexts` | `GridTexts` | `av-grid`. Where a number is in a text it is a function |
| `markdownTexts` | `MarkdownTexts` | `markdown-viewer` |

In TypeScript write all of them with the type. Then the compiler names a text that is missing, also one that an update of the kit has brought:

```ts
const ukrainian: DateTexts = { month: "Місяць", year: "Рік", /* … all others */ };
Object.assign(dateTexts, ukrainian);
```

- In JavaScript nobody names a missing text: compare your names with `Object.keys(texts)`. `gridTexts.filterOps` and `gridTexts.filterPeriods` are objects with texts of their own.
- `{count}` and the like in a text are replaced by the component, so keep them.
- Texts of components that you don't use may be left out by name: `Omit<DateTexts, "hour" | "minute">`.
- The user may change the language while the page runs: replace the texts, then dispose the components and make them again, as for your own labels. What is shown already keeps its
  texts. To go back to English, keep them before the first change: `const english = { ...texts }`.

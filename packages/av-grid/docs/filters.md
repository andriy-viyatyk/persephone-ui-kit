---
title: "Filters of the grid"
summary: "The conditions and how they are written, what each column offers, ready values, the filter bar, storing them, a filter of your own."
---

# Filters

Every column has a funnel in its header without any option. A filter is `{ columnKey, value }`, and `value` is a condition:

```js
grid.setFilters([
    { columnKey: "state", value: { op: "in", values: ["open", "waiting"] } },
    { columnKey: "hours", value: { op: "range", from: 5, to: null } },
]);
grid.applyFilter({ columnKey: "title", value: { op: "contains", text: "menu slow" } }); // only this column
grid.removeFilter("title");
grid.getFilters(); // the full form; also what onFiltersChange gets
grid.clearFilters();
```

| `op` | With | A row passes when |
|---|---|---|
| `in`, `notIn` | `values` | its value is one of them, or none |
| `contains`, `notContains` | `text` | all words are in the cell, in any order; or not all |
| `containsAny`, `notContainsAny` | `texts` | the words of at least one text are in it; or of none |
| `startsWith`, `equals` | `text` | |
| `range`, `notRange` | `from`, `to` | number or day, with both ends; one of them may be `null` |
| `blank`, `notBlank` | | the cell shows nothing, or something |

- Short forms when you write one: `["open"]` is `in`, `"menu"` is `contains`, `{ from, to }` is `range`. An empty value removes the filter.
- `getFilters()` gives `in` and `notIn` with `values: [{ value, label }]`.
- Days are texts, `"2026-03-11"`. With `period: "last-month"` in place of the ends the days are worked out again each time.
- A cell is on the day that it shows: a text such as `2026-03-11T22:30:00Z` on March 11. A `Date`, a number, and a column with a `displayFormat` or
  `formatValue` go by the time zone of the browser. So a `Date` at midnight UTC, as readers of Excel files give a day, is the day before west of Greenwich: make it
  a text, `date.toISOString().slice(0, 10)`.
- `empty: true` or `false` says whether rows without a value pass, when it differs from what the condition does: those with "not" keep them.
- Conditions with a text look at what the cell shows; small and large letters are the same.

`onFiltersChange: (filters) => …` hears every change. What `getFilters()` gives can be given back to `setFilters`, and setting what is there already
does nothing. So a control of your own, such as a list beside the grid, is kept in step like this:

```js
const states = new List({
    label: "State",
    items: [{ value: "", label: "All" }, { value: "open", label: "open" }, { value: "closed", label: "closed" }],
    value: "",
    onChange: (state) => grid.applyFilter({ columnKey: "state", value: state ? [state] : undefined }),
});
grid.update({
    onFiltersChange: (filters) => {
        const chosen = filters.find((filter) => filter.columnKey === "state")?.value;
        const isOne = chosen?.op === "in" && chosen.values.length === 1;
        states.update({ value: isOne ? chosen.values[0].value : chosen ? null : "" }); // null: another filter, set in the grid
    },
});
```

 `disableFiltering: true` removes all funnels, `filterType: null` that of one column.

## What a column offers

The user can change the condition in the popover. The column says with which one it opens:

| `filterType` | Opens with | By itself for |
|---|---|---|
| `"options"` | the list of its values, with a search | all others, also numbers |
| `"text"` | a text | |
| `"number"` | a range, with a calculator | |
| `"date"` | a range of days in two months, and periods such as "Last month" | `displayFormat: "date"`, `"dateTime"` |

```js
AVGrid.create(element, {
    rows,
    columns: [
        { key: "title", name: "Title", filterType: "text" }, // many different values
        { key: "hours", name: "Hours", dataType: "number", filterType: "number" },
        { key: "state", name: "State", filterPresets: [{ label: "Not finished", icon: "star", values: ["open", "waiting"] }] },
        { key: "tags", name: "Tags", formatValue: (column, row) => row.tags.join(", "), filterValues: (row) => row.tags },
        {
            key: "created",
            name: "Created",
            displayFormat: "date",
            filterPresets: [{ id: "today", label: "Today", value: ({ today }) => ({ from: today, to: today }) }],
        },
    ],
});
```

Which conditions the user can choose goes by what the column has, `filterType` first and then `dataType` and `displayFormat`:

| A column with | Offers |
|---|---|
| `filterType` or `dataType: "number"` | the list, a range, empty or not |
| `filterType: "date"`, `displayFormat: "date"`, `"dateTime"` | a range of days, the list, empty or not |
| `dataType: "boolean"` | the list, empty or not |
| anything else, also numbers in the rows without `dataType` | the list, all conditions with a text, empty or not; no range |

- `filterPresets`: rows above the list, `{ label, values, icon? }`, which one click applies; or periods below the calendar, `{ id, label, value }`, in place
  of the built-in ones. `[]` leaves those out. A function is asked each time.
- `filterValues(row)`: the values of a cell that has several. A row passes when one of them is chosen.
- `filterOps: ["in", "notIn"]`: only these conditions, for a server that doesn't know all.

## The filter bar

`filterBar: true` shows the filters as tags above the grid, as soon as there is one. A click on a tag opens it. Somewhere else on the page:

```js
const bar = AVGrid.createFilterBar(toolbar, { grid, pinned: ["state", "owner"] });
bar.setPinned(["state"]);
bar.dispose(); // yours, not the grid's
```

`pinned` columns are always there, also without a filter; take it for the two or three that everybody uses. `clearButton: false` leaves out "Clear all", and
`columnsButton: true` adds the list of columns. For the bar of the grid they are an object: `filterBar: { pinned: ["state"] }`; it has to be there in
`create()`, not only later.

`filterLabel: (filter, column, text) => string | undefined` changes the text of a tag. For a bar drawn by you: `grid.describeFilter(filter)` gives
`{ name, values, title }`, and `await grid.showFilterPopover("state", { anchor: button })` opens a filter at your button.

## Remember them

`persistFilters: { name: "tickets" }` keeps them in the browser, under `Filters-tickets`. They come before the option `filters`, which is then only for the first
visit. `storage: sessionStorage` or your own `{ getItem, setItem, removeItem }`.

## A filter of your own

First look whether `filterType`, `filterPresets` or `filterValues` is enough. Otherwise `filter` of the column:

```js
const lengthFilter = {
    name: "length",
    create: ({ value, apply }) => {
        const label = document.createElement("label");
        label.className = "pk-field";
        label.innerHTML = `<span class="pk-field-label">Longest title</span><input class="pk-input" type="number" min="1">`;
        const input = label.querySelector("input");
        input.value = value?.max ?? "";
        input.onkeydown = (event) => event.key === "Enter" && apply(read());
        const read = () => (input.value ? { max: Number(input.value) } : undefined); // undefined: no filter
        return { element: label, getValue: read };
    },
    label: ({ max }) => `up to ${max} characters`, // in the filter bar
    match: ({ max }, row, column) => row[column.key].length <= max, // for every row: keep it short
};
AVGrid.create(element, { rows, columns: [{ key: "title", name: "Title", filter: lengthFilter }], filters: [{ columnKey: "title", value: { max: 20 } }] });
```

The grid draws the popover, "Apply" and "Clear". The value has to survive JSON when it is stored; otherwise add `serialize` and `deserialize`.

---
title: "A server filters and sorts"
summary: "externalFilter, externalSort and onGetOptions: the grid keeps its whole interface, and the page loads the rows."
---

# A server filters and sorts

```js
let last;
const grid = AVGrid.create(element, {
    rows: [],
    columns: [
        { key: "title", name: "Title", filterType: "text", filterOps: ["contains", "startsWith"] },
        { key: "state", name: "State", filterOps: ["in", "notIn"] },
        { key: "created", name: "Created", displayFormat: "date", filterOps: ["range"] },
    ],
    filterBar: true,
    externalFilter: true, // the grid tests no row
    externalSort: true, // and doesn't order them
    onFiltersChange: load,
    onSortChange: load,
    onGetOptions: async (columns, filters, columnKey, search) => {
        const { values, hasMore } = await ask(`/tickets/values/${columnKey}`, { filters, search });
        return { options: values.map((value) => ({ value, label: String(value) })), more: hasMore };
    },
});

async function load() {
    const request = (last = ask("/tickets", { filters: grid.getFilters(), sort: grid.getSort() }));
    const { rows } = await request;
    if (request === last) grid.setRows(rows); // otherwise a newer one is on its way
}
load();
```

- **`filterOps` for every column**: only the conditions that the server knows. What they send is in [filters.md](filters.md); days are
  `"2026-03-11"`, a `period` can be ignored, because `from` and `to` are there too.
- **`onGetOptions` is needed**, because the grid knows only the rows that are loaded. `filters` are those of the other columns, `search` is what the user types. `more: true`
  says that there are other values. An option may have a `count`. Without a list, `filterOps: ["contains"]`, it isn't asked.
- `searchString` still searches only the loaded rows. When the server searches, give its words to `highlightString`.
- Both can be used alone: one may filter on the server and sort here.
- A filter of your own needs no `match`.

## More rows at the end

`extraElement` with a button is the simplest. By scrolling:

```js
let isLoading = false;
grid.setOptions({
    onScrollChange: async () => {
        const { viewport, rowCount } = grid.getState();
        if (isLoading || viewport.lastRow < rowCount - 20) return;
        isLoading = true;
        const { rows: next } = await ask("/tickets", { after: grid.getRows().at(-1)?.id });
        grid.setRows([...grid.getRows(), ...next]);
        isLoading = next.length === 0; // nothing more: never again
    },
});
```

While the first rows are loading, use `showProgress` with `over`, or a `.pk-spinner` in the header of the panel.

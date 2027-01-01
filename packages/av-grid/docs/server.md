---
title: "A server filters and sorts"
summary: "externalFilter, externalSort and onGetOptions: the grid keeps its whole interface, and the page loads the rows."
---

# A server filters and sorts

```js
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
    onFiltersChange: () => load(),
    onSortChange: () => load(),
    onScrollChange: () => {
        const { viewport, rowCount } = grid.getState();
        if (viewport.lastRow > rowCount - 20) loadMore();
    },
    onGetOptions: async (columns, filters, columnKey, search) => {
        const { values, hasMore } = await ask(`/tickets/values/${columnKey}`, { filters, search });
        return { options: values.map((value) => ({ value, label: String(value) })), more: hasMore };
    },
});

let current; // the rows that belong to the present filters and order

function load() {
    current = { rows: [], isLoading: false, isComplete: false };
    return loadMore();
}

async function loadMore() {
    const mine = current;
    if (mine.isLoading || mine.isComplete) return;
    mine.isLoading = true;
    try {
        const { rows, hasMore } = await ask("/tickets", { filters: grid.getFilters(), sort: grid.getSort(), after: mine.rows.at(-1)?.id });
        if (mine !== current) return; // the user has changed something meanwhile, and a newer answer is on its way
        mine.rows = [...mine.rows, ...rows];
        mine.isComplete = !hasMore;
        grid.setRows(mine.rows);
    } catch (error) {
        if (mine === current) notify(`The tickets couldn't be loaded: ${error.message}`, { tone: "danger" });
    } finally {
        mine.isLoading = false;
    }
}
load();
```

- **Each request has the filters and the order**, also that for more rows. Otherwise rows of two filters stand below each other.
- The server sends more rows at once than are in view, or nobody can scroll to the next ones. When it sends all of them, leave out `onScrollChange` and `after`.
- **`filterOps` for every column**: only the conditions that the server knows. What they send is in [filters.md](filters.md); days are
  `"2026-03-11"`, a `period` can be ignored, because `from` and `to` are there too.
- **`onGetOptions` is needed**, because the grid knows only the rows that are loaded. `filters` are those of the other columns, `search` is what the user types. `more: true`
  says that there are other values. An option may have a `count`. Without a list, `filterOps: ["contains"]`, it isn't asked.
- `searchString` still searches only the loaded rows. When the server searches, give its words to `highlightString`.
- Both can be used alone: one may filter on the server and sort here.
- A filter of your own needs no `match`.

While the first rows are loading, use `showProgress` with `over`, or a `.pk-spinner` in the header of the panel.

---
title: "Editing in the grid"
summary: "Edit cells, choices, own editors, checking values, adding and deleting rows and columns, saving."
---

# Editing

```js
AVGrid.create(element, {
    rows,
    editable: true,
    columns: [
        { key: "id", name: "#", readonly: true },
        { key: "title", name: "Title", width: 260 },
        { key: "state", name: "State", options: ["open", "waiting", "closed"] },
        { key: "owner", name: "Owner", options: ["Ada", "Alan"], freeText: true },
        { key: "hours", name: "Hours", dataType: "number" },
        { key: "isUrgent", name: "Urgent", dataType: "boolean" },
    ],
    onDataChange: (change) => save(change),
});
```

**The grid writes into your row objects.** You only save. The user opens a cell with a second click, a double click, Enter, F2 or by typing; Enter, Tab
or a click somewhere else writes, Escape doesn't. A boolean changes with a click on its box or Space, and Delete empties all selected cells.

## Save: `onDataChange`

Comes once per action, after it: a paste of 1,000 cells is one event.

```ts
interface DataChangeEvent<R> {
    reason: "edit" | "paste" | "cut" | "clear" | "addRows" | "deleteRows" | "addColumns" | "deleteColumns";
    source: "user" | "api"; // "api": your own call, such as grid.addRows()
    edits: { value; previousValue; row: R; column; columnKey: string; rowKey: string; rowIndex: number; colIndex: number }[];
    addedRows: R[];
    deletedRows: R[];
    addedColumns: Column<R>[];
    deletedColumns: Column<R>[];
}
```

`setRows`, `setColumns` and `setOptions` don't cause it, so nothing goes in circles.

## Refuse: `onEdit` and `validate`

- `validate(column, row, value)` of a column: returns the value to write, or `undefined` to refuse. What is typed or pasted is a **text**, and `undefined`
  is the Delete key. Without it a number column makes a number of it, and **`0` of a text that is no number, or empty**; Delete writes `null`.
- `onEdit(edit)`: before each cell is written. `false` refuses it.
- `onInvalidEdit({ value, row, column, reason })`: something wasn't written, typed or pasted: tell the user. `value` is what they entered.

```js
AVGrid.create(element, {
    rows,
    editable: true,
    columns: [
        {
            key: "hours",
            name: "Hours",
            dataType: "number",
            validate: (column, row, value) => {
                if (value === undefined || value === "") return null; // emptied
                const hours = Number(value);
                return hours >= 0 && hours <= 40 ? hours : undefined;
            },
        },
    ],
    onEdit: ({ row }) => row.state !== "closed",
    onInvalidEdit: ({ value }) => notify(`“${value}” isn't between 0 and 40`, { tone: "warning" }),
});
```

When your rows are immutable, write yourself: in `onEdit` call `grid.setRows(newRows)` and return `false`.

## Choices: `options`

An array, a function, or a function that returns a promise. The user types in the cell and the list below it gets shorter. Only an option is
accepted; with `freeText: true` any text, and the options are suggestions. `options` are plain values, and what is shown is `String(value)`.

## Your own editor

For what the grid doesn't have, such as a date. Take a component of the kit:

```js
AVGrid.create(element, {
    rows,
    editable: true,
    columns: [
        { key: "title", name: "Title" },
        {
            key: "created",
            name: "Created",
            width: 150,
            formatValue: (column, row) => formatDate(row.created), // as in the field; displayFormat uses the format of the computer
            filterType: "date",
            editor: (edit) => {
                const input = new DateInput({
                    label: "Created",
                    size: "small",
                    value: isDate(edit.value) ? edit.value : null, // after typing on the cell it is that letter
                    onChange: (date) => {
                        edit.setValue(date);
                        edit.commit();
                    },
                });
                return { element: input.mount(), focus: () => input.focus(), destroy: () => input.dispose() };
            },
        },
    ],
});
```

- `edit` has `value`, `row`, `column`, `rowKey`, `openedBy`, `setValue(value)`, `commit()`, `cancel()`. `setValue` alone writes nothing. What is committed goes through `validate` and `onEdit`, as typed text does.
- Escape and Tab work by themselves.
- A plain `<input class="pk-input">` may commit on `blur`. An editor that opens something, such as a calendar, must not, because opening it takes the focus.
- `focus` and `destroy` can be left out: return just the element then.

## Add and delete

```js
const grid = AVGrid.create(element, {
    rows,
    columns,
    editable: true,
    canAddRows: true, // the button "Add row", Ctrl+Insert, Arrow down on the last row, a long paste
    canDeleteRows: true, // Ctrl+Delete, and the context menu
    newRow: (index) => ({ id: 1000 + index, title: "", owner: null, state: "open", hours: 0, isUrgent: false, tags: [] }),
    rowNoun: "ticket", // "Add ticket", "Delete 3 tickets"
    onDeleteRows: ({ rows }) => rows.every((row) => row.state !== "closed"), // false: nothing is deleted
});
grid.addRows([{ id: 5000, title: "From code", state: "open", hours: 1 }], 0);
grid.deleteRows(["5000"]); // keys
```

- `newRow` should give a row with a new key.
- An added row stays where it was put, also when the sort or a filter wants it elsewhere, until the next sort, search or filter.
- `onDeleteRows` answers at once, so it can't wait for a dialog. To ask first: return `false`, ask, and then call `grid.deleteRows(rowKeys)`; it
  calls `onDeleteRows` again, so remember the answer.
- `canAddRows` and the others are for the user; the methods always work. Columns have the same: `canAddColumns`, `canDeleteColumns`, `newColumn`,
  `onAddColumns`, `onDeleteColumns`.
- Arrow down on the last row adds an empty row, and takes it away when nothing is typed. `onDataChange` tells it only when something is; `onAddRows` has
  `provisional: true` for it.

## By code

`setCellValueByKey(rowKey, columnKey, value)` and `setCellValue(rowIndex, colIndex, value)` write as the user does, with `validate` and `onEdit`, and need
`editable`. `startEdit(rowIndex, colIndex)`, `commitEdit()`, `cancelEdit()`, `isEditing()`, `getEdit()`. Many cells: change the rows and
call `setRows`.

While the user edits, the rows keep their order; they are sorted again with the next sort, search or filter. There is no undo; `edits` has every previous value.

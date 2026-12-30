/** `1 row`, `3 rows` */
const counted = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

/**
 * The texts that the grid brings itself, besides those of `texts` in the core. Replace them for another language:
 * `gridTexts.copy = "Копіювати"`. Where a number is in a text it is a function, because languages count differently.
 */
export const gridTexts = {
    copy: "Copy",
    copyAs: "Copy as",
    copyWithHeaders: "With headers",
    copyAsJson: "JSON",
    copyAsTable: "Formatted table",
    paste: "Paste",
    /** What a row is called, unless the grid has the option `rowNoun`. */
    row: "row",
    insertRows: (count: number, noun: string) => `Insert ${counted(count, noun)}`,
    addRows: (count: number, noun: string) => `Add ${counted(count, noun)}`,
    deleteRows: (count: number, noun: string) => `Delete ${counted(count, noun)}`,
    insertColumns: (count: number) => `Insert ${counted(count, "column")}`,
    addColumns: (count: number) => `Add ${counted(count, "column")}`,
    deleteColumns: (count: number) => `Delete ${counted(count, "column")}`,
    insertColumn: "Insert column",
    deleteColumn: "Delete column",
    /** The button below the rows. */
    addRow: (noun: string) => `Add ${noun}`,
    /** The button behind the last header. */
    addColumn: "Add column",
    /** Where Arrow Down adds a row. */
    onLastRow: "Last row ↓",
    /** The checkbox of a row, for a screen reader. */
    selectRow: "Select row",
};

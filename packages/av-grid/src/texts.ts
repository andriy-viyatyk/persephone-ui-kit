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
    /** The button with the list of columns, and what is in it. */
    columns: "Columns",
    resetColumns: "Reset",
    fixedColumn: "This column is always shown",
    lastColumn: "At least one column is shown",
    /** Where Arrow Down adds a row. */
    onLastRow: "Last row ↓",
    /** The checkbox of a row, for a screen reader. */
    selectRow: "Select row",
    /** The conditions of a filter. The popover shows them behind the name of the column: "State is any of". */
    filterOps: {
        in: "is any of",
        notIn: "is none of",
        contains: "contains",
        notContains: "doesn't contain",
        containsAny: "contains any of",
        notContainsAny: "doesn't contain any of",
        startsWith: "starts with",
        equals: "equals",
        range: "is in the range",
        notRange: "is outside the range",
        blank: "is empty",
        notBlank: "is not empty",
    },
    /** A filter "is none of" in the filter bar. */
    filterNot: (values: string) => `not ${values}`,
    /** A text that is searched, in the filter bar: `contains "harbour"`. And the name of a period behind `filterNot`. */
    filterQuoted: (text: string) => `"${text}"`,
    /** A range in the filter bar that has only one end. With both it is "100 – 250". */
    filterFrom: (value: string) => `from ${value}`,
    filterTo: (value: string) => `to ${value}`,
    /** The periods of a filter for dates, below the calendar and in the filter bar. */
    filterPeriods: {
        "last-7-days": "Last 7 days",
        "last-30-days": "Last 30 days",
        "this-month": "This month",
        "last-month": "Last month",
        "this-year": "This year",
        "next-30-days": "Next 30 days",
    },
    /** A filter in the filter bar that also finds rows without a value, or leaves them out. */
    filterOrEmpty: (condition: string) => `${condition}, or empty`,
    filterNotEmpty: (condition: string) => `${condition}, not empty`,
    /** The button that offers the other conditions. For a screen reader. */
    filterCondition: "Condition",
    /** The checkbox for the same. */
    filterWithEmpty: "Also rows without a value",
    /** In the empty fields of a filter. */
    filterSearch: "Search or paste values",
    filterText: "Text",
    filterLines: "One text per line",
    /** Adds what was typed, when no row has it. */
    filterAddValue: (text: string) => `Add “${text}”`,
    /** Below the list, when the page has more values than it has given. */
    filterMore: "There are more values. Search for them.",
    /** A value that is an empty text. */
    emptyValue: "(empty)",
    applyFilter: "Apply",
    clearFilter: "Clear",
    clearAllFilters: "Clear all",
    /** The x of a filter in the filter bar, for a screen reader. */
    removeFilter: (column: string) => `Remove the filter of ${column}`,
};

/** All of them, for a page that translates the kit: `const mine: GridTexts = { … }` doesn't compile while one is missing, also when an update of the kit brings a new one. */
export type GridTexts = typeof gridTexts;

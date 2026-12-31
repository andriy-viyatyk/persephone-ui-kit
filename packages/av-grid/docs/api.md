---
title: "Options, columns and methods of the grid"
summary: "Every option of AVGrid.create, every property of a column, and every method, with its type. Search in it."
---

# Options, columns and methods

What to do with them is in the pages of the [index](index.md). The types they name are in [api-types.md](api-types.md).

## Options

Of `AVGrid.create(element, options)` and `grid.setOptions(options)`. `R` is the type of a row.

```ts
interface AVGridOptions<R = any> {
    rows: readonly R[]; // The rows to display
    columns?: Column<R>[]; // The columns to display
    getRowKey?: (row: R) => string; // A stable identity for a row, used by selection, focus and editing so they survive sorting and filtering
    selectColumn?: boolean; // Show the checkbox column, pinned to the left of the data columns
    selected?: readonly string[]; // Initially selected rows, by row key — the value `getRowKey` returns, not the row index
    focus?: CellFocus<R> | null; // The focused cell, and the range selected around it
    onSelectionChange?: (selectedKeys: string[]) => void; // The set of selected rows changed, by checkbox or by `setSelected()`
    tabWraps?: boolean; // Keep `Tab` inside the grid. Default `false`: from the last cell `Tab` goes on to whatever comes after the grid on the page, and `Shift+Tab` from the first cell to what comes before it, so that a user without a pointer can leave
    editable?: boolean; // Let the user edit cells in place
    onEdit?: (edit: CellEditEvent<R>) => void | boolean; // A cell was edited
    onInvalidEdit?: (edit: InvalidEditEvent<R>) => void; // What the user entered was not written
    onDataChange?: (e: DataChangeEvent<R>) => void; // The data has changed
    canAddRows?: boolean; // Let the user add rows: an + add row button under the last row, ctrl+Insert, ArrowDown or Tab off the end of the grid, and a paste that is taller than the grid
    canDeleteRows?: boolean; // Let the user delete rows — ctrl+Delete deletes the selected ones
    canAddColumns?: boolean; // Let the user add columns — ctrl+shift+Insert, ctrl+→ off the last column, and a `+` in the header
    canDeleteColumns?: boolean; // Let the user delete columns — ctrl+shift+Delete deletes the selected ones
    newRow?: (index: number) => R; // What a blank row contains
    newColumn?: (index: number) => Column<R>; // What a blank column looks like
    addRowLabel?: string; // Text on the add-row button. Default "Add", and what a row is called: "Add row"
    rowNoun?: string; // What this grid calls one of its rows. Default `"row"`
    onAddRows?: (e: AddRowsEvent<R>) => void | boolean; // Rows are about to be added, however that was triggered
    onDeleteRows?: (e: DeleteRowsEvent<R>) => void | boolean; // Rows are about to be deleted
    onAddColumns?: (e: AddColumnsEvent<R>) => void | boolean; // Columns are about to be added
    onDeleteColumns?: (e: DeleteColumnsEvent<R>) => void | boolean; // Columns are about to be deleted
    disableClipboard?: boolean; // Turn off the grid's clipboard handling. On by default — no option is needed to get it
    rowHeight?: number; // Row height in pixels. Default 24
    headerHeight?: number; // The header's own height in pixels. Defaults to `rowHeight`, so a grid that never sets it behaves as before
    fitToWidth?: boolean; // Keep the grid as wide as its host: no slack after the last column, and no sideways scrolling while the columns fit
    cellBorders?: boolean; // Draw the static cell borders. Default `true`; `false` gives a borderless list look
    growToHeight?: string; // CSS height for the root
    growToWidth?: string;
    overscanRow?: number; // Extra rows/columns rendered outside the viewport. Defaults: 4 rows, 1 column
    overscanColumn?: number;
    whiteSpaceY?: number; // Height in pixels of the slack below the last row. Default 20
    className?: string; // Extra class on the root element, for host styling
    name?: string; // Debug label, emitted as `data-name` on the root
    extraElement?: HTMLElement | null; // One host element placed after the last row, inside the scrolling content
    footerRows?: readonly R[]; // Rows pinned to the bottom of the grid — a grand total, a subtotal band
    footerRowClass?: (row: RowContext<R>) => ClassValue; // Extra classes for footer-row cells, alongside `pk-grid-footer-cell`
    columnGroupRender?: (context: ColumnGroupContext<R>) => string | HTMLElement | undefined | null; // Render a group cell's content yourself, in place of the plain `group` label
    columnGroupClass?: (context: ColumnGroupContext<R>) => ClassValue; // Extra classes for a group cell, added to `.pk-grid-group-cell`
    sort?: SortState | null; // The sort
    multiSort?: boolean; // Sort by several columns at once. Default `false`
    searchString?: string; // Free-text filter applied across every column's displayed value
    highlightSearch?: boolean | "text" | "background" | "both"; // Mark the matched words inside the cells. Default `true`
    highlightString?: string; // Extra words to mark in the cells, without filtering any row out
    filters?: Filter[]; // Applied column filters
    persistFilters?: PersistFiltersOptions; // Remember the applied filters across reloads, under `Filters-${name}`
    onGetOptions?: GetFilterOptions<R>; // Supply the options a filter popover offers, instead of the column's distinct values
    filterLabel?: (filter: Filter, column: Column<R> | undefined, defaultText: string) => string | undefined; // Your word on a filter-bar chip
    externalFilter?: boolean; // The host owns filtering: the grid keeps the whole filter UI — funnels, popovers, chips, `onFiltersChange`, persistence — but never tests a row against `filters`. Default `false`
    externalSort?: boolean; // The host owns sorting: the grid keeps the whole sort UI — header clicks, arrows, `multiSort` position numbers, `aria-sort`, `onSortChange` — but never reorders the rows. Default `false`
    disableSorting?: boolean; // A header click does not sort
    disableFiltering?: boolean; // Take the funnel off every header
    disableColumnReorder?: boolean; // Take header drag-reorder off every column. Default `false`
    persistColumns?: PersistColumnsOptions; // Remember the order and the widths of the columns, and which are hidden, under `Columns-${name}`
    treeColumn?: TreeColumnOptions<R>; // Give one column a tree gutter — indent guides and a chevron or stub in front of the column's ordinary content
    onTreeToggle?: (row: R, expanded: boolean) => void; // A tree row's chevron was pressed, or `→` / `←` on its focused tree cell: `expanded` is the state the user asked for
    filterBar?: boolean | FilterBarParts; // Show a bar of removable filter chips directly above the grid
    onSortChange?: (sort: SortState | undefined) => void; // The sort changed — from a header click or `setSort()` alike
    onFiltersChange?: (filters: Filter[]) => void; // The applied filters changed — from the API, the header funnel or a filter chip alike
    onColumnResize?: (columnKey: string, width: number) => void; // A column is being resized
    onColumnResizeEnd?: (columnKey: string, width: number) => void; // The user has finished resizing a column: the pointer was let go, once per drag, with the width the column has now
    onColumnsReorder?: (sourceKey: string, targetKey: string) => void; // The user has dragged a column to the place of another one
    onColumnsChange?: (columns: Column<R>[], source: ChangeSource) => void; // Fires after any change to the column set, whatever caused it
    initialScroll?: { top: number; left: number; }; // Initial viewport offset, applied after the first measured paint
    onScrollChange?: (scroll: { scrollTop: number; scrollLeft: number; }) => void; // Called after every scroll of a grid that is displayed
    onVisibleRowsChange?: (rows: readonly R[]) => void; // Fires when the set of displayed rows changes — a sort, a filter, or `setRows()`, also while an edit holds the row order still
    onFocusChange?: (focus: CellFocus<R> | undefined) => void; // The focused cell, and the range selected around it, changed
    onCellClick?: (cell: CellContext<R>, e: MouseEvent) => void;
    onCellDoubleClick?: (cell: CellContext<R>, e: MouseEvent) => void;
    onCellContextMenu?: (cell: CellContext<R>, e: MouseEvent) => void;
    getContextMenuItems?: (e: GridContextMenuEvent<R>) => MenuItem[]; // Extra items at the top of the context menu, above the built-in ones
    onGridContextMenu?: (e: GridContextMenuEvent<R>, items: MenuItem[]) => void; // Draw the context menu yourself, instead of the grid's
    disableContextMenu?: boolean; // Leave right-click alone: no grid menu, and the browser's own menu appears
    menuIcons?: Record<string, MenuItem["icon"]>; // Your own icons for the built-in items of the context menu, by item id
    onCellClass?: (cell: CellContext<R>) => ClassValue; // Extra class names for a cell, applied on top of the built-in state classes
    rowClass?: (row: RowContext<R>) => ClassValue; // Extra class names for every cell of a row — how a whole row is highlighted
}
```

## Column

```ts
interface Column<R = any> {
    key: keyof R | string; // Property name on the row object
    name?: string; // Header label. Defaults to `key` when omitted
    width?: number | Percent; // Pixels, or a share of the width that the fixed columns leave
    hidden?: boolean; // Take the column off the screen
    hideable?: boolean; // May the user hide it, in the list of the columns button? Default true
    cellClass?: ClassHook<CellContext<R>>; // Extra class names for this column's cells, on top of the built-in state classes
    headerClass?: ClassHook<HeaderContext<R>>; // Extra class names for this column's header cell
    render?: CellRenderer<R>; // Custom cell content
    headerRender?: HeaderRenderer<R>; // Custom header content
    editor?: CellEditorFactory<R>; // The control this column's cells are edited with — a date picker, a colour swatch, a lookup box
    formatValue?: (column: Column<R>, row: R) => string; // The column's plain-text projection: what it shows, what the search box matches, what a filter tests and what a copy writes
    filterValues?: (row: R) => readonly unknown[]; // The values of a cell that holds several, for the checklist filter: `(row) => row.tags`
    copyValue?: (cell: CellContext<R>) => any; // What this column's cells copy, when what they *show* is the wrong thing to put in a spreadsheet — a bar chart, a badge, an icon, a colour swatch
    dataType?: DataType;
    displayFormat?: DisplayFormat;
    hideZero?: boolean; // Show a cell whose value is the number `0` as empty. Default false
    align?: Alignment; // Default: numbers to the right, booleans in the center, everything else to the left
    resizable?: boolean; // May the user drag the column wider? Default true
    readonly?: boolean; // Never edited, also in an `editable` grid. Default false
    isStatusColumn?: boolean; // Marks a non-data chrome column (row selection checkbox, row number), pinned to the left
    pinned?: "left" | "right"; // Pin this column to an edge, so it stays put while the rest scrolls horizontally
    group?: string; // The group label drawn *over* this column's header, shared with the neighbours that carry the same string — a two-row header
    sortValue?: (row: R) => any; // The value this column sorts by, in place of `row[key]`
    rowCompare?: RowCompare<R>; // This column's sort order as a comparator, for an order that is genuinely pairwise: a natural sort, a locale with collation options, a tie-break across two properties
    filterType?: FilterType | null; // What the filter of this column opens with
    filterOps?: readonly FilterOp[]; // The only conditions that the filter offers, for a server that doesn't know all of them
    filterPresets?: readonly FilterPreset[] | (() => readonly FilterPreset[]); // Ready values for the filter: rows above the list, which one click applies, or buttons below the calendar, which select their days there
    filter?: FilterDefinition<R>; // A filter of this column's own, in place of the built-in one: a slider, a colour
    validate?: (column: Column<R>, row: R, value: any) => any; // Coerce/reject an edited value
    options?: any[] | (() => any[] | Promise<any[]>); // Choices for the in-cell editor
    freeText?: boolean; // Let the cell hold text that is not one of its `options` — the options become suggestions. Default false: the editor commits only an option (or clears the cell), and a paste of anything else into an `options` array column is rejected
}
```

## The grid

```ts
class AVGrid<R = any> {
    static readonly version: "0.1.0"; // Bumped on release
    static create<R = any>(container: HTMLElement | string, options: AVGridOptions<R>): AVGrid<R>; // Create a grid inside `container`
    static createFilterBar<R = any>(container: HTMLElement | string, options: { grid: AVGrid<R>; className?: string; name?: string; clearButton?: boolean; pinned?: readonly string[]; columnsButton?: boolean; }): FilterBar<R>; // Mount a filter bar for an existing grid, wherever you want it
    static createColumnsButton<R = any>(container: HTMLElement | string, options: { grid: AVGrid<R>; label?: string; className?: string; name?: string; }): ColumnsButton<R>; // Mount a button that opens a list of the grid's columns, in which the user shows, hides and orders them
    readonly model: AVGridModel<R>;
    readonly render: RenderGrid;
    readonly element: HTMLElement; // The grid's root element
    getFilterBar(): FilterBar<R> | undefined; // The bar `filterBar: true` created, if there is one
    getRows(): readonly R[];
    getVisibleRows(): readonly R[]; // The rows actually on screen — after filtering and sorting
    setRows(rows: readonly R[]): void; // Replace the rows
    getColumns(): Column<R>[];
    getColumnState(): ColumnState[]; // The layout of the columns, as plain JSON: every column in its order, with its width and whether it is hidden
    applyColumnState(state: readonly ColumnState[]): void; // Give the columns the order, the widths and the visibility of a stored state
    resetColumns(): void; // The order, the widths and the visibility of the columns as you have written them
    setColumns(columns: Column<R>[]): void;
    addRows(rows: R[], index?: number): R[]; // Insert rows, at an index into the *displayed* rows
    addRow(index?: number): R | undefined; // Add one blank row, built by `options.newRow`, and focus it
    deleteRows(rowKeys: readonly string[]): boolean; // Delete rows by key — the value `getRowKey` returns
    deleteSelectedRows(): boolean; // Delete the rows the *cell* selection covers
    addColumns(columns: Column<R>[], index?: number): Column<R>[]; // Insert columns, at an index into `getColumns()`
    addColumn(index?: number): Column<R> | undefined; // Add one blank column, built by `options.newColumn`
    deleteColumns(columnKeys: readonly string[]): boolean;
    getSort(): SortState | undefined; // The sort
    setSort(sort: SortState | undefined): void; // Set or clear the sort
    getSearchString(): string | undefined;
    setSearchString(searchString: string | undefined): void;
    getFilters(): Filter[]; // The applied column filters in their full form: `columnName` filled in from the column, and `value` a `FilterCondition`
    setFilters(filters: readonly Filter[] | undefined): void; // Replace every filter
    applyFilter(filter: Filter): void; // Add or replace one column's filter — or remove it, when the value is empty
    removeFilter(columnKey: string): void;
    clearFilters(): void;
    showFilterPopover(columnKey: string, options?: ShowFilterPopoverOptions): Promise<Filter | undefined>; // Open the filter popover for a column, and resolve when it closes
    isFiltered(columnKey: string): boolean; // Is a filter applied to this column?
    describeFilter(filter: Filter): FilterChipText; // The strings the built-in filter-bar chip would show for this filter — for drawing your own chips
    getSelected(): string[]; // The selected rows, by row key
    getSelectedRows(): R[]; // The selected row objects, in display order
    setSelected(selected: Iterable<string> | undefined): void; // Replace the selection
    isSelected(rowKey: string): boolean;
    toggleSelected(rowKey: string): void;
    selectAll(): void; // Select every *displayed* row — so on a filtered grid, what the user can see
    clearSelected(): void;
    startEdit(rowIndex: number, colIndex: number): void; // Open the editor on a cell, by index into the *displayed* rows
    isEditing(): boolean; // Is an editor open?
    getEdit(): CellEdit<R> | undefined; // The open edit — its cell, and the value the editor is holding
    commitEdit(): void; // Write the editor's value and close it
    cancelEdit(): void; // Close the editor, discarding what was typed
    setCellValue(rowIndex: number, colIndex: number, value: any): boolean; // Set one cell's value as if the user had edited it — validation, `onEdit` and the repaint all happen
    setCellValueByKey(rowKey: string, columnKey: string, value: any): boolean; // `setCellValue` for a cell named by its keys: the row key `getRowKey` returns, and a column key
    copySelection(mode?: CopyMode): Promise<boolean>; // Copy the selected range to the clipboard
    getSelectionText(mode?: CopyMode): string; // The selected range as text, without going near the clipboard
    paste(): Promise<boolean>; // Read the clipboard and paste it into the selection
    pasteText(text: string): boolean; // Paste tab-separated text into the selection, with no clipboard involved
    cut(): Promise<boolean>; // Copy the selection, then clear it — ctrl+X
    getFocus(): CellFocus<R> | undefined; // The focused cell and the range anchored on it, or `undefined` when nothing is focused
    setFocus(focus: CellFocus<R> | undefined): void; // Set the focus directly
    clearFocus(): void;
    focusCell(rowIndex: number, colIndex: number, withScroll?: boolean): void; // Focus one cell by index into the *displayed* rows, discarding any selection
    focusCellByKey(rowKey: string, columnKey: string, withScroll?: boolean): boolean; // Focus the cell with these keys, discarding any selection
    selectRange(startRowIndex: number, startColIndex: number, endRowIndex: number, endColIndex: number): void; // Select a rectangle of cells
    getSelection(): GridSelection<R> | undefined; // The selected rows and columns, with their index ranges
    focus(): void; // Give the grid keyboard focus, so arrow keys reach it without a click first
    setOptions(options: Partial<AVGridOptions<R>>): void; // Change any option after creation
    isDestroyed(): boolean; // Has `destroy()` been called?
    getState(): AVGridStateSnapshot<R>; // A plain, serializable answer to "what does the grid think is going on"
    getCellAt(element: EventTarget | null | undefined): CellAt<R> | undefined; // The data cell an element is in: what is under the pointer, for a tooltip or a menu of your own
    refresh(): void; // Repaint every visible cell
    revalidate(): void; // Re-check the scroll position after moving the grid in the DOM, and repair it if the browser discarded it
    scrollToRow(row: number, align?: RowAlign): Promise<void>;
    scrollToRowAfterPaint(row: number, align?: RowAlign): void; // Scroll a row into view after the next paint — the entry point to use when the row set has just changed
    scrollToCell(row: number, col: number): Promise<void>;
    destroy(): void; // Release everything: listeners, observers, pooled DOM, timers
}
```

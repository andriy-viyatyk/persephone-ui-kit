---
title: "Types and functions of the grid"
summary: "The types that options, columns and callbacks of the grid use, and the functions that the package exports. Search in it."
---

# Types and functions

## Types

```ts
interface AVGridStateSnapshot<R = any> {
    version: string; // The library version this grid was built by — the same string as `AVGrid.version`
    name?: string; // The `name` option, if one was given
    isDisposed: boolean;
    rowCount: number; // Rows currently displayed — after filtering and sorting
    sourceRowCount: number; // Rows given to the grid, before filtering
    columnCount: number; // Visible columns, including the checkbox column when there is one
    columns: ColumnStateSnapshot[];
    sort?: SortState; // Arity follows the `multiSort` option — see `SortState`
    searchString?: string;
    filters: Filter[]; // The applied column filters, normalized
    rowHeight: number;
    headerHeight: number; // The resolved height of one header band — `headerHeight`, or `rowHeight` when unset
    focus?: CellFocus<R>; // The focused cell and its range selection
    selectedCount: number; // How many rows are checkbox-selected, and whether that is all of them
    allSelected: boolean;
    editing?: { rowKey: string; columnKey: string; changed: boolean; }; // The cell being edited, if any
    viewport: ViewportSnapshot;
}

interface ColumnStateSnapshot {
    key: string;
    name: string;
    width: number | `${number}%`; // The width the grid is drawing it at, after any resize
    dataType?: DataType;
    align?: Alignment;
    sorted?: "asc" | "desc"; // Set when this is the sort column
    filtered: boolean;
    editable: boolean; // Would a double-click open an editor here?
    isStatusColumn?: boolean; // A non-data column — the checkbox column is the one the library adds
    pinned?: "left" | "right"; // Which edge the column is pinned to, whichever spelling declared it
    hasRender: boolean; // A custom cell renderer is installed
    hasOptions: boolean; // The column has `options`, so it edits through the dropdown rather than a text box
    hasEditor: boolean; // The column supplies its own editor, so neither built-in one opens here
    filterType: string | null; // Which filter body the funnel opens: `"options"` for the checklist, the definition's `name` for a column with its own `filter`, `null` for a column that opted out
}

interface ViewportSnapshot {
    firstRow: number;
    lastRow: number;
    firstColumn: number;
    lastColumn: number;
    scrollTop: number;
    scrollLeft: number;
    width: number; // The measured size of the grid root
    height: number;
}

class AVGridError {
    readonly name: "AVGridError";
    option?: string; // The option that was refused, when `create()` or `update()` refused one
    message: string;
    stack?: string;
    cause?: unknown;
}

interface GridSelection<R = any> {
    rows: R[];
    columns: Column<R>[];
    focusRow: number; // Indices of the focused cell — the end the selection grew towards
    focusCol: number;
    rowRange: [ number, number ]; // `[first, last]`, always ascending, unlike the raw start/end on `CellFocus`
    colRange: [ number, number ];
}

interface SelectedCount {
    rows: number;
    columns: number;
    minRow: number;
    minCol: number;
}

type CopyMode = "copy" | "copyWithHeaders" | "copyAsJson" | "copyAsHtmlTable";

interface ShowFilterPopoverOptions {
    anchor?: Element | Point; // Where it opens: an element or a point
}

type RowAlign = "top" | "center" | "bottom" | "nearest";

interface AddColumnsEvent<R = any> {
    columns: Column<R>[];
    index: number; // Where they go, as an index into `grid.getColumns()`
}

interface AddRowsEvent<R = any> {
    rows: R[];
    index: number; // Where they go, as an index into the currently displayed rows
    provisional?: boolean; // `true` for the blank row the grid adds by itself when the user moves off the end with `↓` or `Tab`
}

type Alignment = "left" | "center" | "right";

interface CellAt<R = any> {
    element: HTMLElement; // The cell's element
    text: string; // What the cell reads as: `columnDisplayText()`, or the text of what `render` drew when the column has neither `formatValue` nor `displayFormat`
    truncated: boolean; // The text is wider than the cell and is cut off with an ellipsis
    value: any; // The cell's value — `row[column.key]`, before any formatting
    row: NonNullable<R>;
    column: Column<R>;
    rowIndex: number; // Index into the currently displayed rows (after sorting and filtering)
    colIndex: number;
    rowKey: string;
    highlight: (text: unknown) => string; // Escape `text` and mark the active search words in it, as an HTML string
}

type CellClickEvent<R = any> = (row: R, col: Column<R>, rowIndex: number, colIndex: number) => void;

interface CellContext<R = any> {
    value: any; // The cell's value — `row[column.key]`, before any formatting
    row: R;
    column: Column<R>;
    rowIndex: number; // Index into the currently displayed rows (after sorting and filtering)
    colIndex: number;
    rowKey: string;
    highlight: (text: unknown) => string; // Escape `text` and mark the active search words in it, as an HTML string
}

type CellDragEvent<R = any> = (e: DragEvent, row: R, col: Column<R>, rowIndex: number, colIndex: number) => void;

type CellEdit<R = any> = { rowKey: string; columnKey: keyof R | string; value: any; openedBy: EditOrigin; pointerX?: number; changed: boolean; };

interface CellEditEvent<R = any> {
    value: any; // The value about to be written, after `validate` / `defaultValidate` coercion
    previousValue: any; // What the cell held before
    row: R;
    column: Column<R>;
    columnKey: string;
    rowKey: string; // The key the row has now
    rowIndex: number; // Index into the currently displayed rows
    colIndex: number;
}

interface CellEditor {
    element: HTMLElement;
    focus?: () => void; // Put the caret in the control
    dispose?: () => void; // Release anything the editor owns beyond `element`, which the grid removes itself
}

type CellEditorFactory<R = any> = (ctx: EditorContext<R>) => HTMLElement | CellEditor;

type CellFocus<R = any> = { rowKey: string; columnKey: keyof R | string; isDragging: boolean; selection?: { rowKeyStart: string; rowKeyEnd: string; colKeyStart: keyof R | string; colKeyEnd: keyof R | string; rowStart: number; rowEnd: number; colStart: number; colEnd: number; }; };

type CellMouseEvent<R = any> = (e: MouseEvent, row: R, col: Column<R>, rowIndex: number, colIndex: number) => void;

type CellRenderer<R = any> = (cell: CellContext<R>) => string | Element | null | undefined;

type ChangeSource = "user" | "api";

type ClassHook<C> = string | ((context: C) => ClassValue);

type ClassValue = string | (string | undefined | null | false)[] | undefined | null | false;

interface ColumnGroupContext<R = any> {
    group: string; // The `group` string the columns share — the default label
    columns: readonly Column<R>[]; // The visible columns under this group cell, in display order
}

interface ColumnState {
    key: string;
    width?: number | Percent; // In pixels or as a percentage
    hidden?: boolean;
}

interface DataChangeEvent<R = any> {
    reason: DataChangeReason;
    source: ChangeSource;
    edits: CellEditEvent<R>[]; // The cells whose value is another one now, in the order they were written
    addedRows: R[]; // In the order of the grid
    deletedRows: R[];
    addedColumns: Column<R>[];
    deletedColumns: Column<R>[];
}

type DataChangeReason = "edit" | "paste" | "cut" | "clear" | "addRows" | "deleteRows" | "addColumns" | "deleteColumns";

type DataType = "string" | "number" | "boolean";

interface DeleteColumnsEvent<R = any> {
    columns: Column<R>[];
    columnKeys: string[];
}

interface DeleteRowsEvent<R = any> {
    rows: R[];
    rowKeys: string[];
    provisional?: boolean; // `true` when the grid takes back a blank row it added itself
}

type DisplayFormat = "text" | "date" | "dateTime" | "phone";

interface DisplayOption<T = any> {
    value: T;
    label: string;
    italic?: boolean;
    count?: number; // Number of rows containing this option; shown on checklist rows when supplied
}

type EditOrigin = "key" | "pointer" | "typing";

interface EditorContext<R = any> {
    value: any; // The current edit value — the typed character for a type-to-edit, else the cell's value
    row: R; // The row object as it was when the editor opened
    column: Column<R>;
    rowIndex: number; // Index into the displayed rows (after sorting and filtering) when the editor opened
    colIndex: number;
    rowKey: string;
    openedBy: EditOrigin; // How the edit was opened
    pointerX?: number; // Where the pointer was, in client coordinates, when `openedBy` is `"pointer"`
    setValue: (value: any) => void; // Record a new value
    commit: () => void; // Write the recorded value and close
    cancel: () => void; // Close without writing
    commitAndPass: (e: KeyboardEvent) => void; // Commit, then hand the key back to the grid so it moves the focus — what Tab and the vertical arrows do in the built-in editor
}

interface Filter {
    columnKey: string;
    value?: any; // A `FilterCondition`, or one of its short forms: `["open"]` are values to keep, `"desk"` is a text that is contained
    columnName?: string; // Chip label in the filter bar
    type?: FilterType; // Only for a filter of the column's own: its name, taken from the column
    displayFormat?: DisplayFormat;
}

interface FilterBarParts {
    clearButton?: boolean; // `false`: no "Clear all" at the end, for a toolbar that has one
    pinned?: readonly string[]; // Keys of columns that are always there, first and in this order, also without a filter
    columnsButton?: boolean; // `true`: the button with the list of columns at the right end
}

interface FilterBody {
    element: HTMLElement;
    getValue: () => any; // The value to filter by, read when Apply is pressed
    focus?: () => void; // Put the focus somewhere useful when the popover opens. Default: the first control in it
    dispose?: () => void; // Release anything owned beyond `element`, which the grid removes itself
}

interface FilterBodyContext<R = any> {
    column: Column<R>;
    value: any; // The applied value, or `undefined` when this column has no filter yet
    filter: Filter; // The whole applied filter, normalized
    apply: (value: any) => void; // Apply a value and close, exactly as the grid's Apply button does
    close: () => void; // Close without applying
}

type FilterCondition = { op: "in" | "notIn"; values: DisplayOption[]; } | { op: "contains" | "notContains" | "startsWith" | "equals"; text: string; empty?: boolean; } | { op: "containsAny" | "notContainsAny"; texts: string[]; empty?: boolean; } | { op: "range" | "notRange"; from: number | null; to: number | null; empty?: boolean; } | { op: "range" | "notRange"; from: string | null; to: string | null; period?: string; empty?: boolean; } | { op: "blank" | "notBlank"; };

interface FilterDefinition<R = any> {
    name: string; // Identifies this filter type
    create: (ctx: FilterBodyContext<R>) => FilterBody; // Build the popover body
    label: (value: any, column: Column<R>) => string; // The chip's text in the filter bar, and its tooltip
    match?: (value: any, row: R, column: Column<R>) => boolean; // Keep this row?
    serialize?: (value: any) => any; // Only if the value is not JSON-shaped
    deserialize?: (stored: any) => any;
}

type FilterOp = FilterCondition["op"];

type FilterOptions = DisplayOption[] | { options: DisplayOption[]; more?: boolean; };

interface FilterPeriod {
    id: string; // Stored with the filter, so that "Last month" is another month later
    label: string;
    value: OpenDateRange | ((now: { today: string; }) => OpenDateRange); // The first and the last day; one of them may be `null`
}

type FilterPreset = FilterValuesPreset | FilterPeriod;

interface FilterStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

type FilterType = "options" | "text" | "number" | "date" | (string & {});

interface FilterValuesPreset {
    label: string;
    values: readonly unknown[];
    icon?: IconName;
}

type GetFilterOptions<R = any> = (columns: Column<R>[], filters: Filter[], columnKey: string, search?: string) => FilterOptions | Promise<FilterOptions>;

interface GridContextMenuEvent<R = any> {
    x: number;
    y: number;
    target: "cell" | "header" | "grid"; // `"cell"` for the data area, `"header"` for a column header, `"grid"` for anywhere else
    column?: Column<R>; // The column under the pointer, for a cell or a header
    row?: R;
    rowKey?: string;
    rowIndex?: number; // Display indices, counting data rows — the header is not row 0 here
    colIndex?: number;
    readonly selection?: GridSelection<R>; // The cell selection at the moment of the click, or `undefined` when nothing is selected
    selectedCount: SelectedCount; // How many rows and columns the selection covers, and its top-left corner
    event: MouseEvent; // The DOM event, for a host that would rather handle `preventDefault` itself
}

interface HeaderContext<R = any> {
    column: Column<R>;
    colIndex: number;
}

type HeaderRenderer<R = any> = (header: HeaderContext<R>) => string | Element | null | undefined;

interface InvalidEditEvent<R = any> {
    value: any; // What the user actually typed, before coercion
    row: R; // The row as the grid last knew it, when `reason` is `"rowRemoved"`
    column: Column<R>;
    rowIndex: number; // Index into the currently displayed rows, `-1` for a row that is not displayed any more
    colIndex: number; // Index into the displayed columns, `-1` for a column that is not displayed any more
    reason: InvalidEditReason;
}

type InvalidEditReason = "invalid" | "rowRemoved" | "columnRemoved";

interface MenuItem {
    id?: string; // Tells the items of the grid apart, whatever their text is: they are listed in `docs/selection.md`
    items?: MenuItem[]; // Opens a menu beside it
    label: string;
    name?: string; // Written as `data-name`, for tests and agents
    onClick?: () => void;
    icon?: IconName | Element; // The name of an icon, or an element
    hotKey?: string; // The key that does the same
    disabled?: boolean;
    danger?: boolean; // Deletes something
    selected?: boolean; // `true` has a check mark
    startGroup?: boolean; // There is a line above it
    hidden?: boolean; // Left out, for a list with items that aren't always there
}

type OnColumnResize = (columnKey: string, width: number) => void;

type OnColumnsReorder = (sourceKey: string, targetKey: string) => void;

type Percent = `${number}%`;

interface PersistColumnsOptions {
    name: string; // It is stored under `Columns-${name}`, so each grid needs a name of its own
    storage?: FilterStorage; // Where to write. Defaults to `localStorage` when the page has one
}

interface PersistFiltersOptions {
    name: string; // Key suffix — filters are stored under `Filters-${name}`
    storage?: FilterStorage; // Where to write. Defaults to `localStorage` when the page has one
}

type Point = { x: number; y: number; };

type RowCompare<R = any> = (left: R, right: R) => number;

interface RowContext<R = any> {
    row: R;
    rowIndex: number; // Index into the currently displayed rows (after sorting and filtering)
    rowKey: string;
}

interface SortColumn {
    key: string;
    direction: SortDirection;
}

type SortDirection = "asc" | "desc";

type SortState = SortColumn | readonly SortColumn[];

interface TreeColumnOptions<R = any> {
    key: string; // Which column gets the gutter
    depth: (row: R) => number; // 0 for a root row
    hasChildren: (row: R) => boolean; // `true` draws a chevron; `false` an equally wide stub, so leaves align under folders
    expanded: (row: R) => boolean; // Which way the chevron points
    indentSize?: number; // Pixels per level. Default 16, or the CSS token `--pk-grid-tree-indent`
    chevrons?: boolean | ((row: R) => boolean); // Whether the chevron slot exists — for the grid (`false`: guides only, labels move left by the slot's width) or per row. Default `true`
    busy?: (row: R) => boolean; // Is this row's children *on their way*?
    spinner?: (row: R) => string | Element | null | undefined; // The spinner to draw while `busy` holds. Default: the built-in one — ten spokes ticking once per spoke, tinted from `--pk-grid-tree-spinner`, falling back to the chevron's colour
    path?: (row: R) => string; // What a tree cell copies — `PENN › AETNA`, never indentation. Default: the cell's displayed text
}

class FilterBar<R = any> {
    constructor(options: FilterBarOptions<R>);
    readonly root: HTMLDivElement;
    setPinned(keys: readonly string[] | undefined): void;
    refresh: () => void; // Shows what the grid has now
}

interface FilterBarOptions<R = any> {
    model: AVGridModel<R>; // The grid whose filters it shows
    className?: string;
    name?: string; // Written as `data-name`, for tests and agents
    clearButton?: boolean; // `false`: no "Clear all" at the end, for a toolbar that has one
    pinned?: readonly string[]; // Keys of columns that are always there, first and in this order, also without a filter
    columnsButton?: boolean; // `true`: the button with the list of columns at the right end
}

interface FilterChipText {
    name: string; // The name of the column
    values: string; // The condition, short enough for a tag: `Open, Waiting +2`
    title: string; // For the tooltip: the name, and all values
}

class ColumnsButton<R = any> {
    constructor({ model, label, className, name }: ColumnsButtonOptions<R>);
    readonly root: HTMLButtonElement;
}

interface ColumnsButtonOptions<R = any> {
    model: AVGridModel<R>; // The grid whose columns it shows
    label?: string; // A text on the button, such as "Columns"
    className?: string;
    name?: string; // Written as `data-name`, for tests and agents
}

type GridTexts = typeof gridTexts;

interface ColumnWidthOptions {
    charWidth?: number; // Approximate width of one character in pixels. Default: 8 (for ~14px font)
    padding?: number; // Padding added to content-based width. Default: 20
    minWidth?: number; // Minimum column width. Default: 60
    maxWidth?: number; // Maximum column width. Default: 300
    sampleSize?: number; // Rows to sample. Default: 100
}
```

## Functions and values

```ts
const gridTexts: { copy: string; copyAs: string; copyWithHeaders: string; copyAsJson: string; copyAsTable: string; paste: string; row: string; insertRows: (count: number, noun: string) => string; addRows: (count: number, noun: string) => string; ... 33 more ...; removeFilter: (column: string) => string; }; // The texts that the grid brings itself, besides those of `texts` in the core
const FILTER_OPS: readonly ("contains" | "equals" | "in" | "notIn" | "notContains" | "startsWith" | "containsAny" | "notContainsAny" | "range" | "notRange" | "blank" | "notBlank")[];
const filterOpLabel: (op: "contains" | "equals" | "in" | "notIn" | "notContains" | "startsWith" | "containsAny" | "notContainsAny" | "range" | "notRange" | "blank" | "notBlank") => string; // "is any of", as the popover shows it
function columnDisplayText<R>(column: Column<R>, row: R): string; // The text a column shows for a row: what its cells read as, unless `render` draws them
function columnDisplayValue<R>(column: Column<R>, row: R): any; // The value a cell shows: the column's own formatter, then `displayFormat`, then raw
const defaultCompare: (propertyKey?: string | undefined) => RowCompare; // A comparator for one property, memorized by key so a re-sort reuses the same function identity — which matters because `AVGridData.rowCompare` change detection is by identity
function defaultValidate<R>(col: Column<R>, _row: R, val: any): any; // What the grid makes of an edited value when the column has no `validate`
function formatDisplayValue(value: any, format?: DisplayFormat): string; // A value as text
function filterRows<R>(rows: readonly R[], columns: Column<R>[], searchString?: string, filters?: Filter[], filterColumns?: readonly Column<R>[]): readonly R[]; // Narrow `rows` to those matching every word of `searchString` and every applied `filter`
function rowsToCsvText<R>(rows?: readonly R[], columns?: Column<R>[], withHeaders?: boolean, tabDelimiter?: boolean | string): string | undefined;
function detectColumnWidth(rows: readonly Record<string, unknown>[], key: string, headerName: string, options?: ColumnWidthOptions): number; // Compute a width for one column by scanning row values
function detectColumnWidths(rows: readonly Record<string, unknown>[], keys: readonly string[], options?: ColumnWidthOptions): Record<string, number>; // `detectColumnWidth` for a set of keys, sharing one pass of the options defaults
function inferColumns<R>(rows: readonly R[]): Column<R>[]; // Build a column set from the rows themselves
const version: "0.1.0"; // Bumped on release; `AVGrid.version` and the docs both quote it
```

What `grid.model` has isn't for a page and may change. The engine is a package of its own: [`@persephone-ui/render-grid`](../../render-grid/docs/api.md).

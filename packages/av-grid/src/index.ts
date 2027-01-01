/**
 * Public entry point.
 *
 * `AVGrid` is the headline export and the only thing most callers need:
 *
 * ```js
 * import { AVGrid } from "@persephone-ui/av-grid";
 * const grid = AVGrid.create("#host", { rows });
 * ```
 *
 * Beside it: the filter bar and the button for the columns, for a page that puts them somewhere else,
 * the texts, and functions that answer as the grid does. Everything reachable from this file is public
 * and is in `docs/`. The models behind `grid.model` aren't exported and may change without notice; the
 * engine is a package of its own, `@persephone-ui/render-grid`.
 */

// --- the grid -------------------------------------------------------------

export { AVGrid } from "./AVGrid.js";
export type { AVGridStateSnapshot, ColumnStateSnapshot, ViewportSnapshot } from "./AVGrid.js";
export type { AVGridOptions } from "./options.js";
export { AVGridError } from "./errors.js";
export type { GridSelection, SelectedCount } from "./model/FocusModel.js";
export type { CopyMode } from "./model/CopyPasteModel.js";
export type { ShowFilterPopoverOptions } from "./view/FilterPopover.js";
export type { RowAlign } from "@persephone-ui/render-grid";

export type {
    AddColumnsEvent,
    AddRowsEvent,
    Alignment,
    CellAt,
    CellClickEvent,
    CellContext,
    CellDragEvent,
    CellEdit,
    CellEditEvent,
    CellEditor,
    CellEditorFactory,
    CellFocus,
    CellMouseEvent,
    CellRenderer,
    ChangeSource,
    ClassHook,
    ClassValue,
    Column,
    ColumnGroupContext,
    ColumnState,
    DataChangeEvent,
    DataChangeReason,
    DataType,
    DeleteColumnsEvent,
    DeleteRowsEvent,
    DisplayFormat,
    DisplayOption,
    EditOrigin,
    EditorContext,
    Filter,
    FilterBarParts,
    FilterBody,
    FilterBodyContext,
    FilterCondition,
    FilterDefinition,
    FilterOp,
    FilterOptions,
    FilterPeriod,
    FilterPreset,
    FilterStorage,
    FilterType,
    FilterValuesPreset,
    GetFilterOptions,
    GridContextMenuEvent,
    HeaderContext,
    HeaderRenderer,
    InvalidEditEvent,
    InvalidEditReason,
    MenuItem,
    OnColumnResize,
    OnColumnsReorder,
    Percent,
    PersistColumnsOptions,
    PersistFiltersOptions,
    Point,
    RowCompare,
    RowContext,
    SortColumn,
    SortDirection,
    SortState,
    TreeColumnOptions,
} from "./types.js";

// --- parts that a page may put somewhere else -----------------------------

export { FilterBar } from "./view/FilterBar.js";
export type { FilterBarOptions, FilterChipText } from "./view/FilterBar.js";
export { ColumnsButton } from "./view/ColumnsButton.js";
export type { ColumnsButtonOptions } from "./view/ColumnsButton.js";

// --- texts ----------------------------------------------------------------

export { gridTexts, type GridTexts } from "./texts.js";
export { FILTER_OPS, filterOpLabel } from "./filterOps.js";

// --- functions that answer as the grid does -------------------------------

export {
    columnDisplayText,
    columnDisplayValue,
    defaultCompare,
    defaultValidate,
    formatDisplayValue,
} from "./cellValue.js";
export { filterRows } from "./filterRows.js";
export { rowsToCsvText } from "./gridUtils.js";
export { detectColumnWidth, detectColumnWidths } from "./column-width.js";
export type { ColumnWidthOptions } from "./column-width.js";
export { inferColumns } from "./validate.js";

/** Bumped on release; `AVGrid.version` and the docs both quote it. */
export const version = "0.1.0";

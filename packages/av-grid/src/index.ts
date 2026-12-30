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
 * Everything under it stays exported. The virtualization engine (`RenderGrid` and friends) is
 * its own package, `@persephone-ui/render-grid`, re-exported here unchanged; a host that needs only the
 * engine can depend on that package instead.
 *
 * Everything reachable from this file is public API and is in `docs/api.md`. Everything else is
 * internal and may change without notice.
 */

// --- the grid -------------------------------------------------------------

export { AVGrid } from "./AVGrid.js";
export type {
    AVGridStateSnapshot,
    ColumnStateSnapshot,
    ViewportSnapshot,
} from "./AVGrid.js";
export type { AVGridOptions, ResolvedOptions } from "./options.js";
export type { TreeColumnOptions } from "./types.js";
export { CALLBACK_OPTION_KEYS, PAINT_PATH_CALLBACK_KEYS } from "./options.js";
export type { CallbackOptionKey } from "./options.js";
export { AVGridError } from "./validate.js";

// --- models, for hosts that want to reach past the façade -----------------

export { AVGridModel } from "./model/AVGridModel.js";
export type { AVGridState } from "./model/AVGridModel.js";
export { AVGridData } from "./model/AVGridData.js";
export type { AVGridDataChangeEvent } from "./model/AVGridData.js";
export { AVGridEvents } from "./model/AVGridEvents.js";
export { ColumnsModel, defaultColumnWidth as defaultGridColumnWidth } from "./model/ColumnsModel.js";
export { RowsModel } from "./model/RowsModel.js";
export {
    FiltersModel,
    FILTERS_CONFIG_VERSION,
    filtersStorageKey,
    hasStoredFilters,
    readStoredFilters,
    writeStoredFilters,
    reviveFilters,
    defaultFilterOptions,
} from "./model/FiltersModel.js";
export { FocusModel } from "./model/FocusModel.js";
export type {
    GridSelection,
    SelectionType,
    SelectedCount,
    UpdateFocusOptions,
} from "./model/FocusModel.js";
export { SelectedModel } from "./model/SelectedModel.js";
export type { SelectAllState } from "./model/SelectedModel.js";
export { CopyPasteModel } from "./model/CopyPasteModel.js";
export type { CopyMode } from "./model/CopyPasteModel.js";
export { EditingModel } from "./model/EditingModel.js";
export { createCellInput } from "./view/CellInput.js";
export { createCellSelect } from "./view/CellSelect.js";
export { createDefaultEditor } from "./view/DefaultEditFormatter.js";
export { SortColumnModel } from "./model/SortColumnModel.js";
export { StructureModel } from "./model/StructureModel.js";
export { SELECT_COLUMN_KEY, createSelectColumn } from "./view/SelectColumn.js";
export { Popover } from "./view/Popover.js";
export type { PopoverOptions, PopoverPlacement, PopoverSize } from "./view/Popover.js";
export { VirtualList } from "./view/VirtualList.js";
export type {
    VirtualListMove,
    VirtualListItem,
    VirtualListOptions,
    VirtualListValue,
} from "./view/VirtualList.js";
export { Menu, showMenu, MENU_SEARCH_THRESHOLD, MENU_SUBMENU_DELAY_MS } from "./view/Menu.js";
export type { MenuOptions } from "./view/Menu.js";
export {
    gridContextMenuItems,
    gridContextMenuEvent,
    showGridContextMenu,
} from "./view/ContextMenu.js";
export { showFilterPopover } from "./view/FilterPopover.js";
export type { ShowFilterPopoverOptions } from "./view/FilterPopover.js";
export {
    OptionsFilterContent,
    OPTIONS_FILTER_MIN_WIDTH,
} from "./view/OptionsFilterContent.js";
export type { OptionsFilterContentOptions } from "./view/OptionsFilterContent.js";
export { CustomFilterContent } from "./view/CustomFilterContent.js";
export type { CustomFilterContentOptions } from "./view/CustomFilterContent.js";
export { TextFilterContent, TEXT_FILTER_MIN_WIDTH } from "./view/TextFilterContent.js";
export type { TextFilterContentOptions } from "./view/TextFilterContent.js";
export {
    TEXT_FILTER_OPS,
    DEFAULT_TEXT_FILTER_OPS,
    textFilterOpLabel,
} from "./textFilterOps.js";
export type { TextFilterOpInfo } from "./textFilterOps.js";
export { FilterBar, optionsFilterValues, describeFilter } from "./view/FilterBar.js";
export type { FilterBarOptions, FilterChipText } from "./view/FilterBar.js";
export { createButton, createIconButton } from "./view/Button.js";

// --- helpers --------------------------------------------------------------

export {
    defaultCompare,
    formatDisplayValue,
    columnDisplayValue,
    columnDisplayText,
    defaultValidate,
    gridBoolean,
    falseString,
} from "./cellValue.js";
export { filterRows, rowsToCsvText, searchWords } from "./gridUtils.js";
export { highlightText } from "./highlight.js";
export { detectColumnWidth, detectColumnWidths } from "./column-width.js";
export type { ColumnWidthOptions } from "./column-width.js";
export {
    inferColumns,
    inferGetRowKey,
    inferRowKeyProperty,
    validateFilters,
} from "./validate.js";

// --- the engine: re-exported from `@persephone-ui/render-grid` ------------------------
//
// The engine is its own package (packages/render-grid), versioned in lockstep with this one.
// This list is deliberately explicit — it is av-grid's public surface, and a name the engine
// adds later is not exported here until it is chosen to be. `getLength`, `getStarts` and
// `minColumnWidth` are engine-only.

export { RenderGrid } from "@persephone-ui/render-grid";
export type { RenderGridShellOptions, RenderGridStats } from "@persephone-ui/render-grid";

export { RenderGridModel, defaultRowHeight, defaultColumnWidth } from "@persephone-ui/render-grid";
export type { RenderGridOptions, RenderGridElements, RenderGridState } from "@persephone-ui/render-grid";

export { CellPool } from "@persephone-ui/render-grid";
export type { CellPoolStats } from "@persephone-ui/render-grid";

export {
    calcRenderInfo,
    calcScrollOffset,
    calcScrollOffsetX,
    calcScrollOffsetY,
    renderInfoInitialState,
    whiteSpace,
    prepareRerender,
    applyCellStyle,
} from "@persephone-ui/render-grid";

// --- measured row heights (opt-in companion over the engine) ---------------

export {
    MeasuredRowGrid,
    MeasuredRowHeights,
    MEASURED_ROW_DEBOUNCE_MS,
    DEFAULT_MIN_ROW_HEIGHT,
} from "@persephone-ui/render-grid";
export type {
    MeasuredRowGridOptions,
    MeasuredRowCellFunc,
    MeasuredRowCellParams,
    MeasuredRowHeightOptions,
    MeasuredRowGeometry,
} from "@persephone-ui/render-grid";

// --- primitives -----------------------------------------------------------

export { Observable, Model, AsyncRef } from "@persephone-ui/render-grid";
export type { Unsubscribe, Listener, StateUpdate } from "@persephone-ui/render-grid";
export { Subscription } from "./core/events.js";
export type { SubscriptionCallback, SubscriptionHandle } from "./core/events.js";
export { recordsToCsv, csvToRecords } from "./core/csv.js";
export type { CsvStringifyOptions } from "./core/csv.js";

// The engine's types (its render/types.ts), all of them.
export type {
    RenderedCell,
    RenderInfoObject,
    RenderCellKey,
    RenderInfoCellObject,
    RenderRange,
    RenderCell,
    RenderPoint,
    RenderSize,
    RenderSizeOptional,
    Percent,
    ElementLength,
    LengthFunc,
    RenderCellMap,
    RowAlign,
    RenderRect,
    RenderLength,
    AdjustRenderRangeFunc,
    CellStyle,
    RerenderInfoPrepared,
    RerenderInfo,
    RenderedRange,
    RenderInnerSize,
    RenderInput,
    RenderInputPrepared,
    RecycleFunc,
    CellReuseKey,
    SetReuseKeyFunc,
    RenderCellParams,
    RenderCellFunc,
    RenderData,
    CalcRenderInfoInput,
} from "@persephone-ui/render-grid";

export * from "./types.js";

/** Bumped on release; `AVGrid.version` and the docs both quote it. */
export const version = "0.1.0";

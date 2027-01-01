/**
 * Public entry point of `@persephone-ui/render-grid` — the virtualization engine under `av-grid`.
 *
 * `RenderGrid` is the headline export: it lays out a two-axis grid of absolutely positioned
 * cells and draws only the ones in view, so a list or a grid of 100,000 rows costs what its
 * viewport costs.
 *
 * ```js
 * import { RenderGrid, applyCellStyle } from "@persephone-ui/render-grid";
 * const grid = new RenderGrid(host, {
 *     rowCount: 100_000,
 *     height: "100%",
 *     columnCount: 1,
 *     rowHeight: 24,
 *     columnWidth: () => "100%",
 *     renderCell: (p) => {
 *         const el = p.previous ?? p.recycle?.() ?? document.createElement("div");
 *         applyCellStyle(el, p.style);
 *         el.textContent = `Row ${p.row}`;
 *         return el;
 *     },
 * });
 * ```
 *
 * The engine has no stylesheet and no dependencies. `av-grid` depends on this package at the
 * same version and re-exports everything below except `minColumnWidth`, `getLength` and `getStarts`.
 *
 * Everything reachable from this file is public API and documented in `docs/api.md` of this
 * package. Everything else is internal and may change without notice.
 */

// --- the engine -----------------------------------------------------------

export { RenderGrid } from "./render/RenderGrid.js";
export type {
    RenderGridShellOptions,
    RenderGridStats,
} from "./render/RenderGrid.js";

export {
    RenderGridModel,
    defaultRowHeight,
    defaultColumnWidth,
} from "./render/RenderGridModel.js";
export type {
    RenderGridOptions,
    RenderGridElements,
    RenderGridState,
} from "./render/RenderGridModel.js";

export { CellPool } from "./render/CellPool.js";
export type { CellPoolStats } from "./render/CellPool.js";

export {
    calcRenderInfo,
    calcScrollOffset,
    calcScrollOffsetX,
    calcScrollOffsetY,
    renderInfoInitialState,
    whiteSpace,
    minColumnWidth,
    getLength,
    getStarts,
} from "./render/renderInfo.js";
export { prepareRerender } from "./render/rerender-check.js";
export { applyCellStyle } from "./render/cellStyle.js";

// --- measured row heights (opt-in companion over the engine) ---------------

export { MeasuredRowGrid } from "./measured/MeasuredRowGrid.js";
export type {
    MeasuredRowGridOptions,
    MeasuredRowCellFunc,
    MeasuredRowCellParams,
} from "./measured/MeasuredRowGrid.js";
export {
    MeasuredRowHeights,
    MEASURED_ROW_DEBOUNCE_MS,
    DEFAULT_MIN_ROW_HEIGHT,
} from "./measured/MeasuredRowHeights.js";
export type {
    MeasuredRowHeightOptions,
    MeasuredRowGeometry,
} from "./measured/MeasuredRowHeights.js";

// --- primitives -----------------------------------------------------------

export { Observable, Model } from "./core/observable.js";
export type { Unsubscribe, Listener, StateUpdate } from "./core/observable.js";
export { AsyncRef } from "./core/AsyncRef.js";

export * from "./render/types.js";

/** Bumped on release, in lockstep with `av-grid`; `scripts/sync-version.mjs` writes it. */
export const version = "0.1.1";

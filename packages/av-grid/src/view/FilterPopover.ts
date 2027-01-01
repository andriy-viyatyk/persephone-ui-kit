import { Popover } from "@persephone-ui/core";
import { isBuiltInType } from "../filterCondition.js";
import type { FilterInput } from "../filterOps.js";
import { shownName } from "../gridUtils.js";
import type { AVGridModel } from "../model/AVGridModel.js";
import type { Filter, Point } from "../types.js";
import { ConditionFilter } from "./ConditionFilter.js";
import type { FilterContent } from "./filterFrame.js";
import { OwnFilter } from "./OwnFilter.js";

export interface ShowFilterPopoverOptions {
    /**
     * Where it opens: an element or a point. Without it, at the funnel in the header of the column. Never a cell with data:
     * cells are used again for other rows.
     */
    anchor?: Element | Point;
}

const FUNNEL = '[data-type="filter-button"]';

/** The header cell of a column, when it is drawn now. */
function headerFor<R>(model: AVGridModel<R>, columnKey: string): Element | undefined {
    const root = model.renderModel?.gridRef.current;
    // Compared and not selected: a key can have every character that a property can.
    if (!root) return undefined;
    return Array.from(root.querySelectorAll('[data-type="header-cell"]')).find((cell) => cell.getAttribute("data-column-key") === columnKey);
}

function funnelFor<R>(model: AVGridModel<R>, columnKey: string): Element | undefined {
    const header = headerFor(model, columnKey);
    return header?.querySelector(FUNNEL) ?? header;
}

/**
 * Header cells are used again too. After scrolling sideways, the one at which it was opened belongs to another column, or to
 * none, and the column has another one. So an anchor in the header is looked for each time.
 */
function followHeader<R>(model: AVGridModel<R>, columnKey: string, anchor: Element | Point): Element | Point | (() => Element | undefined) {
    if (!(anchor instanceof Element) || !headerFor(model, columnKey)?.contains(anchor)) return anchor;
    return anchor.matches(FUNNEL) ? () => funnelFor(model, columnKey) : () => headerFor(model, columnKey);
}

/**
 * Opens the filter of a column. The promise is fulfilled when it closes, with the filter that was applied, by which the rows
 * are filtered already, or `undefined` when it was only closed.
 */
export function showFilterPopover<R>(
    model: AVGridModel<R>,
    columnKey: string,
    options: ShowFilterPopoverOptions = {},
): Promise<Filter | undefined> {
    const { filters, columns } = model.models;
    const refuse = (...why: unknown[]): Promise<undefined> => {
        console.warn(...why);
        return Promise.resolve(undefined);
    };
    const column = columns.columnByKey(columnKey);
    // A filter stays when its column goes, and is opened from the filter bar.
    if (!column && !filters.isFiltered(columnKey)) {
        const available = model.options.columns.map((c) => String(c.key)).join(", ");
        return refuse(`av-grid: showFilterPopover("${columnKey}") — no such column. Available: ${available}.`);
    }
    const filter = filters.filterOrDefault(columnKey);
    if (!column && filter.type !== undefined && !isBuiltInType(filter.type)) {
        return refuse(
            `av-grid: the filter "${filter.type}" on column "${columnKey}" can't be opened: it is the column's own, and the ` +
                `column is not in the grid any more.`,
        );
    }

    // One at a time. The second one to be applied would undo the first.
    model.flags.filterPopover?.close();

    const anchor = options.anchor ?? funnelFor(model, columnKey);
    if (!anchor) {
        return refuse(
            `av-grid: showFilterPopover("${columnKey}") — the column is not rendered, so there is nothing to open it at. ` +
                `Pass an anchor element or a point.`,
        );
    }

    let applied: Filter | undefined;
    const onApply = (changed: Filter): void => {
        filters.applyFilter(changed);
        applied = filters.filterFor(columnKey);
        popover.close();
    };
    // Only the list has more to show in a larger popover.
    const showInput = (input: FilterInput): void => {
        popover.root.style.height = "";
        popover.update({ resizable: input === "values" || undefined });
    };

    let content: FilterContent;
    if (column?.filter) {
        try {
            content = new OwnFilter<R>({ column, definition: column.filter, filter, onApply, onClose: () => popover.close() });
        } catch (error) {
            return refuse(`av-grid: the "${column.filter.name}" filter on column "${columnKey}" failed to build its body:`, error);
        }
    } else {
        content = new ConditionFilter<R>({ model, filter, column, onApply, onInputChange: showInput });
    }

    const root = model.renderModel?.gridRef.current ?? undefined;
    // An element beside the grid, such as a tag in a filter bar, tells itself when it is gone: there the filter opens also while the grid is hidden.
    const isInGrid = !(anchor instanceof Element) || root?.contains(anchor);

    let popover: Popover;
    const closed = new Promise<Filter | undefined>((resolve) => {
        popover = new Popover({
            content: content.element,
            label: shownName(filter.columnName, columnKey),
            within: isInGrid ? root : undefined, // the header can't tell that the grid is hidden, and a point neither
            onClose: () => {
                // Before anything of the page, which may throw: otherwise the next click on the funnel would close and not open.
                if (model.flags.filterPopover?.close === close) {
                    model.flags.filterPopover = undefined;
                    model.update({ rows: [0] });
                }
                try {
                    content.dispose();
                } catch (error) {
                    console.warn(`av-grid: the filter body of column "${columnKey}" threw in dispose:`, error);
                }
                popover.dispose();
                resolve(applied);
            },
        });
    });
    const close = () => popover.close();
    popover!.root.classList.add("pk-grid-filter-popover");
    popover!.root.dataset.name = "grid-filter";
    if (content instanceof ConditionFilter) showInput(content.input);

    // The funnel is lit while its filter is open.
    model.flags.filterPopover = { columnKey, close };
    model.update({ rows: [0] });
    popover!.open(followHeader(model, columnKey, anchor));
    content.focus();
    return closed;
}

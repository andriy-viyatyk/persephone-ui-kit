import type { Column, Filter, FilterBody, FilterDefinition } from "../types.js";
import { filterFrame, type FilterContent } from "./filterFrame.js";

export interface OwnFilterOptions<R> {
    column: Column<R>;
    definition: FilterDefinition<R>;
    /** The filter that is set, or one without a value. */
    filter: Filter;
    /** Without a value it removes the filter. */
    onApply: (filter: Filter) => void;
    onClose: () => void;
}

/**
 * A filter that the page has written: its element, with the buttons of the grid. "Apply" can always be clicked, because
 * only the page knows whether its value means anything; an empty one removes the filter.
 */
export class OwnFilter<R> implements FilterContent {
    readonly element: HTMLElement;
    private readonly body: FilterBody;

    constructor({ column, definition, filter, onApply, onClose }: OwnFilterOptions<R>) {
        const apply = (value: unknown) => onApply({ ...filter, value });
        this.body = definition.create({ column, value: filter.value, filter, apply, close: () => onClose() });
        const { body } = this;
        const failed = `av-grid: the "${definition.name}" filter on column "${String(column.key)}" returned no`;
        if (!(body?.element instanceof HTMLElement)) {
            throw new Error(`${failed} element from \`create()\`. Return { element, getValue }.`);
        }
        if (typeof body.getValue !== "function") {
            throw new Error(`${failed} \`getValue\` from \`create()\`. It is what Apply reads.`);
        }
        const place = document.createElement("div");
        place.className = "pk-grid-filter-body";
        place.append(body.element);
        this.element = filterFrame([place], { apply: () => apply(body.getValue()), clear: () => apply(undefined) }).element;
    }

    focus(): void {
        const { element, focus } = this.body;
        if (focus) {
            this.body.focus!();
            return;
        }
        (element.querySelector<HTMLElement>("input, select, textarea, button, [tabindex]") ?? element).focus();
    }

    dispose(): void {
        this.body.dispose?.();
        this.element.remove();
    }
}

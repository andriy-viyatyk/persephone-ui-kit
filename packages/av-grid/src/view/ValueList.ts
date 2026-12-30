import { MultiList, type ListItem } from "@persephone-ui/core";

/** Its value is a number that stands for the value of the cells, which can be of any type. */
export interface ValueItem extends ListItem {
    value: number;
    /** "(empty)", "(null)": the label isn't what the cells show. */
    isUnnamed?: boolean | undefined;
}

/** The list with checkboxes in the filter of a column. */
export class ValueList extends MultiList<ValueItem> {
    /** How many the search has found. */
    get foundCount(): number {
        return this.shown.length;
    }

    protected override showItem(row: HTMLElement, item: ValueItem): void {
        super.showItem(row, item);
        row.toggleAttribute("data-unnamed", item.isUnnamed ?? false);
    }
}

/**
 * How the page wants the columns arranged, beside what the user has made of it: their order, widths, and which are hidden.
 * From the difference follows what "Reset" does, and what `persistColumns` stores: a column that the user hasn't touched
 * follows the page, also when the page gives it another width later.
 */
import { edgeOf, orderedKeys, withColumnState } from "../columnState.js";
import { columnsEqual, gatherByGroup } from "../gridUtils.js";
import type { Column, ColumnState, FilterStorage, PersistColumnsOptions } from "../types.js";
import { validateColumnState } from "../validate.js";
import type { AVGridModel } from "./AVGridModel.js";

const VERSION = "1";

export const columnsStorageKey = (name: string): string => `Columns-${name}`;

/** One column as the page wrote it. */
interface Own {
    key: string;
    width: Column["width"];
    hidden: boolean | undefined;
}

/** In the storage: only what differs from the page. With another order the columns are all there, in that order. */
interface Stored {
    version: typeof VERSION;
    isOrdered: boolean;
    columns: ColumnState[];
}

const keyOf = (column: Column<any>): string => String(column.key);
const ownOf = (column: Column<any>): Own => ({ key: keyOf(column), width: column.width, hidden: column.hidden });

export class ColumnArrangement<R> {
    private own: Own[];

    /** Gives the columns of the options what the user has made of them on the last visit. */
    constructor(private readonly model: AVGridModel<R>) {
        const { options } = model;
        this.own = options.columns.map(ownOf);
        options.columns = this.withStored(options.columns);
    }

    /**
     * The page gives columns. What it has changed counts as the page's own; what is as it was before stays the user's. So a
     * page that sends back what `onColumnsChange` told it, with one column changed, doesn't take away what "Reset" returns to.
     */
    take(given: Column<R>[]): Column<R>[] {
        const current = this.model.options.columns;
        if (columnsEqual(gatherByGroup(given), current)) return given;

        const before = new Map(current.map((column) => [keyOf(column), column]));
        const ownBefore = new Map(this.own.map((own) => [own.key, own]));
        const own = given.map((column) => {
            const last = before.get(keyOf(column));
            const known = ownBefore.get(keyOf(column));
            if (!last || !known) return ownOf(column);
            return {
                key: known.key,
                width: column.width === last.width ? known.width : column.width,
                hidden: Boolean(column.hidden) === Boolean(last.hidden) ? known.hidden : column.hidden,
            };
        });
        const isSameOrder = sameOrder(given.map(keyOf), current.map(keyOf));
        const order = isSameOrder ? orderedKeys(given.map(keyOf), this.own.map(({ key }) => key)) : given.map(keyOf);
        const byKey = new Map(own.map((one) => [one.key, one]));
        this.own = order.map((key) => byKey.get(key)!);
        // Columns that come later, for example with the first rows
        return given.some((column) => !before.has(keyOf(column))) ? this.withStored(given) : given;
    }

    /** Whether the user has changed something. Columns that the user has added are nobody's arrangement. */
    get isChanged(): boolean {
        const { columns } = this.model.options;
        const own = new Map(this.own.map((one) => [one.key, one]));
        return (
            columns.some((column) => {
                const known = own.get(keyOf(column));
                return known !== undefined && (known.width !== column.width || Boolean(known.hidden) !== Boolean(column.hidden));
            }) || !this.isInOwnOrder
        );
    }

    /** The columns that are there now, arranged as the page did it. */
    reset(): Column<R>[] {
        const own = new Map(this.own.map((one) => [one.key, one]));
        return withColumnState(
            this.model.options.columns,
            this.own.map(({ key }) => ({ key })),
        ).map((column) => {
            const known = own.get(keyOf(column));
            return known ? { ...column, width: known.width, hidden: known.hidden } : column;
        });
    }

    /** After the user has changed something, and not during it: a drag of an edge has many steps. */
    save(): void {
        const { persistColumns, columns } = this.model.options;
        const storage = storageOf(persistColumns);
        if (!storage || !persistColumns) return;
        const key = columnsStorageKey(persistColumns.name);
        try {
            if (!this.isChanged) {
                storage.removeItem(key);
                return;
            }
            const own = new Map(this.own.map((one) => [one.key, one]));
            const isOrdered = !this.isInOwnOrder;
            const states = columns.flatMap((column): ColumnState[] => {
                const known = own.get(keyOf(column));
                if (!known) return [];
                const state: ColumnState = { key: known.key };
                if (known.width !== column.width) state.width = column.width;
                if (Boolean(known.hidden) !== Boolean(column.hidden)) state.hidden = Boolean(column.hidden);
                return isOrdered || Object.keys(state).length > 1 ? [state] : [];
            });
            const stored: Stored = { version: VERSION, isOrdered, columns: states };
            storage.setItem(key, JSON.stringify(stored));
        } catch (error) {
            // It is full, or takes nothing in a private window. Only remembering doesn't work then.
            console.warn("av-grid: could not store the columns:", error);
        }
    }

    /** By their edges, because that is where they are drawn, wherever a hidden one was written. */
    private get isInOwnOrder(): boolean {
        const { columns } = this.model.options;
        const edges = new Map(columns.map((column) => [keyOf(column), edgeOf(column)]));
        const byEdge = (keys: string[]) => keys.filter((key) => edges.has(key)).sort((a, b) => edges.get(a)! - edges.get(b)!);
        return sameOrder(byEdge(columns.map(keyOf)), byEdge(this.own.map(({ key }) => key)));
    }

    private withStored(columns: Column<R>[]): Column<R>[] {
        const stored = this.read();
        if (!stored) return columns;
        const states = new Map(stored.columns.map((state) => [state.key, state]));
        const order = stored.isOrdered ? [...states.keys()] : columns.map(keyOf);
        const fixed = new Set(columns.filter((column) => column.hideable === false).map(keyOf));
        const result = withColumnState(
            columns,
            // `hideable: false` may be newer than what is stored.
            order.map((key) => ({ ...(states.get(key) ?? { key }), ...(fixed.has(key) ? { hidden: undefined } : undefined) })),
        );
        // Those that were left in view may be gone from the page.
        return gatherByGroup(result.some((column) => !column.hidden) ? result : columns);
    }

    private read(): Stored | undefined {
        const { persistColumns } = this.model.options;
        const storage = storageOf(persistColumns);
        if (!storage || !persistColumns) return undefined;
        const key = columnsStorageKey(persistColumns.name);
        try {
            const stored = JSON.parse(storage.getItem(key) ?? "null") as Stored | null;
            if (stored?.version !== VERSION) return undefined;
            validateColumnState(stored.columns);
            return stored;
        } catch (error) {
            console.warn(`av-grid: could not read the columns from ${key}:`, error);
            return undefined;
        }
    }
}

function storageOf(persist: PersistColumnsOptions | undefined): FilterStorage | undefined {
    try {
        return persist && (persist.storage ?? localStorage);
    } catch {
        return undefined; // a page in a sandbox may not even ask for it
    }
}

/** Whether those that are in both stand in the same order. */
function sameOrder(a: readonly string[], b: readonly string[]): boolean {
    const inA = new Set(a);
    const inB = new Set(b);
    const left = a.filter((key) => inB.has(key));
    const right = b.filter((key) => inA.has(key));
    return left.every((key, index) => key === right[index]);
}

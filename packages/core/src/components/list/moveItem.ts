import type { Drop } from "./rowDrag.js";
import type { ListItem } from "./ListBase.js";

/** An item of a list, or of a tree, where it holds others. */
interface Movable {
    value: string | number;
    items?: Movable[] | undefined;
}

/**
 * The items after a drop of one or several: `onDrop: (drop) => tree.update({ items: (items = moveItem(items, drop)) })`. An item that comes
 * from another list is put in; the page takes it out there. The old array stays as it is.
 */
export function moveItem<Item extends Movable>(
    items: Item[],
    { item, items: dragged, target, place }: Pick<Drop<Item & ListItem>, "item" | "target" | "place"> & Partial<Pick<Drop<Item & ListItem>, "items">>,
): Item[] {
    const values = dragged ?? (item ? [item] : []);
    if (values.length === 0 || values.some(({ value }) => value === target?.value)) return items;
    // The page may have more in its item than the list was given.
    const moving = values.map((one) => find(items, one.value) ?? one);
    const without = values.reduce((rest, { value }) => change(rest, value, () => []), items);
    if (!target) return [...without, ...moving];
    if (!find(without, target.value)) return items;
    return change(without, target.value, (found) => {
        if (place === "before") return [...moving, found];
        if (place === "after") return [found, ...moving];
        return [{ ...found, items: [...(found.items ?? []), ...moving] }];
    });
}

function find<Item extends Movable>(items: Item[], value: Movable["value"]): Item | undefined {
    for (const item of items) {
        const found = item.value === value ? item : find((item.items ?? []) as Item[], value);
        if (found) return found;
    }
    return undefined;
}

/** Puts what `replace` returns in the place of one item. Items that don't hold it stay the same objects. */
function change<Item extends Movable>(items: Item[], value: Movable["value"], replace: (item: Item) => Item[]): Item[] {
    if (!find(items, value)) return items;
    return items.flatMap((item) => {
        if (item.value === value) return replace(item);
        const inner = item.items as Item[] | undefined;
        const changed = inner && change(inner, value, replace);
        return changed === inner ? [item] : [{ ...item, items: changed }];
    });
}

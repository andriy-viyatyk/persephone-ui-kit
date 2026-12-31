/**
 * The grid's context menu: what right-clicking offers, and the two ways a host can change it.
 *
 * ```js
 * // Nothing at all — right-click a cell and get Copy / Paste / Insert / Delete.
 * AVGrid.create(el, { rows });
 *
 * // Your own items, above the built-in ones.
 * getContextMenuItems: (e) => [{ label: `Open ${e.rowKey}`, onClick: () => open(e.row) }]
 *
 * // Your own menu instead, given the point and the items the grid would have shown.
 * onGridContextMenu: (e, items) => myMenu.show(e.x, e.y, items)
 * ```
 *
 * Ported from `AVGrid/model/ContextMenuModel.tsx`, which the plan deferred past v1 because its
 * only hard dependency was Persephone's app shell — it called `showAppPopupMenu`, a function
 * that reaches for the running application's popup layer. `Menu` replaced that, so the port is
 * the rest of the file: the item list, the labels that count what the selection covers, and the
 * rule that an open editor gets the browser's own menu instead of the grid's.
 *
 * It is a function here, not a model. The reference class held no state — it subscribed to one
 * event and built an array — and the menu it opens is view code, which the model layer
 * deliberately does not import.
 *
 * Three divergences from the reference, all in `plan-done-01.md`'s decision log:
 *
 * 1. **Insert is never disabled.** There, inserting into a sorted or filtered grid was offered
 *    greyed out with `Filtered or Sorted` where the shortcut goes. Here `addRows` freezes the
 *    row order instead, so the row lands where the user put it and the item just works.
 * 2. **The custom items get the whole event**, not just the selected rows — a header right-click
 *    can be told apart from a cell one, and the point is there for a host drawing its own menu.
 * 3. **`onGridContextMenu` replaces the menu rather than suppressing it.** The reference had no
 *    equivalent; this is the hook the scope note in `goal.md` asked for, and it receives the
 *    generated items so a host menu can offer the same actions without rebuilding them.
 */

import { isChromeColumn } from "../gridUtils.js";
import type { AVGridModel } from "../model/AVGridModel.js";
import type { AVGridOptions } from "../options.js";
import type { GridContextMenuEvent, MenuItem } from "../types.js";
import { Menu, texts } from "@persephone-ui/core";
import { gridTexts } from "../texts.js";

/** Give the grid's own items, and those in their submenus, the icons of the host. */
function setIcons(items: MenuItem[], icons: AVGridOptions["menuIcons"]): void {
    if (!icons) return;
    for (const item of items) {
        if (item.id !== undefined && item.id in icons) item.icon = icons[item.id];
        if (item.items) setIcons(item.items, icons);
    }
}

/**
 * The items the grid would show for this event.
 *
 * Exported because `onGridContextMenu` receives them and a host may want to filter or reorder
 * them, and because it is the honest way to test what the menu offers without opening one.
 *
 * **Every built-in item carries a stable `id`, prefixed `pk-grid-`** — `pk-grid-copy`, `pk-grid-paste`,
 * `pk-grid-insert-rows`, and the rest; all of them are in `docs/selection.md` and it is public contract,
 * so renaming one is a breaking change. A host drawing its own menu matches on the id rather
 * than the label, because the labels are counted and pluralised (`Insert 3 rows`) and a host
 * that re-icons the items has nothing else to match on. The prefix is load-bearing twice over:
 * host items from `getContextMenuItems` share this array and `id` is what the menu uses for
 * nothing else, but a page may look an item up by it — and `item.id?.startsWith("pk-grid-")` is a
 * usable test for "this is the library's own item".
 */
export function gridContextMenuItems<R>(
    model: AVGridModel<R>,
    e: GridContextMenuEvent<R>,
): MenuItem[] {
    const options = model.options;
    const { copyPaste, structure } = model.models;
    const { rows, columns } = e.selectedCount;
    const noun = options.rowNoun ?? gridTexts.row;

    const items: MenuItem[] = [];

    // Host items first, above the built-in group — the reference's order, and the right one: an
    // action specific to this grid is what the user came to the menu for.
    const custom = options.getContextMenuItems?.(e) ?? [];
    items.push(...custom);

    if (e.target === "header" && e.column) {
        const columnKey = String(e.column.key);
        items.push(
            {
                id: "pk-grid-insert-column",
                label: gridTexts.insertColumn,
                icon: "plus",
                startGroup: custom.length > 0,
                invisible: !structure.canAddColumns || isChromeColumn(e.column),
                // By key, not by the header's display index: `addColumns` indexes the host's
                // own column list, which the checkbox column is not in.
                onClick: () => {
                    const at = options.columns.findIndex(
                        (c) => String(c.key) === columnKey,
                    );
                    structure.addBlankColumns(1, at < 0 ? undefined : at);
                },
            },
            {
                id: "pk-grid-delete-column",
                label: gridTexts.deleteColumn,
                icon: "delete",
            danger: true,
                invisible: !structure.canDeleteColumns || isChromeColumn(e.column),
                onClick: () => structure.deleteColumns([columnKey]),
            },
        );
        setIcons(items.slice(custom.length), options.menuIcons);
        return items.filter((i) => !i.invisible);
    }

    if (e.target !== "cell" || rows === 0) {
        return items.filter((i) => !i.invisible);
    }

    items.push(
        {
            id: "pk-grid-copy",
            label: gridTexts.copy,
            icon: "copy",
            hotKey: "Ctrl+C",
            startGroup: custom.length > 0,
            invisible: !copyPaste.enabled,
            onClick: () => void copyPaste.copySelection(),
        },
        {
            id: "pk-grid-copy-as",
            label: gridTexts.copyAs,
            icon: "copy",
            invisible: !copyPaste.enabled,
            items: [
                {
                    id: "pk-grid-copy-as-headers",
                    label: gridTexts.copyWithHeaders,
                    hotKey: "Ctrl+Shift+C",
                    onClick: () => void copyPaste.copySelection("copyWithHeaders"),
                },
                {
                    id: "pk-grid-copy-as-json",
                    label: gridTexts.copyAsJson,
                    onClick: () => void copyPaste.copySelection("copyAsJson"),
                },
                {
                    id: "pk-grid-copy-as-html",
                    label: gridTexts.copyAsTable,
                    onClick: () => void copyPaste.copySelection("copyAsHtmlTable"),
                },
            ],
        },
        {
            id: "pk-grid-paste",
            label: gridTexts.paste,
            icon: "paste",
            hotKey: "Ctrl+V",
            // The clipboard read needs a permission the async API only grants from a user
            // gesture, and a menu click is one — see `CopyPasteModel.paste`.
            invisible: !copyPaste.enabled || !options.editable,
            onClick: () => void copyPaste.paste(),
        },
        {
            id: "pk-grid-insert-rows",
            label: gridTexts.insertRows(rows, noun),
            icon: "plus",
            hotKey: "Ctrl+Insert",
            startGroup: true,
            invisible: !structure.canAddRows,
            onClick: () => structure.insertRowsAtSelection(),
        },
        {
            id: "pk-grid-add-rows",
            label: gridTexts.addRows(rows, noun),
            icon: "plus",
            hotKey: rows === 1 ? gridTexts.onLastRow : undefined,
            invisible: !structure.canAddRows,
            onClick: () => structure.addBlankRows(rows),
        },
        {
            id: "pk-grid-delete-rows",
            label: gridTexts.deleteRows(rows, noun),
            icon: "delete",
            danger: true,
            hotKey: "Ctrl+Delete",
            invisible: !structure.canDeleteRows,
            onClick: () => structure.deleteSelectedRows(),
        },
        {
            id: "pk-grid-insert-columns",
            label: gridTexts.insertColumns(columns),
            icon: "plus",
            hotKey: "Ctrl+Shift+Insert",
            startGroup: true,
            invisible: !structure.canAddColumns,
            onClick: () => structure.insertColumnsAtSelection(),
        },
        {
            id: "pk-grid-add-columns",
            label: gridTexts.addColumns(columns),
            icon: "plus",
            invisible: !structure.canAddColumns,
            onClick: () => structure.addBlankColumns(columns),
        },
        {
            id: "pk-grid-delete-columns",
            label: gridTexts.deleteColumns(columns),
            icon: "delete",
            danger: true,
            hotKey: "Ctrl+Shift+Delete",
            invisible: !structure.canDeleteColumns,
            onClick: () => structure.deleteSelectedColumns(),
        },
    );

    setIcons(items.slice(custom.length), options.menuIcons);

    // Filtered here rather than left to the menu, because these are also what a host's own menu
    // receives — and a host should not have to know what `invisible` means to draw them.
    return items.filter((i) => !i.invisible);
}

/**
 * Build the event object for a right-click.
 *
 * `selection` is a lazy getter: the built-in items need only the counts, and a grid with
 * 100,000 rows selected would otherwise copy 100,000 references on every right-click.
 */
export function gridContextMenuEvent<R>(
    model: AVGridModel<R>,
    e: MouseEvent,
    hit:
        | { target: "cell"; rowIndex: number; colIndex: number }
        | { target: "header"; colIndex: number }
        | { target: "grid" },
): GridContextMenuEvent<R> {
    const focus = model.models.focus;
    let cachedSelection: ReturnType<typeof focus.getGridSelection> | undefined;
    let resolved = false;

    const base = {
        x: e.clientX,
        y: e.clientY,
        target: hit.target,
        selectedCount: focus.selectedCount,
        event: e,
        get selection() {
            if (!resolved) {
                resolved = true;
                cachedSelection = focus.getGridSelection();
            }
            return cachedSelection;
        },
    };

    if (hit.target === "header") {
        return { ...base, column: model.data.columns[hit.colIndex] };
    }
    if (hit.target === "cell") {
        const context = model.cellContext(hit.rowIndex, hit.colIndex);
        return {
            ...base,
            column: context?.column,
            row: context?.row,
            rowKey: context?.rowKey,
            rowIndex: hit.rowIndex,
            colIndex: hit.colIndex,
        };
    }
    return base;
}

/**
 * Open the grid's context menu, or hand the event to the host that asked to draw its own.
 *
 * Returns whether the browser's menu was suppressed — `false` means nothing was shown and the
 * platform menu should be left alone, which is what a right-click on an open editor wants.
 */
export function showGridContextMenu<R>(
    model: AVGridModel<R>,
    event: GridContextMenuEvent<R>,
): boolean {
    const items = gridContextMenuItems(model, event);

    const onGridContextMenu = model.options.onGridContextMenu;
    if (onGridContextMenu) {
        onGridContextMenu(event, items);
        return true;
    }

    if (!items.length) return false;

    // One at a time, and closed on `destroy()`: the menu isn't in the grid. Not by its type, so that the models don't
    // know the views.
    model.flags.contextMenu?.close();
    // The menu goes where the focus is: into an open dialog, because the rest of the page can't be used. And after it the
    // keyboard is in the grid.
    const root = model.renderModel?.gridRef.current;
    if (root && !root.contains(root.ownerDocument.activeElement)) root.focus({ preventScroll: true });
    const menu = new Menu({
        items,
        search: texts.search,
        onClose: () => {
            if (model.flags.contextMenu === open) model.flags.contextMenu = undefined;
        },
    });
    const open = { close: () => menu.close() };
    model.flags.contextMenu = open;
    menu.open({ x: event.x, y: event.y });
    return true;
}

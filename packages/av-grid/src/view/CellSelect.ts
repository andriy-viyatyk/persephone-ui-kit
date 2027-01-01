/**
 * The options editor — used when a column carries `options`.
 *
 * ```ts
 * // Nothing new to write: a column with `options` gets this editor.
 * AVGrid.create("#host", {
 *     rows,
 *     editable: true,
 *     columns: [
 *         { key: "status", options: ["open", "pending", "closed"] },   // pick one
 *         { key: "city", options: knownCities, freeText: true },       // or type your own
 *     ],
 * });
 * ```
 *
 * **One editor, two modes.** The text is typed *in the cell*, into an input that sits where the
 * value was — exactly where `CellInput` puts it — and the list under it is a filtered view of the
 * options driven by that text. There is no search box in the popup: the cell *is* the search box,
 * and the focus never leaves it. What differs is what a commit takes:
 *
 * - **strict** (the default) — only an option, or empty to clear. After every keystroke the best
 *   match is highlighted (an exact match, case-sensitive then not, else the first in list order),
 *   and Enter or Tab commits it. Text matching nothing is never written: Enter does nothing (the
 *   input is marked `aria-invalid`), Tab cancels and moves on, and leaving the cell keeps the old
 *   value unless the text *is* an option — a prefix is never auto-picked on the way out.
 * - **suggest** (`freeText: true`) — nothing is highlighted while typing, so Enter keeps what was
 *   typed. An option is taken only when the user arrowed to it, clicked it, or typed its name
 *   (case-insensitively); anything else commits as typed. With no matching suggestion the popup
 *   hides and the editor is a plain text box.
 *
 * **Why it is not a `Select` of the kit.** There the field shows a value, and is typed in only to search. Here the text *is*
 * what is entered, as in every other cell. The list and the popover are the kit's. The list knows an option by its *place*,
 * so a number or a `Date` stays one, which `defaultValidate`'s check against `column.options` needs.
 *
 * **The popup never takes the focus.** A press outside is told to the editor before the press does anything, because one on
 * another cell moves the focus of the grid, which would end the edit first.
 *
 * `Column.options` may be an array, a function, or a function returning a promise. All three
 * resolve on every open, so a column can look its choices up when the cell is opened rather than
 * at definition time; the user may type while a promise is pending.
 *
 * Listeners are bound to elements created for this one edit and discarded with it, which the
 * root-delegation invariant allows: it is about pooled elements.
 */

import { Popover, widestRow } from "@persephone-ui/core";
import { isImeKey, isTabKey } from "../core/keys.js";
import { activeElementOf } from "../core/utils.js";
import type { EditorContext, MountedCellEditor } from "../types.js";
import { caretIndexAt } from "./CellInput.js";
import { iconHtml } from "./icons.js";
import { OptionList, type Option } from "./OptionList.js";

const MAX_ROWS = 12;

/** A press outside is reported, and doesn't close it: that ends the edit, which takes the popover with it. */
class OptionsPopover extends Popover {
    constructor(
        content: Node,
        private readonly onPressOutside: () => void,
    ) {
        super({ content, matchWidth: true, takesFocus: false });
        const { root } = this;
        root.classList.add("pk-select-list", "pk-grid-options");
        root.removeAttribute("role"); // the list in it has one
        // `mousedown`, not `pointerdown`: moving the focus is mousedown's default action.
        root.addEventListener("mousedown", (event) => event.preventDefault());
    }

    override closeByPress(): boolean {
        this.onPressOutside();
        return true;
    }
}

function label(value: unknown): string {
    return value === null || value === undefined ? "" : String(value);
}

/** What ending the edit should do — or `stay`, for a strict Enter with nothing to commit. */
type Decision = { kind: "commit"; value: unknown } | { kind: "keep" } | { kind: "stay" };

export function createCellSelect<R>(ctx: EditorContext<R>): MountedCellEditor {
    const freeText = ctx.column.freeText === true;
    // On a type-to-edit `ctx.value` is the character that started it, not the cell's value.
    const typed = ctx.openedBy === "typing";
    const current = typed ? (ctx.row as any)[ctx.column.key] : ctx.value;
    const currentLabel = label(current);

    const element = document.createElement("div");
    element.className = "pk-grid-cell-editor pk-grid-cell-select";
    element.setAttribute("data-type", "cell-editor");
    if (freeText) element.setAttribute("data-free-text", "");
    element.innerHTML =
        `<input class="pk-grid-cell-select-input" type="text" autocomplete="off" spellcheck="false">` +
        `<span class="pk-grid-cell-select-caret" aria-hidden="true">${iconHtml("chevron-down")}</span>`;
    const input = element.firstElementChild as HTMLInputElement;
    const caret = element.lastElementChild as HTMLElement;
    input.value = typed ? label(ctx.value) : currentLabel;

    const list = new OptionList({
        maxRows: MAX_ROWS,
        scrollbar: "always",
        selectable: false, // one click takes it
        onOpenItem: (option) => finish(commitOf(values[option.value])),
    });
    const content = document.createDocumentFragment();
    content.append(list.mount());
    const popover = new OptionsPopover(content, () => leave());

    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", list.listId);

    /** Resolved options in list order — plus, in strict mode, the cell's own value first. */
    let values: unknown[] = [];
    /** `label(values[i]).toLowerCase()`, computed once per fill rather than per keystroke. */
    let lowered: string[] = [];
    /** Options from a promise that has not settled yet. */
    let pending = false;
    /** No keystroke yet — the open-time highlight (the current value) still stands. */
    let pristine = !typed;
    /** The edit has begun, so the popup may be shown. */
    let isShown = false;
    let done = false;
    let disposed = false;

    // =========================================================================================
    // The list
    // =========================================================================================

    function fill(resolved: unknown, settled: boolean): void {
        if (disposed) return;
        pending = !settled;
        const options = Array.isArray(resolved) ? [...resolved] : [];
        // Strict: the cell's own value first when it is not among the choices, so opening the
        // editor never silently changes what the cell holds. Suggest: the text box already holds
        // it, and offering it back as a suggestion would only repeat it.
        values =
            freeText || options.some((v) => label(v) === currentLabel)
                ? options
                : [current, ...options];
        lowered = values.map((v) => label(v).toLowerCase());

        const items = values.map((v, index): Option => ({ value: index, label: label(v) }));
        const selected = values.findIndex((v) => label(v) === currentLabel);
        // The text is applied to them, also when they arrive while the user is typing.
        list.update({ items, value: selected >= 0 ? selected : null, loading: pending });
        popover.root.querySelector(".pk-select-widest")?.remove();
        popover.root.prepend(widestRow(items));

        if (pristine) {
            // Opened by key or pointer, nothing typed: the whole list, with the current value highlighted.
            list.highlightAt(selected);
            if (selected >= 0) list.scrollTo(selected, "center");
        } else {
            highlightForText();
        }
        sync();
    }

    /** The keystroke rule: what is highlighted after the text changed. */
    function highlightForText(): void {
        const text = input.value.trim();
        if (freeText || !text) {
            // Suggest never pre-picks — Enter must keep what was typed. Strict with no text has
            // nothing to match, and Enter then clears.
            list.highlightAt(-1);
            return;
        }
        const visible = list.found;
        let index = visible.findIndex((item) => item.label === text);
        if (index < 0) {
            const lower = text.toLowerCase();
            index = visible.findIndex((item) => lowered[item.value] === lower);
        }
        if (index < 0) index = visible.length ? 0 : -1;
        list.highlightAt(index);
    }

    /** Shows or hides the popup, and says on the input what a screen reader has to know. */
    function sync(): void {
        if (disposed) return;
        const count = list.found.length;
        // Suggest with nothing to suggest is a plain text box; strict always shows the list,
        // which then says that nothing matches. Outside of the page there is nothing to stand beside.
        const visible = isShown && element.isConnected && (!freeText || count > 0);
        if (visible && !popover.isOpen) popover.open(element);
        else if (!visible) popover.close();
        input.setAttribute("aria-expanded", visible ? "true" : "false");

        const id = visible ? list.highlightId : null;
        if (id) input.setAttribute("aria-activedescendant", id);
        else input.removeAttribute("aria-activedescendant");

        const invalid = !freeText && !pending && count === 0 && input.value.trim() !== "";
        if (invalid) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
    }

    // =========================================================================================
    // Ending the edit
    // =========================================================================================

    /** The option the text names: an exact match first, then a case-insensitive one. */
    function optionNamed(text: string): number {
        const trimmed = text.trim();
        const exact = values.findIndex((v) => label(v) === trimmed);
        if (exact >= 0) return exact;
        return lowered.indexOf(trimmed.toLowerCase());
    }

    function commitOf(value: unknown): Decision {
        // Committing what the cell already holds is keeping it. Cancelling rather than writing
        // it back matters for a strict cell whose value is not among its options: the write
        // would be rejected by `defaultValidate` and reported through `onInvalidEdit` for nothing.
        if (value === current || (label(value) === "" && currentLabel === "")) {
            return { kind: "keep" };
        }
        return { kind: "commit", value };
    }

    function decide(trigger: "enter" | "tab" | "blur"): Decision {
        const text = input.value;
        const active = popover.isOpen ? list.highlighted : undefined;

        if (freeText) {
            if (active) return commitOf(values[active.value]);
            if (text === currentLabel) return { kind: "keep" };
            const named = optionNamed(text);
            // Exactly as typed otherwise — no trim: the text is the value.
            return commitOf(named >= 0 ? values[named] : text);
        }

        if (trigger === "blur") {
            // Leaving never auto-picks: only text that *is* an option, or untouched text.
            if (text === currentLabel) return { kind: "keep" };
            const named = optionNamed(text);
            return named >= 0 ? commitOf(values[named]) : { kind: "keep" };
        }
        if (pending && trigger === "enter") return { kind: "stay" };
        if (active) return commitOf(values[active.value]);
        if (text.trim() === "") return commitOf("");
        return trigger === "enter" ? { kind: "stay" } : { kind: "keep" };
    }

    /** Act on a decision. `e` is the Tab that should move the focus on afterwards. */
    function finish(decision: Decision, e?: KeyboardEvent): void {
        if (done || disposed || decision.kind === "stay") return;
        done = true;
        if (decision.kind === "commit") {
            ctx.setValue(decision.value);
            if (e) ctx.commitAndPass(e);
            else ctx.commit();
        } else {
            ctx.cancel();
            // Cancelled, then moved: `commitAndPass` on a closed edit only hands the key back.
            if (e) ctx.commitAndPass(e);
        }
    }

    /** Focus went elsewhere, or a press landed outside — the blur rule. */
    function leave(): void {
        finish(decide("blur"));
    }

    // =========================================================================================
    // Input
    // =========================================================================================

    function onInput(): void {
        pristine = false;
        list.search(input.value);
        highlightForText();
        sync();
    }

    function onKeyDown(e: KeyboardEvent): void {
        if (isImeKey(e)) {
            e.stopPropagation();
            return;
        }
        switch (e.key) {
            case "ArrowDown":
            case "ArrowUp": {
                e.preventDefault();
                e.stopPropagation();
                if (!popover.isOpen) return;
                if (e.key === "ArrowUp" && list.highlight <= 0) {
                    // Suggest: back above the first suggestion — nothing highlighted, the typed
                    // text stands. Strict stays on the first row; from none, ↑ has nowhere to go.
                    if (freeText) list.highlightAt(-1);
                } else {
                    list.moveBy(e);
                }
                sync();
                return;
            }
            case "PageDown":
            case "PageUp":
                e.preventDefault();
                e.stopPropagation();
                if (!popover.isOpen) return;
                list.moveBy(e);
                sync();
                return;
            case "Enter":
            case "NumpadEnter":
                // Commits without moving.
                e.preventDefault();
                e.stopPropagation();
                finish(decide("enter"));
                return;
            case "Tab":
                // The grid prevents it if it has a cell to move to — see `CellInput`.
                if (isTabKey(e)) finish(decide("tab"), e);
                return;
            case "Escape":
                // Handled here, and prevented: inside a modal `<dialog>` the default action of
                // Escape closes the dialog, and this key means only "cancel the edit".
                e.preventDefault();
                finish({ kind: "keep" });
                return;
            default:
                // Everything else is the text's — the caret keys, Space, the clipboard keys.
                e.stopPropagation();
        }
    }

    function onBlur(): void {
        if (done || disposed) return;
        // The window lost focus (another app, devtools): the input is still the active element
        // and will be again. Only a blur that moved the focus *within the page* leaves.
        if (activeElementOf(input) === input) return;
        leave();
    }

    /** The grid gives the focus back after it has moved the editor to another cell; meanwhile the popup may have closed. */
    function onFocus(): void {
        sync();
    }

    /** A press inside the editor is editing text, not selecting a range in the grid. */
    function stop(e: Event): void {
        e.stopPropagation();
    }

    function onCaretDown(e: Event): void {
        e.preventDefault();
        if (activeElementOf(input) !== input) input.focus({ preventScroll: true });
    }

    input.addEventListener("input", onInput);
    input.addEventListener("keydown", onKeyDown);
    input.addEventListener("blur", onBlur);
    input.addEventListener("focus", onFocus);
    element.addEventListener("pointerdown", stop);
    element.addEventListener("dblclick", stop);
    caret.addEventListener("mousedown", onCaretDown);
    return {
        element,
        focus: () => {
            input.focus({ preventScroll: true });
            // Where the caret starts is `CellInput`'s rule: a key named the cell, so the value
            // is selected; a click named a place in it; typing put one character there.
            if (ctx.openedBy === "key") {
                input.select();
            } else {
                const end = input.value.length;
                const at =
                    ctx.openedBy === "pointer" && ctx.pointerX !== undefined
                        ? (caretIndexAt(input, ctx.pointerX) ?? end)
                        : end;
                input.setSelectionRange?.(at, at);
            }

            isShown = true;
            if (typed) list.search(input.value);

            const source = ctx.column.options;
            let resolved: unknown;
            try {
                resolved = typeof source === "function" ? source() : (source ?? []);
            } catch (e) {
                console.warn("av-grid: column options failed to resolve:", e);
                resolved = [];
            }
            // Asked for `then`, not for `Promise`: another window or library has its own class.
            if (typeof (resolved as PromiseLike<unknown> | null)?.then === "function") {
                // Empty until it arrives; the input stays live and the list fills underneath.
                fill([], false);
                void Promise.resolve(resolved).then(
                    (options) => fill(options, true),
                    (e) => {
                        console.warn("av-grid: column options failed to resolve:", e);
                        fill([], true);
                    },
                );
            } else {
                fill(resolved, true);
            }
        },
        dispose: () => {
            disposed = true;
            input.removeEventListener("blur", onBlur);
            input.removeEventListener("focus", onFocus);
            input.removeEventListener("input", onInput);
            input.removeEventListener("keydown", onKeyDown);
            element.removeEventListener("pointerdown", stop);
            element.removeEventListener("dblclick", stop);
            caret.removeEventListener("mousedown", onCaretDown);
            popover.dispose();
            list.dispose();
            element.remove();
        },
    };
}

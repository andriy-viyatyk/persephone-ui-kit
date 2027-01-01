import { addLayer, asRestoring, onModalChange, removeLayer, restoreFocus, topModal, type Layer } from "../../floating/layers.js";
import { texts } from "../../texts.js";

export interface ProgressOptions {
    /** What is going on: “Loading stations”. */
    text: string;
    /** A panel, or another element. Without it the whole page is covered. */
    over?: HTMLElement | undefined;
    /** With `over`: what else can't be used meanwhile, for example a toolbar above the panel. It isn't covered. */
    beside?: readonly HTMLElement[] | undefined;
    /** How long the work may take until something is covered, in ms: without it 300, so that short work shows nothing. With 0 it is covered at once. */
    delay?: number | undefined;
    /** Has a button to cancel. `signal` tells the work about it. */
    canCancel?: boolean | undefined;
    /**
     * At the end nothing has the focus, for example because the work has opened another page, and what had it before is hidden. The moment to give it to
     * what is there now.
     */
    onFocusLost?: (() => void) | undefined;
}

/** What the work can say while it runs. */
export interface Progress {
    text: string;
    /** How much is done, from 0 to 1. Without it only a spinner turns. */
    value: number | undefined;
    /** For `fetch`, or to look at between two steps: `signal.throwIfAborted()`. */
    readonly signal: AbortSignal;
}

/** Work that is done sooner shows nothing, unless the page says another time, in ms. */
const DELAY = 300;

const covers = new Map<HTMLElement | undefined, Cover>();

/**
 * Covers the page or a panel until the work is done, and returns what the work returns:
 * `const stations = await showProgress(load(), { text: "Loading stations" })`.
 */
export function showProgress<T>(
    work: Promise<T> | ((progress: Progress) => Promise<T>),
    options: ProgressOptions,
): Promise<T> {
    const row = new Row(options);
    const { over, delay = DELAY } = options;
    const dialogBefore = topModal(); // before the work begins, which may ask something at once
    const running = typeof work === "function" ? work(row) : work;
    let cover: Cover | undefined;
    let stopWaiting: (() => void) | undefined;
    const show = (): void => {
        stopWaiting?.();
        const dialog = topModal();
        // The work itself has asked something: covered, the question couldn't be answered.
        if (!over && dialog && dialog !== dialogBefore && !covers.has(over)) {
            stopWaiting = onModalChange(show);
            return;
        }
        cover = covers.get(over) ?? new Cover(over, delay <= 0);
        cover.add(row, options);
    };
    let timer: number | undefined;
    if (delay > 0) timer = window.setTimeout(show, delay);
    else show();
    const end = (): void => {
        clearTimeout(timer);
        stopWaiting?.();
        cover?.remove(row);
    };
    running.then(end, end);
    return running;
}

/** One piece of work: what is going on, how much is done, a button to cancel. */
class Row implements Progress {
    readonly root = document.createElement("div");
    readonly cancelButton: HTMLButtonElement | undefined;
    private readonly textElement = document.createElement("span");
    private readonly bar = document.createElement("progress");
    private readonly controller = new AbortController();

    constructor({ text, canCancel }: ProgressOptions) {
        const { root, textElement, bar } = this;
        root.className = "pk-progress-box";
        root.setAttribute("role", "status");
        const spinner = document.createElement("span");
        spinner.className = "pk-spinner";
        bar.className = "pk-progress";
        bar.hidden = true;
        textElement.textContent = text;
        root.append(spinner, textElement);
        if (canCancel) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "pk-button";
            button.dataset.size = "small";
            button.dataset.name = "progress-cancel";
            button.textContent = texts.cancel;
            button.onclick = () => this.cancel();
            this.cancelButton = button;
            root.append(button);
        }
        root.append(bar);
    }

    get text(): string {
        return this.textElement.textContent;
    }

    set text(text: string) {
        this.textElement.textContent = text;
    }

    get value(): number | undefined {
        return this.bar.hidden ? undefined : this.bar.value;
    }

    set value(value: number | undefined) {
        this.bar.hidden = value === undefined;
        if (value !== undefined) this.bar.value = value;
    }

    get signal(): AbortSignal {
        return this.controller.signal;
    }

    /** It stays until the work has really ended. */
    cancel(): void {
        if (this.cancelButton) this.cancelButton.disabled = true;
        this.controller.abort();
    }
}

/** How many covers want that an element can't be used. */
const blockedBy = new Map<HTMLElement, number>();

/** Until the returned function is called. What the page itself has made `inert` stays as it is. */
function block(elements: readonly Element[]): () => void {
    const blocked = elements.filter(
        (element): element is HTMLElement => element instanceof HTMLElement && (!element.inert || blockedBy.has(element)),
    );
    for (const element of blocked) {
        blockedBy.set(element, (blockedBy.get(element) ?? 0) + 1);
        element.inert = true;
    }
    return () => {
        for (const element of blocked) {
            const others = (blockedBy.get(element) ?? 1) - 1;
            if (others > 0) blockedBy.set(element, others);
            else {
                blockedBy.delete(element);
                element.inert = false;
            }
        }
    };
}

/** Lies over the page, or over one element, with everything that is running there. */
class Cover implements Layer {
    readonly root: HTMLElement;
    readonly isModal = true;
    private readonly rows: Row[] = [];
    focusBefore: Element | null = document.activeElement;
    private readonly uncover: () => void;
    private readonly unblock: (() => void)[] = [];
    private onFocusLost: (() => void) | undefined;

    constructor(private readonly over: HTMLElement | undefined, isAtOnce: boolean) {
        covers.set(over, this);
        this.root = document.createElement(over ? "div" : "dialog");
        this.root.className = "pk-progress-cover";
        this.root.dataset.name = "progress-cover";
        // Work that stops the page would stop it while nothing can be seen yet.
        this.root.toggleAttribute("data-at-once", isAtOnce);
        this.root.tabIndex = -1;
        this.uncover = over ? this.coverElement(over) : this.coverPage(this.root as HTMLDialogElement);
    }

    add(row: Row, { beside, onFocusLost }: ProgressOptions): void {
        this.rows.push(row);
        this.root.append(row.root);
        this.onFocusLost = onFocusLost ?? this.onFocusLost;
        if (!this.over || !beside) return;
        const hadFocus = beside.some((element) => element.contains(document.activeElement));
        this.unblock.push(block(beside));
        if (hadFocus) this.root.focus({ preventScroll: true });
    }

    remove(row: Row): void {
        this.rows.splice(this.rows.indexOf(row), 1);
        const hadFocus = row.root.contains(document.activeElement);
        row.root.remove();
        if (this.rows.length > 0) {
            if (hadFocus) this.root.focus();
            return;
        }
        covers.delete(this.over);
        const nothingHasFocus = this.root.contains(document.activeElement) || document.activeElement === document.body;
        this.uncover();
        for (const unblock of this.unblock) unblock();
        this.root.remove();
        if (!nothingHasFocus && !hadFocus) return;
        restoreFocus(this.focusBefore);
        if (document.activeElement === document.body) this.onFocusLost?.();
    }

    // As a layer it lies over the whole page. Escape cancels, when that is possible.

    holds(): boolean {
        return true;
    }

    closeByPress(): void {}

    close(): void {
        this.rows.findLast((row) => row.cancelButton && !row.signal.aborted)?.cancel();
    }

    private coverPage(dialog: HTMLDialogElement): () => void {
        document.body.append(dialog);
        dialog.addEventListener("cancel", (event) => event.preventDefault());
        // Chromium closes a <dialog> on the second Escape, whatever one does. Then it opens again.
        dialog.addEventListener("close", () => dialog.isConnected && !dialog.open && dialog.showModal());
        dialog.showModal();
        addLayer(this);
        dialog.focus();
        return () => {
            removeLayer(this);
            asRestoring(() => dialog.remove());
        };
    }

    private coverElement(over: HTMLElement): () => void {
        const isStatic = getComputedStyle(over).position === "static";
        if (isStatic) over.style.position = "relative";
        const hadFocus = over.contains(document.activeElement);
        const unblock = block([...over.children]);
        over.append(this.root);
        over.setAttribute("aria-busy", "true");
        if (hadFocus) this.root.focus({ preventScroll: true });
        return () => {
            unblock();
            if (isStatic) over.style.position = "";
            over.removeAttribute("aria-busy");
        };
    }
}

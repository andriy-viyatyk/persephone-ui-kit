/** Something open above the page. Those that opened later lie above, and close first. */
export interface Layer {
    readonly root: HTMLElement;
    /** Nothing behind it can be used while it is open. */
    readonly isModal?: boolean;
    /** Whether a press on this element belongs to it: it is inside, or it is the button that opened it. */
    holds(target: Node): boolean;
    /** Closes because the user pressed somewhere else, on `target`. `false`: it stays open, and with it what is below it. */
    closeByPress(target?: Node): boolean | void;
    close(): void;
    /** What it was opened from has closed. Without it `close` is called. */
    closeWithOwner?(): void;
    /** What gets the focus when it closes, if it gives it back and is removed then. It changes when that element goes with another layer. */
    focusBefore?: Element | null;
    /** On Escape, when it doesn't simply close then. */
    cancel?(): void;
}

const layers: Layer[] = [];
const modalListeners = new Set<() => void>();

export function addLayer(layer: Layer): void {
    if (layers.length === 0) {
        // Not mousedown: a page that drags something prevents it. In the capture phase: a page may stop the event.
        document.addEventListener("pointerdown", onPress, true);
        document.addEventListener("keydown", onKeyDown);
        window.addEventListener("blur", onBlur);
    }
    layers.push(layer);
    if (layer.isModal) for (const listener of modalListeners) listener();
}

/** Takes it out, after what was opened from it is closed. A dialog has its own life, and stays. */
export function removeLayer(layer: Layer): void {
    const index = layers.indexOf(layer);
    if (index < 0) return;
    const above = layers.slice(index + 1);
    const nextModal = above.findIndex((other) => other.isModal);
    for (const other of above.slice(0, nextModal < 0 ? undefined : nextModal).reverse()) {
        if (other.closeWithOwner) other.closeWithOwner();
        else other.close();
    }
    layers.splice(index, 1);
    handOnFocus(layer);
    if (layer.isModal) for (const listener of modalListeners) listener();
    if (layers.length === 0) {
        document.removeEventListener("pointerdown", onPress, true);
        document.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("blur", onBlur);
    }
}

/** A dialog stays when what it was opened from closes. What it would give the focus back to is gone then, so it gets what that would have given it to. */
function handOnFocus({ root, focusBefore }: Layer): void {
    if (focusBefore === undefined) return;
    for (const other of layers) if (other.focusBefore && root.contains(other.focusBefore)) other.focusBefore = focusBefore;
}

/** Something is open, and the element isn't in it. */
export function isBehindLayers(element: Element): boolean {
    return layers.length > 0 && !layers.some((layer) => layer.root.contains(element));
}

/** Something was opened from it, or at least after it, and is still open. */
export function hasLayerAbove(layer: Layer): boolean {
    return layers.includes(layer) && layers.at(-1) !== layer;
}

/** The dialog in front, the only thing that can be used while it is open. */
export function topModal(): HTMLElement | undefined {
    return layers.findLast((layer) => layer.isModal)?.root;
}

/** Calls `listener` when another dialog is in front, or none any more, until the returned function is called. */
export function onModalChange(listener: () => void): () => void {
    modalListeners.add(listener);
    return () => modalListeners.delete(listener);
}

/**
 * Where to put something that lies above the page: outside of an open <dialog> it couldn't be used. Without an element, for example at a point, it
 * belongs to what the user can use now.
 */
export function layerHost(near: Element | undefined): Element {
    if (near) return near.closest("dialog[open]") ?? document.body;
    return document.activeElement?.closest("dialog[open]") ?? topModal() ?? document.body;
}

/** What lies above everything takes no part: a tooltip. */
export const NO_LAYER = "data-no-layer";

/**
 * Keeps an element above everything, also above a dialog that opens later, until the returned function is called. It
 * can be used there, and a press on it closes nothing.
 */
export function keepOnTop(element: HTMLElement): () => void {
    element.popover = "manual";
    element.setAttribute(NO_LAYER, "");
    // In the dialog itself: outside of it nothing can be clicked.
    const show = (): void => {
        const host = topModal() ?? document.body;
        if (element.parentElement === host && element.matches(":popover-open")) return;
        host.append(element);
        element.showPopover();
    };
    show();
    const stop = onModalChange(show);
    return () => {
        stop();
        element.remove();
    };
}

function onPress(event: Event): void {
    if (event.target instanceof Node) pressed(event.target);
}

function pressed(target: Node): void {
    if (target instanceof Element && target.closest(`[${NO_LAYER}]`)) return;
    for (const layer of [...layers].reverse()) {
        if (layer.holds(target)) return;
        if (layer.closeByPress(target) === false) return;
    }
}

function onKeyDown(event: KeyboardEvent): void {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
    event.preventDefault();
    const top = layers.at(-1);
    if (top?.cancel) top.cancel();
    else top?.close();
}

/** A press inside of a frame isn't reported here; that the frame has the focus now is. */
function onBlur(): void {
    const active = document.activeElement;
    if (active && isFrame(active)) pressed(active);
}

/** A page of its own, which has the focus itself. */
export function isFrame(target: Node): boolean {
    return target instanceof Element && target.matches("iframe, webview");
}

let restoring = false;

/** Gives the focus back. The user didn't move it, so nothing should open because of it, for example a tooltip. */
export function restoreFocus(element: Element | null): void {
    if (!(element instanceof HTMLElement || element instanceof SVGElement)) return;
    asRestoring(() => element.focus({ preventScroll: true }));
}

/** For what moves the focus back by itself, as a <dialog> does. */
export function asRestoring(run: () => void): void {
    restoring = true;
    run();
    restoring = false;
}

export function isRestoringFocus(): boolean {
    return restoring;
}

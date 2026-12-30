/** Something open above the page. Those that opened later lie above, and close first. */
export interface Layer {
    readonly root: HTMLElement;
    /** Nothing behind it can be used while it is open. */
    readonly isModal?: boolean;
    /** Whether a press on this element belongs to it: it is inside, or it is the button that opened it. */
    holds(target: Node): boolean;
    /** Closes because the user pressed somewhere else, so the focus goes where they pressed. */
    closeByPress(): void;
    close(): void;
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
    for (const other of above.slice(0, nextModal < 0 ? undefined : nextModal).reverse()) other.close();
    layers.splice(index, 1);
    if (layer.isModal) for (const listener of modalListeners) listener();
    if (layers.length === 0) {
        document.removeEventListener("pointerdown", onPress, true);
        document.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("blur", onBlur);
    }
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

/** Calls `listener` when another dialog is in front, or none any more. */
export function onModalChange(listener: () => void): void {
    modalListeners.add(listener);
}

/** Where to put something that lies above the page: outside of an open <dialog> it couldn't be used. */
export function layerHost(near: Element | null | undefined): Element {
    return near?.closest("dialog[open]") ?? document.body;
}

/** What lies above everything takes no part: a tooltip. */
export const NO_LAYER = "data-no-layer";

function onPress(event: Event): void {
    if (event.target instanceof Node) pressed(event.target);
}

function pressed(target: Node): void {
    if (target instanceof Element && target.closest(`[${NO_LAYER}]`)) return;
    for (const layer of [...layers].reverse()) {
        if (layer.holds(target)) return;
        layer.closeByPress();
    }
}

function onKeyDown(event: KeyboardEvent): void {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
    event.preventDefault();
    layers.at(-1)?.close();
}

/** A press inside of a frame isn't reported here; that the frame has the focus now is. */
function onBlur(): void {
    const active = document.activeElement;
    if (active instanceof HTMLIFrameElement || active?.localName === "webview") pressed(active);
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

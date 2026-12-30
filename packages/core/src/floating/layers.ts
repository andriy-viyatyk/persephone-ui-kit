/** Something open above the page. Those that opened later lie above, and close first. */
export interface Layer {
    readonly root: HTMLElement;
    /** Whether a press on this element belongs to it: it is inside, or it is the button that opened it. */
    holds(target: Node): boolean;
    /** Closes because the user pressed somewhere else, so the focus goes where they pressed. */
    closeByPress(): void;
    close(): void;
}

const layers: Layer[] = [];

export function addLayer(layer: Layer): void {
    if (layers.length === 0) {
        // Not mousedown: a page that drags something prevents it. In the capture phase: a page may stop the event.
        document.addEventListener("pointerdown", onPress, true);
        document.addEventListener("keydown", onKeyDown);
        window.addEventListener("blur", onBlur);
    }
    layers.push(layer);
}

/** Takes it out, after everything that lies above it is closed. */
export function removeLayer(layer: Layer): void {
    const index = layers.indexOf(layer);
    if (index < 0) return;
    for (const above of layers.slice(index + 1).reverse()) above.close();
    layers.splice(index, 1);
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
    restoring = true;
    element.focus({ preventScroll: true });
    restoring = false;
}

export function isRestoringFocus(): boolean {
    return restoring;
}

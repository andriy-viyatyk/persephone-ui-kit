import { icon, isCtrlKey, setAttribute, texts, View } from "@persephone-ui/core";
import { advancedTexts } from "../../texts.js";
import { fitZoom, limitZoom, nextStep, wheelFactor, type Size } from "./zoomSteps.js";

export interface ImageViewportProps {
    /** Address of the picture, also a data: or blob: address. Without it nothing is shown. */
    src?: string | undefined;
    /** What is seen in the picture. */
    alt?: string | undefined;
    /** The next `src` is a new version of the same picture: zoom and place stay, unless all of it was in view. */
    keepView?: boolean | undefined;
    /** A picture that is smaller than the viewport is enlarged until it fits. For drawings (SVG). */
    enlarge?: boolean | undefined;
    /** The wheel zooms, or only with Ctrl, so that a page around it can be scrolled. */
    wheel?: "zoom" | "ctrl" | undefined;
    /** The buttons for zooming at the bottom right. Without them, `false`, the page has its own. */
    controls?: boolean | undefined;
    /** Lies on the picture, is as large as it, in its pixels, and moves and grows with it. */
    overlay?: HTMLElement | SVGElement | undefined;
    /** Says no when a press isn't meant to move the picture, for example while the user draws on it. */
    canPan?: ((event: MouseEvent) => boolean) | undefined;
    /** The picture is there. */
    onLoad?: ((size: Size) => void) | undefined;
    /** The zoom has changed, by whomever. 1 is the picture's own size. */
    onZoom?: ((zoom: number) => void) | undefined;
    /** Ctrl+C. */
    onCopy?: (() => void) | undefined;
}

/** Around a picture that fits, so that the round corners of a panel don't cut it. */
const MARGIN = 8;
/** So much of the picture always stays in view. */
const KEPT = 40;
/** A press that moves less is a click. */
const SLOP = 3;
/** What an arrow key moves. */
const STEP = 60;
/** Of an SVG that says nothing about its size, as in the browser. */
const NO_SIZE: Size = { width: 300, height: 150 };

/** What reacts to the mouse itself. */
const INTERACTIVE = "a, button, input, select, textarea, [contenteditable]";

/** Shows a picture that the user can zoom and move. */
export class ImageViewport extends View<ImageViewportProps> {
    private readonly image = document.createElement("img");
    /** As large as the picture itself; the zoom is a transform. */
    private readonly content = document.createElement("div");
    private readonly bar = document.createElement("div");
    private readonly percent = document.createElement("button");
    private readonly message = document.createElement("div");

    private picture: Size | undefined;
    private box: Size = { width: 0, height: 0 };
    private currentZoom = 1;
    /** Where the middle of the picture is, seen from the middle of the viewport. */
    private x = 0;
    private y = 0;
    private fitted = true;
    /** The last picture, when the one after it couldn't be shown: the next one gets its zoom and place. */
    private lost: Size | undefined;
    /** What the page wanted before the picture was there. */
    private later: (() => void) | undefined;
    private told = "";
    /** The last press has moved the picture, so it isn't a click. */
    private hasPanned = false;
    private stopPanning: (() => void) | undefined;
    /** Came with the press, before one knows whether it moves the picture. */
    private heldMenu: { event: MouseEvent; target: EventTarget } | undefined;

    constructor(props: ImageViewportProps = {}) {
        super(document.createElement("div"), props);
    }

    /** 1 is the picture's own size. */
    get zoom(): number {
        return this.currentZoom;
    }

    /** All of the picture is in view, and stays so when the viewport gets another size. */
    get isFitted(): boolean {
        return this.fitted;
    }

    /** Of the picture, in its own pixels; `undefined` while there is none. */
    get imageSize(): Size | undefined {
        return this.picture && { ...this.picture };
    }

    /** Shows all of the picture. */
    fit(): void {
        this.whenShown(() => this.showAll(true));
    }

    zoomTo(zoom: number): void {
        this.whenShown(() => this.zoomAround(zoom, 0, 0));
    }

    zoomIn(): void {
        this.whenShown(() => this.zoomAround(nextStep(this.currentZoom, this.fitting, 1), 0, 0));
    }

    zoomOut(): void {
        this.whenShown(() => this.zoomAround(nextStep(this.currentZoom, this.fitting, -1), 0, 0));
    }

    /** Brings a place of the picture, in its pixels, into the middle. */
    showPoint(point: { x: number; y: number }, zoom?: number): void {
        this.whenShown((picture) => {
            this.currentZoom = limitZoom(zoom ?? this.currentZoom, this.fitting);
            this.moveTo((picture.width / 2 - point.x) * this.currentZoom, (picture.height / 2 - point.y) * this.currentZoom);
            this.paint(true);
        });
    }

    /** The place of the picture under the mouse, in its pixels. Beside the picture it is less than 0 or more than its size. */
    pointAt(event: { clientX: number; clientY: number }): { x: number; y: number } {
        const { width, height } = this.picture ?? NO_SIZE;
        const [x, y] = this.fromMiddle(event);
        return { x: (x - this.x) / this.currentZoom + width / 2, y: (y - this.y) / this.currentZoom + height / 2 };
    }

    /** The picture as a PNG in its own size, or `scale` times as large, which makes a drawing (SVG) sharper. */
    async toPng(scale = 1): Promise<Blob> {
        const { picture } = this;
        if (!picture) throw new Error("There is no picture.");
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(picture.width * scale));
        canvas.height = Math.max(1, Math.round(picture.height * scale));
        canvas.getContext("2d")?.drawImage(this.image, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (!blob) throw new Error("The picture is too large for a PNG.");
        return blob;
    }

    /** So that its keys work. */
    focus(): void {
        this.root.focus({ preventScroll: true });
    }

    protected override onMount(): void {
        const { root, image, content, message } = this;
        root.className = "pk-image-viewport";
        root.tabIndex = 0;
        root.setAttribute("role", "group");
        content.className = "pk-image-viewport-content";
        image.draggable = false;
        content.append(image);
        message.className = "pk-image-viewport-message";
        root.append(content, message, this.makeBar());

        this.listen(image, "load", () => this.onLoaded());
        this.listen(image, "error", () => this.onFailed());
        this.listen(root, "pointerdown", (event) => this.pan(event));
        this.listen(root, "mousedown", (event) => {
            if (event.button === 1) event.preventDefault(); // the browser would begin to scroll by itself
        });
        this.listen(root, "contextmenu", (event) => {
            if (this.hasPanned && event.button === 2) event.preventDefault();
        });
        this.listen(root, "dblclick", (event) => this.onDoubleClick(event));
        this.listen(root, "keydown", (event) => this.onKeyDown(event));
        this.listen(root, "focusin", (event) => this.onFocusIn(event));
        this.listen(root, "copy", (event) => this.onCopy(event));
        const onClick = (event: MouseEvent) => {
            if (!this.hasPanned || event.detail === 0) return;
            event.preventDefault();
            event.stopPropagation();
        };
        const onMenu = (event: MouseEvent) => this.holdMenu(event);
        const onWheel = (event: WheelEvent) => this.onWheel(event);
        root.addEventListener("click", onClick, { capture: true });
        root.addEventListener("contextmenu", onMenu, { capture: true });
        root.addEventListener("wheel", onWheel, { passive: false });
        this.own(() => {
            root.removeEventListener("click", onClick, { capture: true });
            root.removeEventListener("contextmenu", onMenu, { capture: true });
            root.removeEventListener("wheel", onWheel);
        });
        this.own(() => this.stopPanning?.());

        const sizes = new ResizeObserver(() => this.onResize());
        sizes.observe(root);
        this.own(() => sizes.disconnect());

        this.showOptions();
        this.placeOverlay(undefined);
        this.load();
    }

    protected override onUpdate(changes: Partial<ImageViewportProps>): void {
        this.showOptions();
        const overlay = this.content.children[1];
        if (overlay !== this.props.overlay) this.placeOverlay(overlay);
        if ("src" in changes && (changes.src || undefined) !== (this.image.getAttribute("src") ?? undefined)) this.load();
        else if ("enlarge" in changes) this.onResize();
    }

    private showOptions(): void {
        const { alt = "", controls = true } = this.props;
        this.image.alt = alt;
        setAttribute(this.root, "aria-label", alt || undefined);
        this.bar.hidden = !controls;
    }

    private placeOverlay(before: Element | undefined): void {
        before?.remove();
        if (this.props.overlay) this.content.append(this.props.overlay);
    }

    private makeBar(): HTMLElement {
        const { bar, percent } = this;
        bar.className = "pk-image-viewport-bar";
        const button = (name: "zoom-out" | "zoom-in", title: string, onClick: () => void) => {
            const made = document.createElement("button");
            made.className = "pk-icon-button";
            made.dataset.name = name;
            made.append(icon(name === "zoom-out" ? "minus" : "plus"));
            made.title = title;
            made.setAttribute("aria-label", title);
            made.addEventListener("click", onClick);
            return made;
        };
        percent.className = "pk-button";
        percent.dataset.name = "zoom-level";
        percent.dataset.variant = "quiet";
        percent.addEventListener("click", () => this.toggle(0, 0));
        bar.append(
            button("zoom-out", advancedTexts.zoomOut, () => this.zoomOut()),
            percent,
            button("zoom-in", advancedTexts.zoomIn, () => this.zoomIn()),
        );
        for (const each of bar.querySelectorAll("button")) {
            each.type = "button";
            each.dataset.size = "small";
            each.tabIndex = -1; // the viewport itself has the keys + - 0
        }
        return bar;
    }

    // The picture

    /** Until the next picture is there, the browser goes on to show the last one. */
    private load(): void {
        const { src } = this.props;
        if (src) {
            if (!this.picture) this.setState("loading");
            this.image.src = src;
            return;
        }
        this.image.removeAttribute("src");
        this.picture = undefined;
        this.lost = undefined;
        this.setState("empty");
    }

    private onLoaded(): void {
        const { image, content } = this;
        const before = this.fitted ? this.lost : this.picture;
        const picture = image.naturalWidth && image.naturalHeight ? { width: image.naturalWidth, height: image.naturalHeight } : NO_SIZE;
        this.picture = picture;
        this.lost = undefined;
        content.style.width = `${picture.width}px`;
        content.style.height = `${picture.height}px`;
        this.setState("ready");
        this.measure();
        if (before && this.props.keepView) {
            // What a drawing gets, it mostly gets at the right or at the bottom, so its beginning stays where it is.
            const [x, y] = [picture.width - before.width, picture.height - before.height];
            this.moveTo(this.x + (x / 2) * this.currentZoom, this.y + (y / 2) * this.currentZoom);
            this.paint(false);
        } else {
            this.showAll(false);
        }
        this.props.onLoad?.({ ...picture });
        this.doLater();
    }

    private onFailed(): void {
        // A drawing whose text the user is writing is broken with almost every bracket.
        if (!this.fitted) this.lost = this.picture;
        this.picture = undefined;
        this.later = undefined;
        this.setState("failed");
    }

    private setState(state: "empty" | "loading" | "ready" | "failed"): void {
        this.root.dataset.state = state;
        this.root.setAttribute("aria-busy", String(state === "loading"));
        if (state === "ready") return;
        this.stopPanning?.();
        this.fitted = true;
        this.message.replaceChildren(...(state === "loading" ? [spinner()] : state === "failed" ? [advancedTexts.noPicture] : []));
    }

    // Size and place

    private get fitting(): number {
        return this.picture ? fitZoom(this.picture, this.box, MARGIN, this.props.enlarge ?? false) : 1;
    }

    private get isShown(): boolean {
        return this.picture !== undefined && this.box.width > 0 && this.box.height > 0;
    }

    private whenShown(act: (picture: Size) => void): void {
        if (this.picture && this.isShown) act(this.picture);
        else this.later = () => this.picture && act(this.picture);
    }

    private doLater(): void {
        if (!this.isShown) return;
        const { later } = this;
        this.later = undefined;
        later?.();
    }

    private measure(): void {
        this.box = { width: this.root.clientWidth, height: this.root.clientHeight };
    }

    private onResize(): void {
        this.measure();
        if (!this.isShown) return; // in a tab that isn't seen, for example
        if (this.fitted) {
            this.showAll(false);
        } else {
            this.moveTo(this.x, this.y);
            this.paint(false);
        }
        this.doLater();
    }

    private showAll(isAnimated: boolean): void {
        this.fitted = true;
        this.x = 0;
        this.y = 0;
        if (this.isShown) this.currentZoom = this.fitting;
        this.paint(isAnimated);
    }

    /** What is at this place, seen from the middle of the viewport, stays there. */
    private zoomAround(wanted: number, x: number, y: number): void {
        const { fitting, currentZoom: before } = this;
        const zoom = limitZoom(wanted, fitting);
        // On the way in or out it stops where all of the picture fits.
        if ((before - fitting) * (zoom - fitting) < 0 && !isSame(before, fitting)) return this.showAll(true);
        if (isSame(zoom, fitting)) return this.showAll(true);
        this.currentZoom = zoom;
        if (zoom < fitting) {
            this.fitted = false;
            this.x = 0;
            this.y = 0;
        } else {
            this.moveTo(x - ((x - this.x) / before) * zoom, y - ((y - this.y) / before) * zoom);
        }
        this.paint(true);
    }

    /** All of it, or, when all of it is in view already, its own size. */
    private toggle(x: number, y: number): void {
        if (!this.isShown) return;
        if (this.fitted) this.zoomAround(1, x, y);
        else this.showAll(true);
    }

    private moveTo(x: number, y: number): void {
        const { width, height } = this.picture ?? NO_SIZE;
        this.x = limit(x, width * this.currentZoom, this.box.width);
        this.y = limit(y, height * this.currentZoom, this.box.height);
        this.fitted = false;
    }

    private paint(isAnimated: boolean): void {
        const { root, content, picture, box, percent, fitted, currentZoom: zoom } = this;
        if (!picture || !this.isShown) return;
        // To whole pixels of the screen, so that a picture in its own size is sharp.
        const round = (value: number) => Math.round(value * devicePixelRatio) / devicePixelRatio;
        root.toggleAttribute("data-animated", isAnimated);
        content.style.setProperty("--pk-zoom", String(zoom));
        content.style.setProperty("--_pk-zoom-x", `${round(box.width / 2 + this.x - (picture.width * zoom) / 2)}px`);
        content.style.setProperty("--_pk-zoom-y", `${round(box.height / 2 + this.y - (picture.height * zoom) / 2)}px`);

        percent.textContent = `${Math.round(zoom * 100)}%`;
        percent.title = fitted && !isSame(zoom, 1) ? advancedTexts.actualSize : advancedTexts.fit;
        const now = `${zoom} ${fitted}`;
        if (now === this.told) return;
        this.told = now;
        this.props.onZoom?.(zoom);
    }

    private fromMiddle(event: { clientX: number; clientY: number }): [x: number, y: number] {
        const { left, top } = this.root.getBoundingClientRect();
        return [event.clientX - left - this.box.width / 2, event.clientY - top - this.box.height / 2];
    }

    // Mouse

    private isOnBar(event: Event): boolean {
        return this.bar.contains(event.target as Node);
    }

    private onWheel(event: WheelEvent): void {
        if (!this.isShown || (this.props.wheel === "ctrl" && !event.ctrlKey && !event.metaKey)) return;
        event.preventDefault();
        // To the side isn't a zoom.
        if (event.deltaY === 0 || Math.abs(event.deltaX) > Math.abs(event.deltaY) || this.stopPanning) return;
        this.zoomAround(this.currentZoom * wheelFactor(event), ...this.fromMiddle(event));
    }

    /** With every button, because the left one may do something else, such as draw. */
    private pan(start: PointerEvent): void {
        if (this.stopPanning) return;
        this.hasPanned = false;
        if (!this.isShown || this.isOnBar(start) || this.props.canPan?.(start) === false) return;
        const { root, x, y } = this;
        const ended = new AbortController();
        const { signal } = ended;
        this.stopPanning = () => {
            this.stopPanning = undefined;
            this.heldMenu = undefined;
            ended.abort();
            root.removeAttribute("data-dragging");
            if (root.hasPointerCapture(start.pointerId)) root.releasePointerCapture(start.pointerId);
        };
        const stop = (event: PointerEvent) => {
            if (event.pointerId === start.pointerId) this.stopPanning?.();
        };
        const release = (event: PointerEvent) => {
            const menu = this.hasPanned ? undefined : this.heldMenu;
            stop(event);
            if (menu && !this.stopPanning) menu.target.dispatchEvent(new PointerEvent("contextmenu", menu.event));
        };
        window.addEventListener(
            "pointermove",
            (event) => {
                if (event.pointerId !== start.pointerId) return;
                const [right, down] = [event.clientX - start.clientX, event.clientY - start.clientY];
                if (!this.hasPanned) {
                    if (Math.hypot(right, down) <= SLOP) return;
                    this.hasPanned = true;
                    // Only now, so that a click on something in the overlay reaches it.
                    root.setPointerCapture(start.pointerId);
                    root.setAttribute("data-dragging", "");
                }
                this.moveTo(x + right, y + down);
                this.paint(false);
            },
            { signal },
        );
        window.addEventListener("pointerup", release, { signal });
        window.addEventListener("pointercancel", stop, { signal });
        root.addEventListener("lostpointercapture", stop, { signal });
    }

    /**
     * Linux and macOS open the menu with the press, where Windows waits for the release. With `canPan` the right button may be the one that moves the
     * picture, so the menu waits there too. Without it the left one does, and the browser's own menu, which a page can't open later, stays.
     */
    private holdMenu(event: MouseEvent): void {
        if (!this.stopPanning || !this.props.canPan || event.button !== 2 || !event.target) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        this.heldMenu = { event, target: event.target };
    }

    private onDoubleClick(event: MouseEvent): void {
        if (event.button !== 0 || isInteractive(event) || this.props.canPan?.(event) === false) return;
        this.toggle(...this.fromMiddle(event));
    }

    // Keyboard

    private onKeyDown(event: KeyboardEvent): void {
        if (event.defaultPrevented || !this.isShown || (event.target !== this.root && !this.isOnBar(event))) return;
        if (isCtrlKey(event, "c")) return this.copyByKey(event);
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        const { key } = event;
        if (key === "+" || key === "=") this.zoomIn();
        else if (key === "-" || key === "_") this.zoomOut();
        else if (key === "0") this.fit();
        else if (key === "1") this.zoomTo(1);
        else if (!this.moveByKey(key)) return;
        event.preventDefault();
    }

    /** Only where there is more to see, so that a page may use the arrows for something else, such as the next picture. */
    private moveByKey(key: string): boolean {
        const { picture, box, currentZoom } = this;
        const right = { ArrowLeft: 1, ArrowRight: -1 }[key] ?? 0;
        const down = { ArrowUp: 1, ArrowDown: -1 }[key] ?? 0;
        if (!picture || (!right && !down)) return false;
        if (right ? picture.width * currentZoom <= box.width : picture.height * currentZoom <= box.height) return false;
        this.moveTo(this.x + right * STEP, this.y + down * STEP);
        this.paint(true);
        return true;
    }

    /** Something in the overlay that is out of view gets the focus with Tab. */
    private onFocusIn(event: FocusEvent): void {
        const target = event.target as Element;
        if (!this.isShown || !this.props.overlay?.contains(target) || !target.matches(":focus-visible")) return;
        const [its, own] = [target.getBoundingClientRect(), this.root.getBoundingClientRect()];
        const isInView = its.left >= own.left && its.right <= own.right && its.top >= own.top && its.bottom <= own.bottom;
        if (!isInView) this.showPoint(this.pointAt({ clientX: its.left + its.width / 2, clientY: its.top + its.height / 2 }));
    }

    /** The browser sends `copy` to the text that is selected, also when that is elsewhere in the page, and not to what has the focus. */
    private copyByKey(event: KeyboardEvent): void {
        const { onCopy } = this.props;
        if (!onCopy) return;
        event.preventDefault();
        if (!event.repeat) onCopy();
    }

    /** From the menu of the browser or the application. */
    private onCopy(event: ClipboardEvent): void {
        const { onCopy } = this.props;
        if (!onCopy || !this.picture || (event.target as Element).closest("input, textarea, [contenteditable]")) return;
        event.preventDefault();
        onCopy();
    }
}

function spinner(): HTMLElement {
    const made = document.createElement("span");
    made.className = "pk-spinner";
    made.dataset.size = "large";
    made.setAttribute("role", "img");
    made.setAttribute("aria-label", texts.loading);
    return made;
}

function isInteractive(event: Event): boolean {
    return (event.target as Element).closest(INTERACTIVE) !== null;
}

function isSame(a: number, b: number): boolean {
    return Math.abs(a - b) < b * 1e-6;
}

/** The middle of the picture may go so far that a strip of it is still in view. */
function limit(place: number, size: number, room: number): number {
    const most = Math.max(0, (size + room) / 2 - Math.min(KEPT, size, room));
    return Math.max(-most, Math.min(most, place));
}

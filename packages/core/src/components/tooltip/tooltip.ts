import { follow } from "../../floating/follow.js";
import { isBehindLayers, isRestoringFocus, layerHost, NO_LAYER } from "../../floating/layers.js";

export type TooltipContent = string | Node | undefined;

/** The tooltip of an item, of a list for example: a text, or, as for `setTooltip`, a function that makes it when it is shown. */
export type ItemTooltip = string | (() => TooltipContent | Promise<TooltipContent>);

/** What to show for an option `tooltip`. */
export function tooltipOf(tooltip: ItemTooltip | undefined): TooltipContent | Promise<TooltipContent> {
    return typeof tooltip === "function" ? tooltip() : tooltip;
}

/** How long the mouse rests on something until its tooltip comes, in ms. */
const SHOW_DELAY = 800;
/** Time to move the mouse into the tooltip, to select its text. */
const HIDE_DELAY = 100;
/** So soon after a tooltip the next one in the same row comes at once: the user is reading along a toolbar. */
const READING_ALONG = 400;
/** Above something wider than this the tooltip stands at the mouse, not in the middle. */
const WIDE = 240;
const GAP = 6;

const contents = new WeakMap<Element, () => TooltipContent | Promise<TooltipContent>>();

/**
 * Gives an element a tooltip that is more than a text, or that is made when it is needed. A function may return a
 * promise; until it is there, the `title` of the element is shown. When it returns `undefined`, for example because the
 * text isn't cut off, the tooltip of what is around the element comes. `undefined` instead of a content takes the tooltip
 * away.
 */
export function setTooltip(
    element: Element,
    content: TooltipContent | (() => TooltipContent | Promise<TooltipContent>),
): void {
    if (content === undefined) contents.delete(element);
    else contents.set(element, typeof content === "function" ? content : () => content);
}

/**
 * Shows every `title` on the page, now and later, as a tooltip in the look of the kit. A second call changes nothing. The returned
 * function gives the titles back to the browser.
 */
export function startTooltips(): () => void {
    running ??= new Tooltips();
    return () => {
        running?.stop();
        running = undefined;
    };
}

let running: Tooltips | undefined;

/** One for the whole page: it listens on the document, so elements may come and go. */
class Tooltips {
    private readonly stopped = new AbortController();
    private readonly root = document.createElement("div");
    /** What the mouse or the focus is on. */
    private target: Element | undefined;
    /** The titles that are taken off, so that the browser doesn't show them too. The elements have an empty one meanwhile. */
    private readonly titles = new Map<Element, string>();
    private readonly titleChanges = new MutationObserver((changes) => this.onTitleChange(changes));
    private stopFollowing: (() => void) | undefined;
    private timer: number | undefined;
    /** Tells content that comes late whether it is still wanted. */
    private hideCount = 0;
    private mouseX = 0;
    private isByKeyboard = false;
    /** Where the last one stood, and until when. */
    private last = { top: 0, bottom: 0, time: -Infinity };

    constructor() {
        this.root.className = "pk-floating pk-tooltip";
        this.root.popover = "manual";
        this.root.setAttribute("role", "tooltip");
        this.root.setAttribute(NO_LAYER, "");
        const options = { signal: this.stopped.signal, capture: true, passive: true };
        document.addEventListener("pointerover", (event) => this.onPointerOver(event), options);
        document.addEventListener("pointermove", (event) => (this.mouseX = event.clientX), options);
        document.documentElement.addEventListener("pointerleave", () => this.leave(), { signal: this.stopped.signal });
        document.addEventListener("focusin", (event) => this.onFocusIn(event), options);
        document.addEventListener("focusout", () => this.isByKeyboard && this.leave(), options);
        document.addEventListener("pointerdown", (event) => this.onPress(event), options);
        document.addEventListener("keydown", (event) => this.onKeyDown(event), options);
        document.addEventListener("scroll", (event) => this.onScroll(event), options);
    }

    stop(): void {
        this.stopped.abort();
        this.forget();
    }

    private onPointerOver(event: PointerEvent): void {
        if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
        this.mouseX = event.clientX;
        if (event.buttons !== 0) {
            this.leave(); // something is being dragged
            return;
        }
        if (this.root.contains(event.target)) {
            clearTimeout(this.timer);
            return;
        }
        const target = this.ownerOf(event.target);
        if (!target) this.leave();
        else if (target !== this.target) this.enter(target, true);
        else if (this.isShown) clearTimeout(this.timer); // came back before it was hidden
    }

    private onFocusIn(event: FocusEvent): void {
        const { target } = event;
        if (!this.isByKeyboard || isRestoringFocus() || !(target instanceof Element)) return;
        if (target !== this.target && this.hasTooltip(target)) this.enter(target, false);
    }

    private onPress(event: PointerEvent): void {
        this.isByKeyboard = false;
        if (event.target instanceof Node && !this.root.contains(event.target)) this.hide();
    }

    private onKeyDown(event: KeyboardEvent): void {
        this.isByKeyboard = true;
        // Ctrl+C copies from it.
        if (!event.ctrlKey && !event.metaKey) this.hide();
    }

    /** What it belongs to moves away, or is used for something else, as the rows of a long list are. */
    private onScroll({ target }: Event): void {
        if (this.isShown && target instanceof Node && target.contains(this.target ?? null)) this.hide();
    }

    private get isShown(): boolean {
        return this.stopFollowing !== undefined;
    }

    private hasTooltip(element: Element): boolean {
        return this.titles.has(element) || contents.has(element) || Boolean(element.getAttribute("title"));
    }

    private ownerOf(element: Element): Element | undefined {
        for (let owner: Element | null = element; owner; owner = owner.parentElement) {
            if (this.hasTooltip(owner)) return owner;
        }
        return undefined;
    }

    /** With the keyboard the browser shows no titles, so they stay, for a screen reader. */
    private enter(target: Element, byMouse: boolean): void {
        const { top, bottom } = target.getBoundingClientRect();
        this.hide();
        this.giveTitlesBack();
        this.target = target;
        if (byMouse) this.takeTitles(target);
        const isReadingAlong =
            performance.now() - this.last.time < READING_ALONG && top < this.last.bottom && bottom > this.last.top;
        this.timer = window.setTimeout(() => this.show(target), isReadingAlong ? 0 : SHOW_DELAY);
    }

    private leave(): void {
        if (!this.target) return;
        clearTimeout(this.timer);
        if (this.isShown) this.timer = window.setTimeout(() => this.forget(), HIDE_DELAY);
        else this.forget();
    }

    private forget(): void {
        this.hide();
        this.giveTitlesBack();
        this.target = undefined;
    }

    private show(target: Element): void {
        // The button of something that is open. An open branch of a tree is "expanded" too, but nothing opens over it.
        const isOpener = target.matches('[aria-haspopup][aria-expanded="true"]');
        if (!target.isConnected || isBehindLayers(target) || isOpener) return;
        const title = this.titles.get(target) ?? target.getAttribute("title") ?? undefined;
        const { hideCount } = this;
        const content = contents.get(target)?.();
        if (content instanceof Promise) {
            this.showContent(target, title);
            content.then(
                (loaded) => {
                    if (hideCount === this.hideCount && loaded !== undefined) this.showContent(target, loaded);
                },
                () => {}, // the title stays
            );
        } else if (content ?? title) this.showContent(target, content ?? title);
        else {
            const outer = target.parentElement && this.ownerOf(target.parentElement);
            if (outer) this.show(outer);
        }
    }

    private showContent(target: Element, content: TooltipContent): void {
        if (!content) return;
        this.root.replaceChildren(content);
        if (this.isShown) return;
        layerHost(target).append(this.root);
        this.root.showPopover();
        const { left, right, top, width } = target.getBoundingClientRect();
        const isAtMouse = !this.isByKeyboard && width > WIDE && this.mouseX >= left && this.mouseX <= right;
        this.stopFollowing = follow(this.root, {
            anchor: target,
            placement: "top",
            gap: GAP,
            shift: isAtMouse ? Math.round(this.mouseX - (left + right) / 2) : 0,
            onLost: () => this.forget(),
        });
        this.last = { top, bottom: target.getBoundingClientRect().bottom, time: Infinity };
    }

    /** It comes again only after the mouse was somewhere else. */
    private hide(): void {
        this.hideCount++;
        clearTimeout(this.timer);
        if (!this.isShown) return;
        this.stopFollowing?.();
        this.stopFollowing = undefined;
        this.root.remove();
        this.root.replaceChildren();
        this.last.time = performance.now();
    }

    // The browser shows the nearest title above the mouse. So all of them are taken off, not only the one that is shown.

    private takeTitles(target: Element): void {
        for (let element: Element | null = target; element; element = element.parentElement) this.takeTitle(element);
    }

    private takeTitle(element: Element): void {
        const title = element.getAttribute("title");
        if (!title) return;
        this.titles.set(element, title);
        element.setAttribute("title", ""); // when the page takes it off meanwhile, that is a change
        this.titleChanges.observe(element, { attributeFilter: ["title"] });
        this.titleChanges.takeRecords();
    }

    private giveTitlesBack(): void {
        this.onTitleChange(this.titleChanges.takeRecords());
        this.titleChanges.disconnect();
        for (const [element, title] of this.titles) element.setAttribute("title", title);
        this.titles.clear();
    }

    /** The page has written another one meanwhile, for example "Copied", or has taken it away. */
    private onTitleChange(changes: MutationRecord[]): void {
        for (const target of new Set(changes.map((change) => change.target))) {
            if (!(target instanceof Element)) continue;
            if (target.getAttribute("title")) this.takeTitle(target);
            else this.titles.delete(target);
            if (target !== this.target || !this.isShown || contents.has(target)) continue;
            const title = this.titles.get(target);
            if (title) this.showContent(target, title);
            else this.hide();
        }
    }
}

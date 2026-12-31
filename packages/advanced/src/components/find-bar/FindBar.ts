import { icon, type IconName, isBehindLayers, isCtrlKey, restoreFocus, texts, View } from "@persephone-ui/core";
import { advancedTexts } from "../../texts.js";
import { findText, type Found } from "./findText.js";
import { reveal, visibleTop } from "./reveal.js";

export interface FindBarProps {
    /** What is searched: a text, a report, all messages of a chat. */
    target: HTMLElement;
    /** Where Ctrl+F opens it, and F3 goes to the next place: `document`, or an element that can have the focus. Without it, only `open()` opens it. */
    shortcuts?: Document | HTMLElement | undefined;
}

/** After a change of the content it waits so long before it searches again, in ms, and longer when a search takes long. */
const WAIT = 100;
/** The part of the time that searching may take while the content changes all the time. */
const PART = 1 / 5;

/** Finds a text in a part of the page, marks all places, and goes from one to the next. What it searches isn't changed by it. */
export class FindBar extends View<FindBarProps> {
    private readonly input = document.createElement("input");
    private readonly counter = document.createElement("span");
    private readonly steps = [makeButton("previous", "chevron-up", advancedTexts.previousMatch, () => this.previous()), makeButton("next", "chevron-down", advancedTexts.nextMatch, () => this.next())];
    private readonly marks = new Marks();
    private found: Found[] = [];
    private index = -1;
    /** The current place. It moves with its text when the content changes. */
    private current: Range | undefined;
    private focusBefore: Element | null = null;
    private changes: MutationObserver | undefined;
    private timer: number | undefined;
    private lastTime = 0;
    private stopShortcuts: (() => void) | undefined;

    constructor(props: FindBarProps) {
        super(document.createElement("div"), props);
        this.root.hidden = true;
    }

    get isOpen(): boolean {
        return !this.root.hidden;
    }

    /** What the user looks for. */
    get text(): string {
        return this.input.value;
    }

    /** How often it was found; 0 while it is closed. */
    get count(): number {
        return this.found.length;
    }

    /** At which of the places the user is, from 0; -1 when there is none. */
    get place(): number {
        return this.index;
    }

    /** Looks for another text, as if the user had typed it. While it is closed, it only remembers the text. */
    find(text: string): void {
        this.input.value = text;
        if (this.isOpen) this.search(true);
    }

    /** Shows it, with the text that is given, or that is selected in the content, or that it had before. */
    open(text = this.selectedText()): void {
        if (this.isDisposed) return;
        this.mount();
        const { root, input } = this;
        if (!root.contains(document.activeElement)) this.focusBefore = document.activeElement;
        root.hidden = false;
        if (text) input.value = text;
        input.focus({ preventScroll: true });
        input.select();
        this.follow();
        this.search(true);
    }

    /** Goes back into its field while it is open, for example with a shortcut of the page. */
    focus(): void {
        this.input.focus({ preventScroll: true });
    }

    close(): void {
        if (!this.isOpen) return;
        const hadFocus = this.root.contains(document.activeElement);
        this.root.hidden = true;
        this.stop();
        if (hadFocus) restoreFocus(this.focusBefore);
    }

    next(): void {
        this.step(1);
    }

    previous(): void {
        this.step(-1);
    }

    protected override onMount(): void {
        const { root, input, counter, steps } = this;
        root.className = "pk-find-bar";
        root.setAttribute("role", "search");
        input.className = "pk-input";
        input.type = "text";
        input.dataset.size = "small";
        input.placeholder = advancedTexts.find;
        input.spellcheck = false;
        input.setAttribute("aria-label", advancedTexts.find);
        counter.className = "pk-find-bar-count";
        counter.setAttribute("role", "status");
        root.append(input, counter, ...steps, makeButton("close", "close", texts.close, () => this.close()));

        this.listen(input, "input", () => this.search(true));
        this.listen(root, "keydown", (event) => this.onKeyDown(event));
        this.own(() => this.stopShortcuts?.());
        this.own(() => this.stop());
        this.listenToShortcuts();
    }

    protected override onUpdate(changes: Partial<FindBarProps>): void {
        if ("shortcuts" in changes) this.listenToShortcuts();
        if (!("target" in changes) || !this.isOpen) return;
        this.stop();
        this.follow();
        this.search(true);
    }

    private listenToShortcuts(): void {
        this.stopShortcuts?.();
        const { shortcuts } = this.props;
        const ended = new AbortController();
        this.stopShortcuts = () => ended.abort();
        shortcuts?.addEventListener("keydown", (event) => this.onShortcut(event as KeyboardEvent), { signal: ended.signal });
    }

    private onShortcut(event: KeyboardEvent): void {
        // It may have been taken out of the page without a dispose.
        if (event.defaultPrevented || !this.root.isConnected || isBehindLayers(this.root)) return;
        if (isCtrlKey(event, "f")) this.open();
        else if (event.key === "F3" && this.isOpen) this.step(event.shiftKey ? -1 : 1);
        else return;
        event.preventDefault();
    }

    private onKeyDown(event: KeyboardEvent): void {
        const { key, target, shiftKey, isComposing } = event;
        if (isComposing) return;
        if (key === "Escape") this.close();
        else if (key === "F3" || (key === "Enter" && target === this.input)) this.step(shiftKey ? -1 : 1);
        else return;
        event.preventDefault();
        event.stopPropagation(); // Escape doesn't close the dialog too that it is in
    }

    private step(by: 1 | -1): void {
        if (!this.isOpen) return;
        if (this.timer !== undefined) this.search(false);
        const { length } = this.found;
        if (length) this.goTo((this.index + by + length) % length);
    }

    /** `isTyped`: goes to the first place from where the user is. Otherwise the content has changed, and nothing moves. */
    private search(isTyped: boolean): void {
        clearTimeout(this.timer);
        this.timer = undefined;
        const start = performance.now();
        this.found = findText(this.props.target, this.input.value);
        this.marks.showAll(this.found);
        this.index = this.nearest();
        if (isTyped && this.index >= 0) this.goTo(this.index);
        else this.showPlace();
        this.lastTime = performance.now() - start;
    }

    /** The current place or the first one after it; at the beginning the first one in view. After the last one comes the first. */
    private nearest(): number {
        const { found, current } = this;
        if (!found.length) return -1;
        let index: number;
        if (current) index = found.findIndex(({ startContainer, startOffset }) => current.comparePoint(startContainer, startOffset) >= 0);
        else {
            const top = visibleTop(this.props.target);
            index = found.findIndex((place) => (rangeOf(place).getClientRects?.()[0]?.top ?? 0) >= top);
        }
        return Math.max(index, 0);
    }

    private goTo(index: number): void {
        this.index = index;
        this.showPlace();
        if (this.current) reveal(this.current);
    }

    private showPlace(): void {
        const { found, index, counter, steps } = this;
        const place = found[index];
        if (place) this.current = rangeOf(place); // when nothing is found, a longer or shorter text goes on from the last one
        this.marks.showCurrent(place);
        const isEmpty = !this.input.value.trim();
        counter.textContent = isEmpty ? "" : place ? advancedTexts.foundOf.replace("{number}", String(index + 1)).replace("{all}", String(found.length)) : texts.nothingFound;
        for (const button of steps) button.disabled = !place;
    }

    /** Searches again when the content changes. */
    private follow(): void {
        if (this.changes) return;
        this.changes = new MutationObserver((records) => {
            if (this.timer !== undefined || !this.input.value.trim() || !records.some(({ target }) => isContent(target))) return;
            this.timer = window.setTimeout(() => this.search(false), Math.max(WAIT, this.lastTime / PART));
        });
        this.changes.observe(this.props.target, { subtree: true, childList: true, characterData: true });
    }

    private stop(): void {
        clearTimeout(this.timer);
        this.timer = undefined;
        this.changes?.disconnect();
        this.changes = undefined;
        this.marks.clear();
        this.found = [];
        this.index = -1;
        this.current = undefined;
    }

    private selectedText(): string {
        const selection = getSelection();
        if (!selection?.rangeCount || !this.props.target.contains(selection.getRangeAt(0).commonAncestorContainer)) return "";
        const text = selection.toString().trim();
        return text.length > 200 || text.includes("\n") ? "" : text;
    }
}

/** Not the bar itself, and not a minimap: both change because the content does. */
function isContent(node: Node): boolean {
    const element = node instanceof Element ? node : node.parentElement;
    return !element?.closest('.pk-find-bar, [aria-hidden="true"]');
}

function rangeOf({ startContainer, startOffset, endContainer, endOffset }: Found): Range {
    const range = document.createRange();
    range.setStart(startContainer, startOffset);
    range.setEnd(endContainer, endOffset);
    return range;
}

function makeButton(part: string, name: IconName, title: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `pk-icon-button pk-find-bar-${part}`;
    button.dataset.size = "small";
    button.title = title;
    button.setAttribute("aria-label", title);
    button.append(icon(name));
    button.addEventListener("mousedown", (event) => event.preventDefault()); // one goes on typing
    button.addEventListener("click", onClick);
    return button;
}

/**
 * Colours places without changing the page: with the highlights of the browser, `::highlight(pk-found)`. All bars of a page
 * have them in common. An older browser shows no colours; counting and scrolling work there too.
 */
class Marks {
    private all: AbstractRange[] = [];
    private current: AbstractRange | undefined;

    showAll(found: Found[]): void {
        const highlight = highlightOf("pk-found", 0);
        if (!highlight) return;
        for (const range of this.all) highlight.delete(range);
        // Not live ones: with thousands of those every change of the page would be slow.
        this.all = found.map((place) => new StaticRange(place));
        for (const range of this.all) highlight.add(range);
    }

    showCurrent(place: Found | undefined): void {
        const highlight = highlightOf("pk-found-current", 1);
        if (!highlight) return;
        if (this.current) highlight.delete(this.current);
        this.current = place && new StaticRange(place);
        if (this.current) highlight.add(this.current);
    }

    clear(): void {
        this.showAll([]);
        this.showCurrent(undefined);
    }
}

function highlightOf(name: string, priority: number): Highlight | undefined {
    if (typeof Highlight === "undefined" || !CSS.highlights) return undefined;
    let highlight = CSS.highlights.get(name);
    if (!highlight) {
        highlight = new Highlight();
        highlight.priority = priority;
        CSS.highlights.set(name, highlight);
    }
    return highlight;
}

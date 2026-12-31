import { View } from "../view.js";
import { elementOf, follow, type Anchor } from "./follow.js";
import { endKey, focusOpener, focusToGiveBack, hasLostFocusToOpener, passOnFocus, watchInput } from "./lastInput.js";
import { addLayer, isFrame, layerHost, removeLayer, restoreFocus, type Layer } from "./layers.js";
import type { Placement } from "./place.js";

export interface FloatingProps {
    /** A click on it opens and closes. It stays pressed while open. */
    button?: HTMLElement | undefined;
    /** Where it stands beside the anchor. On the other side, when there is too little room. */
    placement?: Placement | undefined;
    onOpen?: (() => void) | undefined;
    /** However it was closed; the reason says how. */
    onClose?: ((reason: CloseReason) => void) | undefined;
    /**
     * The part of the page it belongs to: it closes when this is removed or hidden. Its anchor does the same, but a point or a function can't tell.
     */
    within?: Element | undefined;
}

/**
 * Why it was closed. "user": with Escape, its button, a press somewhere else, or by choosing something in a menu. "page": with `close` or `toggle`.
 * "dispose": it has ended. "anchor": what it stood at is removed or hidden, or what it was opened from has closed.
 */
export type CloseReason = "user" | "page" | "dispose" | "anchor";

const GAP = 4;

/**
 * What popover and menu have in common: opens beside a button, an element or a point, stays there, and closes with
 * Escape or a press somewhere else. It is in the top layer of the browser, so nothing cuts it off or lies above it.
 */
export abstract class Floating<Props extends FloatingProps> extends View<Props> implements Layer {
    /** What it is open at. */
    protected anchor: Anchor | undefined;
    private releaseButton: (() => void) | undefined;
    private stopFollowing: (() => void) | undefined;
    private opened = false;
    /** The focus is in it, or was in something there that has been removed since. */
    private isFocusInside = false;
    /** What gets the focus back. @internal */
    focusBefore: Element | null = null;

    protected constructor(root: HTMLElement, props: Props) {
        super(root, props);
        watchInput();
    }

    get isOpen(): boolean {
        return this.opened;
    }

    /** Opens it beside its button, or at another element or point: `open(event)` opens it at the mouse. */
    open(at?: Anchor): void {
        this.openWith(at, false);
    }

    close(): void {
        this.end("page");
    }

    /** What Escape and a click on its button do. */
    cancel(): void {
        this.end("user");
    }

    /** @internal */
    closeWithOwner(): void {
        this.end("anchor");
    }

    toggle(at?: Anchor): void {
        if (this.isOpen) this.close();
        else this.open(at);
    }

    override dispose(): void {
        this.end("dispose");
        super.dispose();
    }

    holds(target: Node): boolean {
        return this.root.contains(target) || (this.opener?.contains(target) ?? false);
    }

    /**
     * Gives the focus back too: the browser moves it on to what was pressed, but only when that takes it; a splitter doesn't. A frame has it already,
     * and without a `target` it was the focus itself that moved. Returns whether it is closed. @internal
     */
    closeByPress(target?: Node): boolean {
        this.end("user", target !== undefined && !isFrame(target));
        return true;
    }

    protected override onMount(): void {
        this.root.popover = "manual";
        this.listen(this.root, "focusin", () => (this.isFocusInside = true));
        this.listen(this.root, "focusout", ({ relatedTarget }) => {
            // To nothing: what had it is removed, or it goes into a frame, which `activeElement` tells.
            if (relatedTarget instanceof Node && !this.root.contains(relatedTarget)) this.isFocusInside = false;
        });
        this.connectButton();
    }

    protected override onUpdate(changes: Partial<Props>): void {
        if ("button" in changes) this.connectButton();
    }

    /** `byKeyboard`: opened with a key, so the user goes on with the keyboard. */
    protected openWith(at: Anchor | undefined, byKeyboard: boolean): void {
        if (this.isDisposed) return;
        const { button, placement, within } = this.props;
        const anchor = at ?? this.buttonAnchor();
        const element = elementOf(anchor);
        if (!anchor || (typeof anchor === "function" && !element)) throw new Error("Nothing to open at. Give the option button, or open(element) or open(event).");
        this.end("page");
        this.mount();

        this.opened = true;
        this.isFocusInside = false;
        this.anchor = anchor;
        this.focusBefore = focusToGiveBack(this.opener);
        layerHost(element ?? within).append(this.root);
        this.beforeOpen();
        this.root.showPopover();
        addLayer(this);
        try {
            this.onShown();
        } catch (error) {
            this.end("page"); // half of it would stay in the page
            throw error;
        }
        if (!this.opened) return; // what was just made has closed it
        this.stopFollowing = follow(this.root, {
            anchor,
            placement: placement ?? "bottom-start",
            gap: element ? this.gap : 0,
            shift: this.shift,
            within,
            onPlace: (where) => this.onPlace(where),
            onLost: () => this.end("anchor"),
        });
        button?.setAttribute("aria-expanded", "true");
        this.afterOpen(byKeyboard);
        this.isFocusInside ||= this.root.contains(document.activeElement); // without an event, while another window is in front
        if (this.opened) this.props.onOpen?.();
    }

    /** What stands in aria-haspopup of the button. */
    protected abstract readonly kind: "menu" | "dialog";
    protected gap = GAP;
    protected shift = 0;

    /** It is in the page, but not shown yet. */
    protected beforeOpen(): void {}

    /** It is shown, but doesn't have its place yet: the moment to make what is measured in the page. */
    protected onShown(): void {}

    /** It is shown and in its place: the moment to give it the focus. */
    protected afterOpen(_byKeyboard: boolean): void {}

    protected onPlace(_placement: Placement): void {}

    protected onClosed(): void {}

    /** Closes it for the Tab key, which goes on from the button. */
    protected closeForTab(): void {
        const { opener } = this;
        this.end("user");
        focusOpener(opener);
    }

    /** The button, or what else it is open at. */
    private get opener(): Element | undefined {
        return this.props.button ?? elementOf(this.anchor);
    }

    /** The one way in which it closes, for classes that extend it too. */
    protected end(reason: CloseReason, givesFocusBack = true): void {
        if (!this.opened) return;
        this.opened = false;
        removeLayer(this);
        this.stopFollowing?.();
        this.stopFollowing = undefined;
        // Nothing has the focus when what had it was removed. But also while it moves on from a field outside: that isn't to be stopped.
        const { activeElement } = document;
        const hadFocus =
            this.root.contains(activeElement) ||
            (activeElement === document.body && this.isFocusInside) ||
            hasLostFocusToOpener(this.root, this.opener);
        if (hadFocus) endKey();
        passOnFocus(this.root, this.focusBefore);
        this.root.remove();
        this.props.button?.setAttribute("aria-expanded", "false");
        if (givesFocusBack && hadFocus) restoreFocus(this.focusBefore);
        this.focusBefore = null;
        this.anchor = undefined;
        this.onClosed();
        this.props.onClose?.(reason);
    }

    private connectButton(): void {
        this.releaseButton?.();
        this.releaseButton = undefined;
        const { button } = this.props;
        if (!button) return;
        button.setAttribute("aria-haspopup", this.kind);
        button.setAttribute("aria-expanded", String(this.isOpen));
        const stopListening = this.listen(button, "click", (event) => {
            if (this.isOpen) this.cancel();
            else this.openWith(undefined, event.detail === 0); // Enter and Space click too, but they count no clicks
        });
        this.releaseButton = this.own(() => {
            stopListening();
            button.removeAttribute("aria-haspopup");
            button.removeAttribute("aria-expanded");
        });
    }

    /** The two parts of a split button are one, also for what opens below. */
    private buttonAnchor(): Element | undefined {
        const { button } = this.props;
        return button?.closest(".pk-split-button") ?? button;
    }
}

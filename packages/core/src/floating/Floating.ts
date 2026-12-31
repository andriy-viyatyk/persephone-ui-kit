import { View } from "../view.js";
import { elementOf, follow, type Anchor } from "./follow.js";
import { endKey, focusOpener, focusToGiveBack, passOnFocus, watchInput } from "./lastInput.js";
import { addLayer, layerHost, removeLayer, restoreFocus, type Layer } from "./layers.js";
import type { Placement } from "./place.js";

export interface FloatingProps {
    /** A click on it opens and closes. It stays pressed while open. */
    button?: HTMLElement | undefined;
    /** Where it stands beside the anchor. On the other side, when there is too little room. */
    placement?: Placement | undefined;
    onOpen?: (() => void) | undefined;
    /** However it was closed. */
    onClose?: (() => void) | undefined;
}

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
    private focusBefore: Element | null = null;

    protected constructor(root: HTMLElement, props: Props) {
        super(root, props);
        watchInput();
    }

    get isOpen(): boolean {
        return this.stopFollowing !== undefined;
    }

    /** Opens it beside its button, or at another element or point: `open(event)` opens it at the mouse. */
    open(at?: Anchor): void {
        this.openWith(at, false);
    }

    close(): void {
        this.end(true);
    }

    /** What Escape and a click on its button do. */
    cancel(): void {
        this.close();
    }

    toggle(at?: Anchor): void {
        if (this.isOpen) this.close();
        else this.open(at);
    }

    override dispose(): void {
        this.close();
        super.dispose();
    }

    holds(target: Node): boolean {
        return this.root.contains(target) || (this.opener?.contains(target) ?? false);
    }

    closeByPress(): void {
        this.end(false);
    }

    protected override onMount(): void {
        this.root.popover = "manual";
        this.connectButton();
    }

    protected override onUpdate(changes: Partial<Props>): void {
        if ("button" in changes) this.connectButton();
    }

    /** `byKeyboard`: opened with a key, so the user goes on with the keyboard. */
    protected openWith(at: Anchor | undefined, byKeyboard: boolean): void {
        if (this.isDisposed) return;
        const { button, placement } = this.props;
        const anchor = at ?? this.buttonAnchor();
        const element = elementOf(anchor);
        if (!anchor || (typeof anchor === "function" && !element)) throw new Error("Nothing to open at. Give the option button, or open(element) or open(event).");
        this.close();
        this.mount();

        this.anchor = anchor;
        this.focusBefore = focusToGiveBack(this.opener);
        layerHost(element ?? document.activeElement).append(this.root);
        this.beforeOpen();
        this.root.showPopover();
        addLayer(this);
        this.stopFollowing = follow(this.root, {
            anchor,
            placement: placement ?? "bottom-start",
            gap: element ? this.gap : 0,
            shift: this.shift,
            onPlace: (where) => this.onPlace(where),
            onLost: () => this.close(),
        });
        button?.setAttribute("aria-expanded", "true");
        this.afterOpen(byKeyboard);
        this.props.onOpen?.();
    }

    /** What stands in aria-haspopup of the button. */
    protected abstract readonly kind: "menu" | "dialog";
    protected gap = GAP;
    protected shift = 0;

    /** It is in the page, but not shown yet. */
    protected beforeOpen(): void {}

    /** It is shown and in its place: the moment to give it the focus. */
    protected afterOpen(_byKeyboard: boolean): void {}

    protected onPlace(_placement: Placement): void {}

    protected onClosed(): void {}

    /** Closes it for the Tab key, which goes on from the button. */
    protected closeForTab(): void {
        const { opener } = this;
        this.close();
        focusOpener(opener);
    }

    /** The button, or what else it is open at. */
    private get opener(): Element | undefined {
        return this.props.button ?? elementOf(this.anchor);
    }

    private end(givesFocusBack: boolean): void {
        if (!this.isOpen) return;
        removeLayer(this);
        this.stopFollowing?.();
        this.stopFollowing = undefined;
        // Nothing has the focus when what had it was removed.
        const hadFocus = this.root.contains(document.activeElement) || document.activeElement === document.body;
        if (hadFocus) endKey();
        if (!givesFocusBack) passOnFocus(this.root, this.focusBefore);
        this.root.remove();
        this.props.button?.setAttribute("aria-expanded", "false");
        if (givesFocusBack && hadFocus) restoreFocus(this.focusBefore);
        this.focusBefore = null;
        this.anchor = undefined;
        this.onClosed();
        this.props.onClose?.();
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

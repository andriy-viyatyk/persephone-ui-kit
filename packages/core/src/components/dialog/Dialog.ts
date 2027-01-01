import { endKey, focusToGiveBack, passOnFocus, watchInput } from "../../floating/lastInput.js";
import { addLayer, asRestoring, removeLayer, restoreFocus, type Layer } from "../../floating/layers.js";
import { isSameStop, tabStops } from "../../floating/tabStops.js";
import { fillIcons, icon, iconElement, type IconName } from "../../icons/icon.js";
import { setAttribute } from "../../label.js";
import { texts } from "../../texts.js";
import { View } from "../../view.js";

export interface DialogButton {
    label: string;
    /**
     * Without it the button only closes the dialog. With it the dialog closes afterwards, but stays when the function
     * returns `false`, for example because a value is wrong. For a promise the button waits, and shows it.
     */
    onClick?: (() => unknown) | undefined;
    variant?: "primary" | "danger" | undefined;
    /** The name of an icon, or an element. */
    icon?: IconName | Element | undefined;
    disabled?: boolean | undefined;
    /** On the left, apart from the others. */
    atStart?: boolean | undefined;
    /** Written as `data-name`, for tests and agents. */
    name?: string | undefined;
}

export interface DialogProps {
    title: string;
    /** The name of an icon, or an element. */
    icon?: IconName | Element | undefined;
    /** An element, the `content` of a <template>, or a text. */
    content?: Node | string | undefined;
    /** The main action comes first, what only closes the dialog last. */
    buttons?: DialogButton[] | undefined;
    /** In pixels. Without it the dialog is as wide as its content, between 300 and 640. */
    width?: number | undefined;
    /** In pixels, for content that fills the dialog. Without it the dialog is as high as its content. */
    height?: number | undefined;
    onOpen?: (() => void) | undefined;
    /** The user wants to close it without an answer: with Escape or the x. It stays when this returns `false`. */
    onCancel?: (() => unknown) | undefined;
    /** However it was closed. */
    onClose?: (() => void) | undefined;
}

const TEXT_INPUTS = ["text", "password", "search", "url", "email", "tel", "number"];

let lastId = 0;

/** A window above the page. Nothing else can be used until it is closed. */
export class Dialog extends View<DialogProps> implements Layer {
    readonly isModal = true;
    private readonly dialog = this.root as HTMLDialogElement;
    private readonly header = document.createElement("header");
    private readonly titleElement = document.createElement("h2");
    private readonly body = document.createElement("div");
    private readonly footer = document.createElement("footer");
    /** What the buttons are now. */
    private readonly buttons = new Map<HTMLButtonElement, DialogButton>();
    /** Those that wait until their work is done. */
    private readonly waiting = new Set<HTMLButtonElement>();
    /** What gets the focus back. @internal */
    focusBefore: Element | null = null;
    private opened = false;
    /** How often it was opened. Work that began before belongs to another time. */
    private openings = 0;

    constructor(props: DialogProps) {
        super(document.createElement("dialog"), props);
        watchInput();
        this.mount();
    }

    get isOpen(): boolean {
        return this.opened;
    }

    open(): void {
        if (this.opened || this.isDisposed) return;
        this.opened = true;
        this.openings++;
        this.focusBefore = focusToGiveBack();
        document.body.append(this.root);
        fillIcons(this.root);
        asRestoring(() => this.dialog.showModal());
        addLayer(this);
        this.firstFocus();
        this.props.onOpen?.();
    }

    close(): void {
        if (!this.opened) return;
        this.opened = false;
        removeLayer(this);
        endKey();
        passOnFocus(this.root, this.focusBefore);
        asRestoring(() => this.dialog.close());
        this.root.remove();
        restoreFocus(this.focusBefore);
        this.focusBefore = null;
        const waiting = [...this.waiting];
        this.waiting.clear();
        for (const element of waiting) this.showButton(element); // the next time they can be pressed
        this.props.onClose?.();
    }

    /** What Escape and the x do. */
    cancel(): void {
        if (this.opened && this.props.onCancel?.() !== false) this.close();
    }

    override dispose(): void {
        this.close();
        super.dispose();
    }

    /** A click beside it doesn't close it: what was entered would be lost. */
    holds(): boolean {
        return true;
    }

    closeByPress(): void {}

    protected override onMount(): void {
        const { root, header, titleElement, body, footer } = this;
        root.className = "pk-dialog";
        root.tabIndex = -1;
        header.className = "pk-panel-header";
        titleElement.className = "pk-panel-title";
        titleElement.id = `pk-dialog-title-${++lastId}`;
        titleElement.dataset.name = "dialog-title";
        root.setAttribute("aria-labelledby", titleElement.id);
        body.className = "pk-panel-body";
        footer.className = "pk-dialog-buttons";
        root.append(header, body, footer);

        // The browser's own way to close it, when Escape didn't come as a key.
        this.listen(root, "cancel", (event) => {
            if (event.target !== root) return; // the one of a file input comes here too
            event.preventDefault();
            this.cancel();
        });
        // Chromium closes it on the second Escape, whatever one does. When it has to stay, it opens again.
        this.listen(root, "close", (event) => {
            if (event.target !== root || this.dialog.open) return;
            this.cancel();
            if (this.opened) asRestoring(() => this.dialog.showModal());
        });
        this.listen(root, "keydown", (event) => this.onKeyDown(event));
        // A click beside it doesn't take the focus out of a field either.
        this.listen(root, "mousedown", (event) => {
            if (event.target === root) event.preventDefault();
        });

        this.showHeader();
        this.showContent();
        this.showButtons();
        this.showSize();
    }

    protected override onUpdate(changes: Partial<DialogProps>): void {
        if ("title" in changes || "icon" in changes) this.showHeader();
        if ("content" in changes) this.showContent();
        if ("buttons" in changes) this.showButtons();
        if ("width" in changes || "height" in changes) this.showSize();
        if (this.opened) fillIcons(this.root);
    }

    private showHeader(): void {
        const { title, icon: own } = this.props;
        this.titleElement.textContent = title;
        const close = document.createElement("button");
        close.type = "button";
        close.className = "pk-icon-button pk-push";
        close.dataset.name = "dialog-close";
        close.title = texts.close;
        close.setAttribute("aria-label", texts.close);
        close.append(icon("close"));
        close.onclick = () => this.cancel();
        this.header.replaceChildren(...(own ? [iconElement(own)] : []), this.titleElement, close);
    }

    private showContent(): void {
        const { content = "" } = this.props;
        this.body.replaceChildren(content);
        this.body.toggleAttribute("data-text", typeof content === "string");
        this.body.hidden = content === "";
    }

    private showSize(): void {
        const { width, height } = this.props;
        this.root.style.width = width === undefined ? "" : `${width}px`;
        this.root.style.height = height === undefined ? "" : `${height}px`;
    }

    private showButtons(): void {
        const { buttons = [] } = this.props;
        const elements = [...this.buttons.keys()];
        const focused = elements.indexOf(document.activeElement as HTMLButtonElement);
        // The elements stay: one that the mouse is just pressing would lose the click.
        for (const element of elements.slice(buttons.length)) {
            this.buttons.delete(element);
            element.remove();
        }
        buttons.forEach((button, index) => {
            const element = elements[index] ?? this.addButton();
            this.buttons.set(element, button);
            this.showButton(element);
        });
        this.footer.hidden = buttons.length === 0;
        // The one that had the focus is gone or can't be used now: Escape would do nothing.
        const kept = elements[focused];
        if (focused >= 0 && !(kept?.isConnected && !kept.disabled)) this.focus(undefined);
    }

    private addButton(): HTMLButtonElement {
        const element = document.createElement("button");
        element.type = "button";
        element.className = "pk-button";
        element.onclick = () => void this.press(element);
        this.footer.append(element);
        return element;
    }

    private showButton(element: HTMLButtonElement): void {
        const button = this.buttons.get(element);
        if (!button) return;
        const isWaiting = this.waiting.has(element);
        element.disabled = isWaiting || (button.disabled ?? false);
        setAttribute(element, "data-variant", button.variant);
        setAttribute(element, "data-name", button.name);
        element.toggleAttribute("data-start", button.atStart ?? false);
        const parts: (Node | string)[] = [button.label];
        if (isWaiting) {
            const spinner = document.createElement("span");
            spinner.className = "pk-spinner";
            parts.unshift(spinner);
        } else if (button.icon) parts.unshift(iconElement(button.icon));
        element.replaceChildren(...parts);
    }

    private async press(element: HTMLButtonElement): Promise<void> {
        const answer = this.buttons.get(element)?.onClick?.();
        if (!(answer instanceof Promise)) {
            if (answer !== false) this.close();
            return;
        }
        const { openings } = this;
        this.waiting.add(element);
        this.showButton(element);
        this.focus(undefined); // a disabled button would lose it to the page
        try {
            // The user may have closed it meanwhile, and opened it again for something else.
            if ((await answer) !== false && openings === this.openings) this.close();
        } finally {
            // It goes on when it is still open: the value was wrong, or the work failed. The page gets the error.
            if (this.opened && openings === this.openings) {
                this.waiting.delete(element);
                this.showButton(element);
                if (document.activeElement === this.root) element.focus();
            }
        }
    }

    private focus(target: HTMLElement | undefined): void {
        target?.focus();
        if (!this.root.contains(document.activeElement)) this.root.focus();
        else if (!target && document.activeElement !== this.root) this.root.focus();
    }

    /**
     * What has autofocus, or the first field. Without fields it is the button that only closes: Enter, pressed too
     * early, does no harm there.
     */
    private firstFocus(): void {
        const { body, footer } = this;
        const field = "input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [contenteditable]:not([contenteditable=false])";
        const harmless = (this.props.buttons ?? []).findIndex((button) => !button.onClick && !button.disabled);
        this.focus(
            body.querySelector<HTMLElement>("[autofocus]") ??
                body.querySelector<HTMLElement>(field) ??
                (footer.children[harmless] as HTMLElement | undefined),
        );
    }

    /** After the last one comes the first. The browser would go out of the page in between. */
    private goRound(event: KeyboardEvent): void {
        const stops = tabStops(this.root);
        const [from, to] = event.shiftKey ? [stops[0], stops.at(-1)] : [stops.at(-1), stops[0]];
        const active = document.activeElement;
        if (!from || !to || !(isSameStop(active, from) || (event.shiftKey && active === this.root))) return;
        event.preventDefault();
        to.focus();
    }

    private onKeyDown(event: KeyboardEvent): void {
        if (event.key === "Tab" && !event.defaultPrevented) this.goRound(event);
        if (event.key !== "Enter" || event.defaultPrevented || event.isComposing) return;
        const { target } = event;
        // Still held from opening the dialog, it would press the button that has the focus now.
        if (event.repeat && target instanceof HTMLButtonElement) event.preventDefault();
        if (event.repeat || !(target instanceof HTMLInputElement) || !TEXT_INPUTS.includes(target.type)) return;
        // In a field with one line Enter is the main action. A popover that was opened from the dialog lies in it too, but isn't in its body.
        if (!this.body.contains(target)) return;
        const main = this.footer.querySelector<HTMLButtonElement>('[data-variant="primary"]:not(:disabled)');
        if (!main) return;
        event.preventDefault();
        main.click();
    }
}

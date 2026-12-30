import { addLayer, asRestoring, removeLayer, restoreFocus, type Layer } from "../../floating/layers.js";
import { isSameStop, tabStops } from "../../floating/tabStops.js";
import { fillIcons, icon, type IconName } from "../../icons/icon.js";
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
    icon?: IconName | undefined;
    disabled?: boolean | undefined;
    /** On the left, apart from the others. */
    atStart?: boolean | undefined;
}

export interface DialogProps {
    title: string;
    icon?: IconName | undefined;
    /** An element, the `content` of a <template>, or a text. */
    content?: Node | string | undefined;
    /** The main action is the last one. */
    buttons?: DialogButton[] | undefined;
    /** In pixels. Without it the dialog is as wide as its content, between 300 and 640. */
    width?: number | undefined;
    /** In pixels, for content that fills the dialog. Without it the dialog is as high as its content. */
    height?: number | undefined;
    onOpen?: (() => void) | undefined;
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
    private focusBefore: Element | null = null;
    private opened = false;

    constructor(props: DialogProps) {
        super(document.createElement("dialog"), props);
        this.mount();
    }

    get isOpen(): boolean {
        return this.opened;
    }

    open(): void {
        if (this.opened) return;
        this.opened = true;
        this.focusBefore = document.activeElement;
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
        asRestoring(() => this.dialog.close());
        this.root.remove();
        restoreFocus(this.focusBefore);
        this.focusBefore = null;
        this.props.onClose?.();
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
        root.setAttribute("aria-labelledby", titleElement.id);
        body.className = "pk-panel-body";
        footer.className = "pk-dialog-buttons";
        root.append(header, body, footer);

        // The browser's own way to close it, when Escape didn't come as a key.
        this.listen(root, "cancel", (event) => {
            if (event.target !== root) return; // the one of a file input comes here too
            event.preventDefault();
            this.close();
        });
        this.listen(root, "close", (event) => {
            if (event.target === root && !this.dialog.open) this.close();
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
        const { title, icon: name } = this.props;
        this.titleElement.textContent = title;
        const close = document.createElement("button");
        close.type = "button";
        close.className = "pk-icon-button pk-push";
        close.title = texts.close;
        close.setAttribute("aria-label", texts.close);
        close.append(icon("close"));
        close.onclick = () => this.close();
        this.header.replaceChildren(...(name ? [icon(name)] : []), this.titleElement, close);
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
        const focused = [...this.footer.children].indexOf(document.activeElement as Element);
        this.footer.replaceChildren(...buttons.map((button) => this.buttonElement(button)));
        this.footer.hidden = buttons.length === 0;
        // Changed while one of them had the focus: it goes to the one in its place, or else Escape would do nothing.
        if (focused >= 0) this.focus(this.footer.children[focused] as HTMLElement | undefined);
    }

    private buttonElement(button: DialogButton): HTMLButtonElement {
        const element = document.createElement("button");
        element.type = "button";
        element.className = "pk-button";
        element.disabled = button.disabled ?? false;
        if (button.variant) element.dataset.variant = button.variant;
        element.toggleAttribute("data-start", button.atStart ?? false);
        element.append(...(button.icon ? [icon(button.icon)] : []), button.label);
        element.onclick = () => void this.press(button, element);
        return element;
    }

    private async press(button: DialogButton, element: HTMLButtonElement): Promise<void> {
        const answer = button.onClick?.();
        if (!(answer instanceof Promise)) {
            if (answer !== false) this.close();
            return;
        }
        const spinner = document.createElement("span");
        spinner.className = "pk-spinner";
        const ownIcon = element.querySelector("svg");
        ownIcon?.remove();
        element.prepend(spinner);
        element.disabled = true;
        this.focus(undefined); // a disabled button would lose it to the page
        try {
            if ((await answer) !== false) this.close();
        } finally {
            // It goes on when it is still open: the value was wrong, or the work failed. The page gets the error.
            if (ownIcon) spinner.replaceWith(ownIcon);
            else spinner.remove();
            element.disabled = false;
            if (this.opened && document.activeElement === this.root) element.focus();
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
        // In a field with one line Enter is the main action.
        const main = this.footer.querySelector<HTMLButtonElement>('[data-variant="primary"]:enabled');
        if (!main) return;
        event.preventDefault();
        main.click();
    }
}

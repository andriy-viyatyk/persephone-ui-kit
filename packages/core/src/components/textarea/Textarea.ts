import { View } from "../../view.js";

export interface TextareaProps {
    value?: string;
    /** After every change by the user, not after `update`. */
    onChange?: (value: string) => void;
    /** The element with the label: it names the textarea, and a click on it goes there. Or the name, when none is shown. */
    label?: HTMLElement | string;
    placeholder?: string;
    /** Height at least, in lines. */
    minRows?: number;
    /** Height at most, in lines; more text scrolls. */
    maxRows?: number;
    /** As high as its container, whatever the text. */
    fill?: boolean;
    /** Long text wraps, but there are no line breaks in it. */
    singleLine?: boolean;
    size?: "small";
    disabled?: boolean;
    /** The text can be selected and copied, but not changed. */
    readOnly?: boolean;
    invalid?: boolean;
}

let lastLabelId = 0;

/** Text of several lines, in a <div> that grows with it. */
export class Textarea extends View<TextareaProps> {
    private releaseLabel: (() => void) | undefined;

    constructor(props: TextareaProps = {}) {
        super(document.createElement("div"), props);
    }

    get value(): string {
        return this.props.value ?? "";
    }

    focus(): void {
        this.root.focus();
    }

    protected override onMount(): void {
        this.root.className = "pk-input pk-textarea";
        this.root.setAttribute("role", "textbox");
        this.root.spellcheck = false;
        this.listen(this.root, "input", () => this.takeInput());
        // After keydown and paste, so a page that handles one of them only has to call preventDefault.
        this.listen(this.root, "beforeinput", (event) => this.keepOneLine(event));
        this.showText();
        this.showState();
        this.showLabel();
    }

    protected override onUpdate(changes: Partial<TextareaProps>): void {
        if ("value" in changes) this.showText();
        this.showState();
        if ("label" in changes) this.showLabel();
    }

    private takeInput(): void {
        let text = readText(this.root);
        // A drop, for example: beforeinput has handled the usual ways.
        if (this.props.singleLine && text.includes("\n")) {
            text = text.replaceAll("\n", "");
            this.root.textContent = text;
            getSelection()?.selectAllChildren(this.root);
            getSelection()?.collapseToEnd();
        }
        this.props.value = text;
        this.showEmpty();
        this.props.onChange?.(text);
    }

    private keepOneLine(event: InputEvent): void {
        if (!this.props.singleLine) return;
        if (event.inputType === "insertLineBreak" || event.inputType === "insertParagraph") {
            event.preventDefault();
        } else if (event.inputType === "insertFromPaste") {
            // `data` in a plain-text field; the standard also allows `dataTransfer`.
            const text = event.data ?? event.dataTransfer?.getData("text/plain") ?? "";
            if (!/[\r\n]/.test(text)) return;
            event.preventDefault();
            // The only way to insert text that Ctrl+Z takes back.
            document.execCommand("insertText", false, text.replace(/[\r\n]+/g, ""));
        }
    }

    private showText(): void {
        const text = this.value.replace(/\r\n?/g, "\n");
        this.props.value = text;
        // Writing the same text again would move the caret to the start.
        if (readText(this.root) !== text) this.root.textContent = text.endsWith("\n") ? text + "\n" : text;
        this.showEmpty();
    }

    private showEmpty(): void {
        this.root.toggleAttribute("data-empty", this.value === "");
    }

    private showState(): void {
        const { placeholder, minRows, maxRows, fill, singleLine, size, disabled, readOnly, invalid } = this.props;
        const { root } = this;
        root.contentEditable = disabled || readOnly ? "false" : "plaintext-only";
        // Text that is only read is scrolled and copied with the keyboard too.
        if (disabled) root.removeAttribute("tabindex");
        else root.tabIndex = 0;
        setAttribute(root, "aria-multiline", singleLine ? "false" : "true");
        setAttribute(root, "aria-disabled", disabled ? "true" : undefined);
        setAttribute(root, "aria-readonly", readOnly ? "true" : undefined);
        setAttribute(root, "aria-invalid", invalid ? "true" : undefined);
        setAttribute(root, "aria-placeholder", placeholder);
        setAttribute(root, "data-size", size);
        root.toggleAttribute("data-fill", fill ?? false);
        setRows(root, "--min-rows", minRows);
        setRows(root, "--max-rows", maxRows);
    }

    private showLabel(): void {
        this.releaseLabel?.();
        this.releaseLabel = undefined;
        const { label } = this.props;
        const element = label instanceof HTMLElement ? label : undefined;
        if (element) {
            element.id ||= `pk-label-${++lastLabelId}`;
            this.releaseLabel = this.listen(element, "click", () => this.focus());
        }
        setAttribute(this.root, "aria-labelledby", element?.id);
        setAttribute(this.root, "aria-label", typeof label === "string" ? label : undefined);
    }
}

/**
 * Line breaks are characters, or <br> in some places. The last one is not part of the text: the browser needs it to show
 * an empty last line, and adds and removes it by itself.
 */
function readText(root: HTMLElement): string {
    let text = "";
    const nodes = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
        const node = nodes.currentNode;
        if (node instanceof Text) text += node.data;
        else if (node.nodeName === "BR") text += "\n";
    }
    return text.endsWith("\n") ? text.slice(0, -1) : text;
}

function setAttribute(element: HTMLElement, name: string, value: string | undefined): void {
    if (value === undefined) element.removeAttribute(name);
    else element.setAttribute(name, value);
}

function setRows(element: HTMLElement, name: string, rows: number | undefined): void {
    if (rows === undefined) element.style.removeProperty(name);
    else element.style.setProperty(name, String(rows));
}

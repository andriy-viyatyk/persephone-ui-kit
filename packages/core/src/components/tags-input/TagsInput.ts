import { icon } from "../../icons/icon.js";
import { setAttribute, showLabel } from "../../label.js";
import { hasWords, searchWords } from "../../search.js";
import { texts } from "../../texts.js";
import { View } from "../../view.js";
import type { ListItem } from "../list/ListBase.js";
import { Suggestions } from "../suggestions/Suggestions.js";
import { setTooltip } from "../tooltip/tooltip.js";

export interface TagsInputProps {
    /** The tags, in the order in which they stand there. */
    value?: string[] | undefined;
    /** The user has added or removed something. */
    onChange?: ((value: string[]) => void) | undefined;
    /** Tags that exist already. Those that aren't in the field yet are offered below it. */
    suggestions?: string[] | undefined;
    /** `false`: only `suggestions` can be added, for example in a filter. */
    allowNew?: boolean | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
    /** Stands in the field while there are no tags. */
    placeholder?: string | undefined;
    /** Height of the suggestions at most, in rows. */
    maxRows?: number | undefined;
    size?: "small" | undefined;
    disabled?: boolean | undefined;
    readOnly?: boolean | undefined;
    invalid?: boolean | undefined;
}

/** Ends a tag, typed or pasted. */
const SEPARATOR = /[,\n]/;

/** A field with several words, each of them a tag that can be removed. */
export class TagsInput extends View<TagsInputProps> {
    private readonly input = document.createElement("input");
    private readonly tags = new Map<string, HTMLElement>();
    private readonly suggestions: Suggestions;
    private releaseLabel: (() => void) | undefined;

    constructor(props: TagsInputProps = {}) {
        super(document.createElement("div"), props);
        const { root, input } = this;
        this.suggestions = new Suggestions({
            field: root,
            input,
            words: () => searchWords(input.value),
            takesFirst: () => this.props.allowNew === false,
            onPick: (item) => {
                input.value = "";
                this.add([item.label]);
            },
        });
    }

    get value(): string[] {
        return [...(this.props.value ?? [])];
    }

    focus(): void {
        this.input.focus({ preventScroll: true });
    }

    protected override onMount(): void {
        const { root, input } = this;
        root.className = "pk-input pk-tags-input";
        input.type = "text";
        input.autocomplete = "off";
        input.spellcheck = false;
        input.dataset.clearable = "false"; // every tag has its own x
        root.append(input);

        this.listen(root, "mousedown", (event) => this.onPress(event));
        this.listen(root, "click", (event) => this.onClick(event));
        // On the input itself, and before there is a list, which listens there too: so this one comes first.
        this.listen(input, "keydown", (event) => {
            if (!event.isComposing) this.onInputKey(event);
        });
        this.listen(root, "keydown", (event) => {
            if (event.target !== input) this.onTagKey(event);
        });
        this.listen(input, "input", (event) => this.onInput(event));
        this.listen(input, "paste", (event) => this.onPaste(event));
        this.listen(root, "focusout", (event) => {
            const isInside = event.relatedTarget instanceof Node && root.contains(event.relatedTarget);
            // The input still has the focus when the whole window has lost it.
            if (!isInside && document.activeElement !== input) this.leave();
        });
        this.own(() => this.suggestions.dispose());
        this.own(() => this.releaseLabel?.());
        this.showName();
        this.showTags();
        this.showState();
    }

    protected override onUpdate(changes: Partial<TagsInputProps>): void {
        if ("label" in changes) this.showName();
        if (this.props.disabled || this.props.readOnly) this.suggestions.close();
        this.showTags();
        this.showState();
        this.showSuggestions();
    }

    // What is shown

    private showState(): void {
        const { root, input } = this;
        const { size, disabled, readOnly, invalid, suggestions } = this.props;
        setAttribute(root, "data-size", size);
        root.toggleAttribute("data-readonly", readOnly ?? false);
        input.disabled = disabled ?? false;
        input.readOnly = readOnly ?? false;
        setAttribute(input, "aria-invalid", invalid ? "true" : undefined);
        this.suggestions.offer(suggestions !== undefined && !readOnly);
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.input, this.props.label, () => this.focus());
    }

    private showTags(): void {
        const { root, input, tags } = this;
        const value = new Set(this.value);
        for (const [tag, element] of tags) {
            if (value.has(tag)) continue;
            element.remove();
            tags.delete(tag);
        }
        let next = root.firstElementChild!;
        for (const tag of value) {
            let element = tags.get(tag);
            if (!element) tags.set(tag, (element = this.newTag(tag)));
            if (element === next) next = next.nextElementSibling!;
            else next.before(element);
        }
        for (const element of tags.values()) removeButton(element).disabled = this.props.disabled ?? false;
        input.placeholder = value.size === 0 ? (this.props.placeholder ?? "") : "";
        setAttribute(input, "aria-description", value.size > 0 ? [...value].join(", ") : undefined);
    }

    private newTag(tag: string): HTMLElement {
        const element = document.createElement("span");
        const text = document.createElement("span");
        const button = document.createElement("button");
        element.className = "pk-tag";
        text.className = "pk-tag-text";
        text.textContent = tag;
        button.type = "button";
        button.className = "pk-tag-remove";
        button.tabIndex = -1; // with the keyboard one gets there from the input, with the arrow keys
        button.title = texts.remove;
        button.setAttribute("aria-label", `${texts.remove}: ${tag}`);
        button.append(icon("close"));
        element.append(text, button);
        setTooltip(element, () => (text.scrollWidth > text.clientWidth ? tag : undefined));
        return element;
    }

    // Adding and removing

    /** How the tag is written that the user means, or `undefined`, when it can't be added. */
    private resolve(typed: string): string | undefined {
        const text = typed.trim();
        if (text === "") return undefined;
        const lower = text.toLocaleLowerCase();
        const known = [...this.value, ...(this.props.suggestions ?? [])];
        const found = known.includes(text) ? text : known.find((tag) => tag.toLocaleLowerCase() === lower);
        return found ?? (this.props.allowNew === false ? undefined : text);
    }

    /** Returns whether all of them are in the field now. */
    private add(typed: string[]): boolean {
        const value = new Set(this.value);
        const { size } = value;
        let isComplete = true;
        for (const text of typed) {
            const tag = this.resolve(text);
            if (tag === undefined) isComplete &&= text.trim() === "";
            else if (value.has(tag)) this.tags.get(tag)?.animate({ opacity: [1, 0.2, 1] }, 400); // look, it is there
            else value.add(tag);
        }
        if (value.size > size) this.change([...value]);
        return isComplete;
    }

    /** What is typed becomes a tag. Something that can't be added stays there. */
    private addTyped(): boolean {
        const { input } = this;
        const isAdded = this.add([input.value]);
        if (isAdded) input.value = "";
        return isAdded;
    }

    /** The keyboard goes on with the tag beside it, or with the input. */
    private remove(tag: string, focus?: "previous" | "next"): void {
        const element = this.tags.get(tag)!;
        const beside = focus === "previous" ? (element.previousElementSibling ?? element.nextElementSibling) : element.nextElementSibling;
        if (focus) this.focusOn(beside!);
        this.change(this.value.filter((one) => one !== tag));
    }

    private change(value: string[]): void {
        this.props.value = value;
        this.showTags();
        this.showSuggestions();
        this.props.onChange?.([...value]);
    }

    // The suggestions

    private get free(): string[] {
        const value = new Set(this.value);
        return (this.props.suggestions ?? []).filter((tag) => !value.has(tag));
    }

    private openList(): void {
        if (this.suggestions.isOpen || this.props.disabled || this.props.readOnly) return;
        if (this.hasSuggestions(this.free)) this.showList();
    }

    private showList(): void {
        this.suggestions.show(this.free.map(toItem), {
            label: this.props.label,
            size: this.props.size,
            maxRows: this.props.maxRows,
        });
    }

    /** After a change of the tags, or of what there is to choose from. */
    private showSuggestions(): void {
        if (!this.suggestions.isOpen) return;
        if (this.hasSuggestions(this.free)) this.showList();
        else this.suggestions.close();
    }

    /** "Nothing found" is only worth a list when nothing else can be added. */
    private hasSuggestions(free: string[]): boolean {
        if (this.props.allowNew === false) return free.length > 0;
        const words = searchWords(this.input.value);
        return free.some((tag) => hasWords(tag, words));
    }

    // Mouse

    private onPress(event: MouseEvent): void {
        const { input } = this;
        if (event.target !== input) event.preventDefault(); // the focus stays in the input
        if (event.button !== 0 || this.props.disabled || removedBy(event)) return;
        this.focus();
        this.openList();
    }

    private onClick(event: MouseEvent): void {
        const element = removedBy(event);
        const tag = element && this.tagOf(element);
        if (tag === undefined) return;
        this.remove(tag, event.detail === 0 ? "next" : undefined); // Enter and Space click too, but they count no clicks
    }

    // Keyboard

    private onInputKey(event: KeyboardEvent): void {
        const { input } = this;
        const isAtStart = input.selectionStart === 0 && input.selectionEnd === 0;
        switch (event.key) {
            case "Enter":
                if (event.ctrlKey || event.metaKey) {
                    // It is for the form around it, which gets the typed text as a tag.
                    this.addTyped();
                    this.suggestions.close();
                } else if (this.suggestions.isAtItem) {
                    return; // the list takes it
                } else if (input.value.trim() === "") {
                    this.suggestions.close(); // now it is for the form
                } else {
                    event.preventDefault();
                    if (this.addTyped()) this.suggestions.close();
                }
                return;
            case "ArrowDown":
            case "ArrowUp":
                if (this.suggestions.isOpen) return;
                this.openList();
                event.preventDefault();
                return;
            case "Backspace":
                if (event.repeat || input.value !== "" || !isAtStart) return;
                break;
            case "ArrowLeft":
                if (!isAtStart || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
                break;
            default:
                return;
        }
        const last = input.previousElementSibling;
        if (!last || this.props.readOnly) return;
        event.preventDefault();
        this.suggestions.close();
        this.focusOn(last);
    }

    /** On a tag */
    private onTagKey(event: KeyboardEvent): void {
        const element = (event.target as Element).closest(".pk-tag");
        const tag = element && this.tagOf(element);
        if (!element || !tag || event.ctrlKey || event.altKey || event.metaKey) return;
        switch (event.key) {
            case "ArrowLeft":
                this.focusOn(element.previousElementSibling ?? element);
                break;
            case "ArrowRight":
                this.focusOn(element.nextElementSibling!);
                break;
            case "Home":
                this.focusOn(this.root.firstElementChild!);
                break;
            case "End":
                this.focusOn(this.input);
                break;
            case "Backspace":
            case "Delete":
                if (!event.repeat) this.remove(tag, event.key === "Delete" ? "next" : "previous");
                break;
            default:
                // Typing goes on in the input, which gets this letter too.
                if (event.key.length === 1 && event.key !== " ") this.focus();
                return;
        }
        event.preventDefault();
    }

    /** On a tag, or on the input. */
    private focusOn(element: Element): void {
        if (element === this.input) this.focus();
        else removeButton(element).focus();
    }

    private tagOf(element: Element): string | undefined {
        for (const [tag, one] of this.tags) if (one === element) return tag;
        return undefined;
    }

    // Typing

    private onInput(event: Event): void {
        const { input } = this;
        if (event instanceof InputEvent && event.isComposing) return;
        if (SEPARATOR.test(input.value)) this.addSeveral(input.value);
        if (input.value === "" && !this.suggestions.isOpen) return;
        if (this.hasSuggestions(this.free)) this.openList();
        else this.suggestions.close();
    }

    /** An `<input>` would join several lines to one. */
    private onPaste(event: ClipboardEvent): void {
        const text = event.clipboardData?.getData("text/plain") ?? "";
        if (this.props.readOnly || !text.trim().includes("\n")) return;
        event.preventDefault();
        this.addSeveral(`${this.input.value}\n${text}`);
    }

    private addSeveral(text: string): void {
        // Those that can't be added stay there, for the user to see.
        const refused = text.split(SEPARATOR).filter((part) => part.trim() !== "" && this.resolve(part) === undefined);
        this.input.value = "";
        this.add(text.split(SEPARATOR));
        this.input.value = refused.map((part) => part.trim()).join(" ");
        if (!this.input.value) this.suggestions.close();
    }

    /** The user goes on somewhere else, perhaps with a click on "Save". */
    private leave(): void {
        this.suggestions.close();
        this.addTyped();
        this.input.value = "";
    }
}

function toItem(tag: string): ListItem {
    return { value: tag, label: tag };
}

function removeButton(tag: Element): HTMLButtonElement {
    return tag.querySelector<HTMLButtonElement>(".pk-tag-remove")!;
}

/** The tag whose x was pressed. */
function removedBy(event: Event): Element | undefined {
    const button = event.target instanceof Element ? event.target.closest(".pk-tag-remove") : null;
    return button?.closest(".pk-tag") ?? undefined;
}

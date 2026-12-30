import { icon } from "../../icons/icon.js";
import { setAttribute, showLabel } from "../../label.js";
import { searchWords } from "../../search.js";
import { View } from "../../view.js";
import { CLEAR_EVENT } from "../input/clearButtons.js";
import { Suggestions } from "../suggestions/Suggestions.js";
import { setTooltip } from "../tooltip/tooltip.js";
import { cleanPath, findItems, itemsIn, splitPath, type PathItem } from "./pathLevels.js";

export interface PathInputProps {
    value?: string | undefined;
    /** The user has finished a path: with Enter, by choosing it, or by leaving the field. */
    onChange?: ((value: string) => void) | undefined;
    /** With every letter. */
    onInput?: ((value: string) => void) | undefined;
    /** Paths that exist already. The user is led through them level by level. A folder needs no entry of its own. */
    paths?: string[] | undefined;
    /** Stands between the names, "/" without it. */
    separator?: string | undefined;
    /** Nothing is suggested below this level. */
    maxDepth?: number | undefined;
    /** The element with the label, or the name, when none is shown. */
    label?: HTMLElement | string | undefined;
    placeholder?: string | undefined;
    /** Height of the suggestions at most, in rows. */
    maxRows?: number | undefined;
    size?: "small" | undefined;
    disabled?: boolean | undefined;
    readOnly?: boolean | undefined;
    invalid?: boolean | undefined;
}

/** A field for a path. Below it the user finds what there is in the folder that is typed so far. */
export class PathInput extends View<PathInputProps> {
    private readonly input: HTMLInputElement;
    private readonly suggestions: Suggestions<PathItem>;
    /** Since the list has opened. Before that it shows the whole folder, not only what is like the name in the field. */
    private hasTyped = false;
    /** What the page knows. A page that takes every letter gives it back as `value`, and still gets `onChange`. */
    private finished = "";
    private releaseLabel: (() => void) | undefined;

    constructor(props: PathInputProps = {}) {
        const input = document.createElement("input");
        super(input, props);
        this.input = input;
        this.suggestions = new Suggestions<PathItem>({
            field: input,
            input,
            words: () => (this.hasTyped ? searchWords(this.typed.name) : []),
            onPick: (item) => this.pick(item),
        });
    }

    /** What stands in the field, also while the user is typing. */
    get value(): string {
        return cleanPath(this.input.value, this.separator);
    }

    focus(): void {
        this.input.focus({ preventScroll: true });
    }

    protected override onMount(): void {
        const { input, suggestions } = this;
        input.type = "text";
        input.className = "pk-input pk-path-input";
        input.autocomplete = "off";
        input.spellcheck = false;
        input.value = this.finished = this.props.value ?? "";
        setTooltip(input, () => {
            const isCutOff = input.scrollWidth > input.clientWidth && document.activeElement !== input;
            return isCutOff ? input.value : undefined;
        });

        this.listen(input, "mousedown", (event) => {
            if (event.button === 0) this.openList();
        });
        // Before there is a list, which listens there too: so this one comes first.
        this.listen(input, "keydown", (event) => {
            if (!event.isComposing) this.onKey(event);
        });
        this.listen(input, "input", () => this.onTyped());
        this.listen(input, "blur", () => {
            // The input still has the focus when the whole window has lost it.
            if (document.activeElement !== input) this.commit();
        });
        const onClear = (event: Event) => {
            event.preventDefault();
            input.value = "";
            this.props.onInput?.("");
            this.commit();
        };
        input.addEventListener(CLEAR_EVENT, onClear);
        this.own(() => input.removeEventListener(CLEAR_EVENT, onClear));
        this.own(() => suggestions.dispose());
        this.own(() => this.releaseLabel?.());
        this.showName();
        this.showState();
    }

    protected override onUpdate(changes: Partial<PathInputProps>): void {
        // The same path isn't written again: the user may be typing the next name of it.
        if ("value" in changes && (changes.value ?? "") !== this.value) {
            this.input.value = this.finished = changes.value ?? "";
            this.hasTyped = false;
        }
        if ("label" in changes) this.showName();
        this.showState();
        if (this.suggestions.isOpen) this.showList();
    }

    private showState(): void {
        const { input } = this;
        const { placeholder, size, disabled, readOnly, invalid, paths } = this.props;
        input.placeholder = placeholder ?? "";
        input.disabled = disabled ?? false;
        input.readOnly = readOnly ?? false;
        setAttribute(input, "data-size", size);
        setAttribute(input, "aria-invalid", invalid ? "true" : undefined);
        this.suggestions.offer(paths !== undefined && !readOnly);
    }

    private showName(): void {
        this.releaseLabel?.();
        this.releaseLabel = showLabel(this.input, this.props.label, () => this.focus());
    }

    private get separator(): string {
        return this.props.separator || "/";
    }

    private get typed(): { folder: string; name: string } {
        return splitPath(this.input.value.trimStart(), this.separator);
    }

    // The suggestions

    private openList(): void {
        if (this.suggestions.isOpen) return;
        this.hasTyped = false;
        this.showList();
    }

    /** Opens the list, changes it, or closes it, when there is nothing to suggest. */
    private showList(): void {
        const { paths = [], maxDepth, label, size, maxRows, disabled, readOnly } = this.props;
        const { folder, name } = this.typed;
        const all = disabled || readOnly ? [] : itemsIn(folder, paths, { separator: this.separator, maxDepth });
        const items = this.hasTyped ? findItems(all, name) : all;
        const only = items.length === 1 ? items[0]! : undefined;
        const isComplete = only !== undefined && !only.isFolder && only.label === name;
        if (items.length === 0 || isComplete) {
            this.suggestions.close();
            return;
        }
        for (const item of items) if (item.isFolder) item.trailing = goesOn;
        const current = this.hasTyped ? undefined : all.find((item) => item.label === name)?.value;
        this.suggestions.show(items, { label, size, maxRows, current });
    }

    private pick(item: PathItem): void {
        const { input, separator } = this;
        input.value = item.isFolder ? item.value + separator : item.value;
        input.setSelectionRange(input.value.length, input.value.length);
        input.scrollLeft = input.scrollWidth;
        this.hasTyped = false;
        this.props.onInput?.(this.value);
        if (item.isFolder) this.showList();
        else this.commit();
    }

    private onTyped(): void {
        this.hasTyped = true;
        this.props.onInput?.(this.value);
        // Someone who empties the field doesn't look for something else yet.
        if (this.input.value !== "" || this.suggestions.isOpen) this.showList();
    }

    // Finishing

    private commit(): void {
        const { input, value } = this;
        this.suggestions.close();
        this.hasTyped = false;
        if (input.value !== value) input.value = value;
        if (value === this.finished) return;
        this.finished = value;
        this.props.onChange?.(value);
    }

    private onKey(event: KeyboardEvent): void {
        const { suggestions } = this;
        const hasModifier = event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;
        switch (event.key) {
            case "Enter":
                if (this.props.readOnly || (suggestions.isAtItem && !hasModifier)) return; // the list takes it
                // The first Enter is for the path. Without a list, or with Ctrl, it is for the form around it too.
                if (suggestions.isOpen && !event.ctrlKey && !event.metaKey) event.preventDefault();
                this.commit();
                return;
            case "Tab":
                if (!suggestions.isAtItem || hasModifier) return;
                event.preventDefault();
                suggestions.pickActive();
                return;
            case "ArrowDown":
            case "ArrowUp":
                if (hasModifier) return;
                if (!suggestions.isOpen) {
                    this.openList();
                    suggestions.goToCurrent();
                    event.preventDefault();
                } else if (suggestions.goToCurrent()) event.preventDefault();
        }
    }
}

/** At the end of a folder. The same function for every row, so a row keeps its icon. */
function goesOn(): Element {
    return icon("chevron-right");
}

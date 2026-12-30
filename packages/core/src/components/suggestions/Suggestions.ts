import { setAttribute } from "../../label.js";
import { List } from "../list/List.js";
import type { ListItem } from "../list/ListBase.js";
import { Popover } from "../popover/Popover.js";

export interface SuggestionsProps<Item extends ListItem> {
    /** The list is as wide as this. */
    field: HTMLElement;
    /** Where the user types. It keeps the focus. */
    input: HTMLInputElement;
    /** The words to look for in the items. */
    words: () => string[];
    /** Enter takes the first item that is found. Otherwise it is for the field, until the user goes to an item. */
    takesFirst?: (() => boolean) | undefined;
    onPick: (item: Item) => void;
}

export interface SuggestionsLook {
    label: HTMLElement | string | undefined;
    size: "small" | undefined;
    /** Height at most, in rows. */
    maxRows: number | undefined;
    /** The value of the item that is in the field already. */
    current?: ListItem["value"] | undefined;
}

const MAX_ROWS = 10;

/**
 * A list below a field, with what the user may mean. The field makes it once, tells it what there is to choose from, and
 * asks `isAtItem` when Enter is pressed. Its own listener for keys has to be there first.
 */
export class Suggestions<Item extends ListItem = ListItem> {
    private readonly props: SuggestionsProps<Item>;
    private readonly popover: Popover;
    /** Made when it opens, and gone when it closes. */
    private list: SuggestionList<Item> | undefined;
    private isOffered = false;

    constructor(props: SuggestionsProps<Item>) {
        this.props = props;
        this.popover = new Popover({
            content: document.createDocumentFragment(),
            matchWidth: true,
            takesFocus: false,
            onClose: () => {
                this.list?.dispose();
                this.list = undefined;
                this.showState();
            },
        });
        const { root } = this.popover;
        root.classList.add("pk-select-list");
        root.removeAttribute("role"); // the list in it has one
        // A press in the list leaves the focus in the field, so that one can go on typing.
        root.addEventListener("mousedown", (event) => event.preventDefault());
    }

    get isOpen(): boolean {
        return this.list !== undefined;
    }

    /** The user has gone to one of them, so Enter is for the list. */
    get isAtItem(): boolean {
        return this.list?.isAtItem ?? false;
    }

    /** Whether the field has suggestions at all, for a screen reader. */
    offer(isOffered: boolean): void {
        this.isOffered = isOffered;
        this.showState();
    }

    /** Opens the list, or changes the one that is open. */
    show(items: Item[], { label, size, maxRows, current }: SuggestionsLook): void {
        const shown = { items, label, size, value: current, maxRows: maxRows ?? MAX_ROWS };
        if (this.list) {
            this.list.update(shown);
            return;
        }
        const { field, input, words, takesFirst, onPick } = this.props;
        this.list = new SuggestionList<Item>(
            { ...shown, search: input, selectable: false, scrollbar: "always", onOpen: onPick },
            words,
            takesFirst ?? (() => false),
        );
        this.popover.update({ content: this.list.mount() });
        this.popover.open(field);
        this.list.goToFirstFound();
        if (current !== undefined) this.list.scrollTo(current, "center");
        this.showState();
    }

    /** The keyboard goes on from the item that is in the field already. Returns whether there is one. */
    goToCurrent(): boolean {
        return this.list?.goToCurrent() ?? false;
    }

    /** As Enter does. */
    pickActive(): void {
        this.list?.pickActive();
    }

    /** Never gives the focus back: it is in the field, or the user has gone on. */
    close(): void {
        this.popover.closeByPress();
    }

    dispose(): void {
        this.popover.dispose();
    }

    private showState(): void {
        const { input } = this.props;
        const { isOffered } = this;
        setAttribute(input, "role", isOffered ? "combobox" : undefined);
        setAttribute(input, "aria-autocomplete", isOffered ? "list" : undefined);
        setAttribute(input, "aria-haspopup", isOffered ? "listbox" : undefined);
        setAttribute(input, "aria-expanded", isOffered ? String(this.isOpen) : undefined);
    }
}

class SuggestionList<Item extends ListItem> extends List<Item> {
    private readonly wordsToFind: () => string[];
    private readonly takesFirst: () => boolean;

    constructor(props: ConstructorParameters<typeof List<Item>>[0], words: () => string[], takesFirst: () => boolean) {
        super(props);
        this.wordsToFind = words;
        this.takesFirst = takesFirst;
    }

    get isAtItem(): boolean {
        return this.active >= 0;
    }

    /** For a list that opens because something was typed. */
    goToFirstFound(): void {
        if (this.words.length === 0) return;
        this.activate(this.firstFound());
        this.root.toggleAttribute("data-keys", this.isAtItem);
    }

    goToCurrent(): boolean {
        const index = this.indexOf(this.value);
        if (index < 0 || this.isAtItem) return false;
        this.moveTo(index);
        this.root.setAttribute("data-keys", "");
        return true;
    }

    pickActive(): void {
        if (this.isUsable(this.active)) this.enter(this.active);
    }

    protected override wordsOf(): string[] {
        return this.wordsToFind();
    }

    /** The current item is marked, but Enter is still for the field. */
    protected override startIndex(): number {
        return -1;
    }

    protected override firstFound(): number {
        return this.takesFirst() ? super.firstFound() : -1;
    }
}

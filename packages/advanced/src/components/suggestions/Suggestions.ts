import { type CloseReason, hasWords, List, type ListItem, Popover, searchWords, setAttribute, View } from "@persephone-ui/core";

export interface SuggestionsProps<Item extends ListItem = ListItem> {
    /** Where the user types. It keeps the focus; arrow keys, Page up and down, and Enter in it work in the list. */
    input: HTMLInputElement;
    /** The list stands below this and is as wide, when the input is only a part of the field. Without it, the input. */
    field?: HTMLElement | undefined;
    /** What there is to choose from. Without them the input is one like any other, also for a screen reader. */
    items?: Item[] | undefined;
    /** Of the item that is in the field already. It is marked, but Enter is still for the field. */
    value?: Item["value"] | null | undefined;
    /** What to look for in the items. Without it, the words in the input. No words show all items. */
    words?: (() => string[]) | undefined;
    /** Enter takes the first item that is found. Without it Enter is for the field, until the user goes to an item. */
    takesFirst?: boolean | undefined;
    /** The user has chosen one, with a click or Enter. The list stays open until `close()`. */
    onPick?: ((item: Item) => void) | undefined;
    /** Stands above the items, for example a title and a button. A click there leaves the focus in the input. */
    header?: Element | undefined;
    /** However it was closed; the reason says how, as for a popover. */
    onClose?: ((reason: CloseReason) => void) | undefined;
    /** The element with the label of the field, or its name, when none is shown. */
    label?: HTMLElement | string | undefined;
    size?: "small" | undefined;
    /** Height at most, in rows; 10 without it. */
    maxRows?: number | undefined;
}

const MAX_ROWS = 10;

/** A list below an input of the page, with what the user may mean. The page says when it opens; it closes by itself when the input loses the focus. */
export class Suggestions<Item extends ListItem = ListItem> extends View<SuggestionsProps<Item>> {
    private readonly popover: Popover;
    /** Made when it opens, and gone when it closes. */
    private list: SuggestionList<Item> | undefined;

    constructor(props: SuggestionsProps<Item>) {
        const popover = new Popover({ content: document.createDocumentFragment(), matchWidth: true, takesFocus: false });
        super(popover.root, props);
        this.popover = popover;
        this.mount();
    }

    get isOpen(): boolean {
        return this.list !== undefined;
    }

    /** The user has gone to an item, so Enter is for the list, and not for the field. */
    get isAtItem(): boolean {
        return this.list?.isAtItem ?? false;
    }

    /** Opens it, when there is something to suggest for what stands in the input. When there isn't, it is closed. To call after each change of the text. */
    open(): void {
        if (this.isDisposed) return;
        if (!this.hasMatches()) this.popover.close();
        else if (this.list) this.list.refresh();
        else this.openList();
    }

    close(): void {
        this.popover.close();
    }

    /** Goes to the item with `value`, as the first arrow key does in a list. Returns whether there is one and the user isn't at an item yet. */
    goToValue(): boolean {
        return this.list?.goToValue() ?? false;
    }

    /** Takes the item that the user has gone to, as Enter does, for another key of the page, such as Tab. */
    pickActive(): void {
        this.list?.pickActive();
    }

    protected override onMount(): void {
        const { root, popover } = this;
        const { input } = this.props;
        popover.update({ onClose: (reason) => this.onClosed(reason) });
        root.classList.add("pk-select-list");
        root.removeAttribute("role"); // the list in it has one
        // A press in it leaves the focus in the input, so that one can go on typing.
        this.listen(root, "mousedown", (event) => event.preventDefault());
        this.listen(input, "blur", () => {
            // The input still has the focus when the whole window has lost it.
            if (document.activeElement !== input) popover.cancel();
        });
        this.own(() => {
            popover.dispose();
            for (const name of ["role", "aria-autocomplete", "aria-haspopup", "aria-expanded"]) input.removeAttribute(name);
        });
        this.showState();
    }

    protected override onUpdate(changes: Partial<SuggestionsProps<Item>>): void {
        const { list } = this;
        if (list) {
            if ("header" in changes) this.showHeader(list);
            if (this.hasMatches()) list.update({ ...this.look(), takesFirst: this.props.takesFirst });
            else this.popover.close();
        }
        this.showState();
    }

    private words(): string[] {
        const { words, input } = this.props;
        return words ? words() : searchWords(input.value);
    }

    /** “Nothing found” is only worth a list when nothing else than an item can be entered. */
    private hasMatches(): boolean {
        const { items = [], takesFirst } = this.props;
        const words = this.words();
        return items.length > 0 && (takesFirst === true || items.some((item) => !item.section && hasWords(item.label, words)));
    }

    private look() {
        const { items, label, size, value, maxRows = MAX_ROWS } = this.props;
        return { items, label, size, value, maxRows };
    }

    private openList(): void {
        const { input, field, value, takesFirst } = this.props;
        const list = new SuggestionList<Item>(
            {
                ...this.look(),
                takesFirst,
                search: input,
                selectable: false,
                scrollbar: "always", // it is on the page only for a moment, and one should see that there is more
                onOpenItem: (item) => this.props.onPick?.(item),
            },
            () => this.words(),
        );
        this.list = list;
        this.popover.update({ content: () => ({ root: this.contentWith(list), mount: () => list.mount(), dispose: () => list.dispose() }) });
        this.popover.open(field ?? input);
        list.goToFirstFound();
        if (value != null) list.scrollTo(value, "center");
        this.showState();
    }

    private contentWith(list: SuggestionList<Item>): Node {
        const content = document.createDocumentFragment();
        content.append(...(this.props.header ? [this.props.header] : []), list.root);
        return content;
    }

    private showHeader(list: SuggestionList<Item>): void {
        list.root.previousElementSibling?.remove();
        if (this.props.header) list.root.before(this.props.header);
    }

    private onClosed(reason: CloseReason): void {
        this.list = undefined;
        this.showState();
        this.props.onClose?.(reason);
    }

    private showState(): void {
        const { input, items } = this.props;
        const isOffered = items !== undefined;
        setAttribute(input, "role", isOffered ? "combobox" : undefined);
        setAttribute(input, "aria-autocomplete", isOffered ? "list" : undefined);
        setAttribute(input, "aria-haspopup", isOffered ? "listbox" : undefined);
        setAttribute(input, "aria-expanded", isOffered ? String(this.isOpen) : undefined);
    }
}

type SuggestionListProps<Item extends ListItem> = ConstructorParameters<typeof List<Item>>[0] & { takesFirst?: boolean | undefined };

class SuggestionList<Item extends ListItem> extends List<Item, NonNullable<SuggestionListProps<Item>>> {
    private readonly wordsToFind: () => string[];

    constructor(props: SuggestionListProps<Item>, words: () => string[]) {
        super(props);
        this.wordsToFind = words;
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

    goToValue(): boolean {
        const index = this.indexOf(this.value);
        if (index < 0 || this.isAtItem) return false;
        this.moveTo(index);
        this.root.setAttribute("data-keys", "");
        return true;
    }

    pickActive(): void {
        if (this.isUsable(this.active)) this.enter(this.active);
    }

    /** From the first one arrow up goes back to what is typed, and Enter is for the field again: for the page, its form or its dialog. */
    protected override handleKey(event: KeyboardEvent): boolean {
        if (event.key === "Enter" && !this.isAtItem && !this.props.takesFirst) return false;
        const isAtFirst = this.isAtItem && this.usableFrom(this.active - 1, -1) < 0;
        if (event.key !== "ArrowUp" || !isAtFirst || this.props.takesFirst) return super.handleKey(event);
        this.activate(-1);
        return true;
    }

    /** When the item where the user was is gone, they are at none, and not at the next one: Enter would take what they never went to. */
    protected override findPlace({ rows, index }: { rows: Item[]; index: number }): number {
        const item = rows[index];
        return item ? this.indexOf(item.value) : -1;
    }

    protected override wordsOf(): string[] {
        return this.wordsToFind();
    }

    /** The one that is in the field already is marked, but Enter is still for the field. */
    protected override startIndex(): number {
        return -1;
    }

    protected override firstFound(): number {
        return this.props.takesFirst ? super.firstFound() : -1;
    }
}

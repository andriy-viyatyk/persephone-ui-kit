import { List, type ListItem } from "@persephone-ui/core";

/** Its value is its place among the options of the column, so an option can be of any type. */
export interface Option extends ListItem {
    value: number;
}

/**
 * The list of the options editor. The user types in the cell and the focus stays there, so the editor has the keys: it
 * tells the list what to look for, and moves the highlight.
 */
export class OptionList extends List<Option> {
    private text = "";

    /** The options that the text has found. */
    get found(): readonly Option[] {
        return this.shown;
    }

    /** The place of the highlight among them, or -1. */
    get highlight(): number {
        return this.active;
    }

    get highlighted(): Option | undefined {
        return this.shown[this.active];
    }

    /** What the input names, for a screen reader. */
    get listId(): string {
        return this.list.id;
    }

    get highlightId(): string | null {
        return this.list.getAttribute("aria-activedescendant");
    }

    search(text: string): void {
        this.text = text;
        this.filter();
        this.showRows();
    }

    highlightAt(index: number): void {
        if (index < 0) this.activate(-1);
        else this.moveTo(index);
    }

    /** An arrow or a page key. */
    moveBy(event: KeyboardEvent): void {
        this.handleKey(event);
    }

    private get list(): Element {
        return this.root.querySelector("[role='listbox']")!;
    }

    protected override onMount(): void {
        super.onMount();
        this.root.setAttribute("data-keys", ""); // the highlight is always seen
    }

    protected override wordsOf(): string[] {
        return super.wordsOf(this.text);
    }

    /** Which one is highlighted after typing is up to the editor. */
    protected override firstFound(): number {
        return -1;
    }
}

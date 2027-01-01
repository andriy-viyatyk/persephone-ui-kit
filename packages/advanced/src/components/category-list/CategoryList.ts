import { hasWords, List, type ListItem, type ListProps, type RowAlign, setTooltip, showArrow } from "@persephone-ui/core";
import { advancedTexts } from "../../texts.js";

export interface CategoryItem extends ListItem {
    /** A name, or a category: the beginning of names, with the separator at its end. "" stands for all. */
    value: string;
}

export interface CategoryListProps extends ListProps<CategoryItem> {
    /** All names, in any order, for example the tags of a page. "release/1.0" is in the category "release/". */
    names?: string[] | undefined;
    /** Instead of `items`, which this list makes itself. */
    items?: undefined;
    value?: string | undefined;
    /** What ends a category within a name; "/" without it. `null`: there are no categories, all names are shown. */
    separator?: string | null | undefined;
    /** The first item, which stands for all. */
    rootLabel?: string | undefined;
    /** The number at the right end of a row, asked for when the row is drawn. */
    countOf?: ((value: string) => number | undefined) | undefined;
}

const SEPARATOR = "/";

/** Whether a name belongs to what is selected in a category list: to that name, that category, or to all. */
export function isInCategory(name: string, value: string, separator: string | null = SEPARATOR): boolean {
    if (value === "" || name === value) return true;
    return Boolean(separator) && value.endsWith(separator!) && name.startsWith(value);
}

const order = new Intl.Collator(undefined, { numeric: true });

/** Names by which something is filtered. One level of their categories is shown; a click goes into the next one. */
export class CategoryList extends List<CategoryItem, CategoryListProps> {
    /** What is in a category, or, with "", on the first level. */
    private levels = new Map<string, CategoryItem[]>();
    /** The category that a name or a category is in. */
    private parents = new Map<string, string>();
    /** The one whose content is shown. */
    private category = "";
    /** The value for which `category` was found. The user may be somewhere else by now. */
    private lastValue = "";
    private isFound = false;
    private hasArrows = false;
    /** The last click has changed the rows. The second one of a double click would be on another row. */
    private hasMoved = false;

    constructor(props: CategoryListProps = {}) {
        super(props);
    }

    /** The selected name or category, or "" for all. */
    override get value(): string {
        return this.props.value ?? "";
    }

    protected override get hasItems(): boolean {
        return this.parents.size > 0;
    }

    /** The open category stays in view. */
    protected override get fixedRows(): number {
        return this.category !== "" && this.words.length === 0 ? 1 : 0;
    }

    /** Goes to the category of a name, and brings it into view. */
    override scrollTo(value: string, align?: RowAlign): void {
        if (this.words.length === 0 && this.indexOf(value) < 0) this.show(this.levelFor(value));
        super.scrollTo(value, align);
    }

    override refresh(): void {
        if (!this.isMounted) return;
        this.readNames();
        this.followNames();
        super.refresh();
    }

    protected override onMount(): void {
        this.readNames();
        this.goToValue();
        // Before the list handles the click, and after it: both change what the event means.
        this.listen(this.root, "click", (event) => {
            if (event.detail <= 1) this.hasMoved = false;
        });
        super.onMount();
        this.root.classList.add("pk-category-list");
        this.listen(this.root, "click", (event) => {
            if (this.isOnBack(event)) this.back();
        });
    }

    protected override onUpdate(changes: Partial<CategoryListProps>): void {
        if ("names" in changes || "separator" in changes) this.readNames();
        this.followNames();
        super.onUpdate(changes);
    }

    /** Other names or another value: shows a level that there is. */
    private followNames(): void {
        // The names may come later than the value.
        if (this.value !== this.lastValue || (!this.isFound && this.parents.has(this.value))) this.goToValue();
        while (this.category !== "" && !this.levels.has(this.category)) this.category = this.above(this.category);
    }

    /** It may also be on another level. */
    protected override isGone({ value }: CategoryItem): boolean {
        return value !== "" && !this.parents.has(value);
    }

    // Names

    private get separator(): string | null {
        return this.props.separator === undefined ? SEPARATOR : this.props.separator || null;
    }

    private readNames(): void {
        const { separator } = this;
        this.levels = new Map();
        this.parents = new Map();
        const add = (value: string, label: string, parent: string) => {
            if (this.parents.has(value)) return;
            this.parents.set(value, parent);
            const level = this.levels.get(parent);
            if (level) level.push({ value, label });
            else this.levels.set(parent, [{ value, label }]);
        };
        for (const name of this.props.names ?? []) {
            let parent = "";
            let start = 0;
            while (start < name.length) {
                // Two separators in a row, or one at the beginning, aren't a category without a name.
                let from = start;
                while (separator && name.startsWith(separator, from)) from += separator.length;
                const end = separator ? name.indexOf(separator, from) : -1;
                if (end < 0) {
                    if (from < name.length) add(name, name.slice(from), parent);
                    break;
                }
                const category = name.slice(0, end + separator!.length);
                add(category, name.slice(from, end), parent);
                parent = category;
                start = category.length;
            }
        }
        // A name before the category that is called the same
        for (const level of this.levels.values()) {
            level.sort((a, b) => order.compare(a.label, b.label) || a.value.length - b.value.length);
        }
    }

    /** Where one sees the value: in it, when it is a category. */
    private levelFor(value: string): string {
        return value !== "" && this.levels.has(value) ? value : (this.parents.get(value) ?? "");
    }

    private goToValue(): void {
        this.category = this.levelFor(this.value);
        this.lastValue = this.value;
        this.isFound = this.value === "" || this.parents.has(this.value);
    }

    /** The category around one whose last name is gone. */
    private above(category: string): string {
        const { separator } = this;
        const end = separator ? category.slice(0, -separator.length).lastIndexOf(separator) : -1;
        return end < 0 ? "" : category.slice(0, end + separator!.length);
    }

    private isCategory(item: CategoryItem): boolean {
        return item.value !== "" && this.levels.has(item.value);
    }

    /** The first row of an open category. */
    private isTop(item: CategoryItem): boolean {
        return this.category !== "" && this.words.length === 0 && item.value === this.category;
    }

    protected override find(words: string[]): CategoryItem[] {
        const { countOf, rootLabel } = this.props;
        const withCount = (item: CategoryItem): CategoryItem =>
            countOf ? { ...item, trailing: () => String(countOf(item.value) ?? "") } : item;
        if (words.length > 0) {
            // From all levels, so with the whole name
            const found = [...this.parents.keys()].filter((value) => hasWords(value, words)).sort(order.compare);
            this.hasArrows = false;
            return found.map((value) => withCount({ value, label: value }));
        }
        const { category } = this;
        const level = this.levels.get(category) ?? [];
        this.hasArrows = category !== "" || level.some((item) => this.isCategory(item));
        if (level.length === 0) return [];
        // Of an open category the whole path: one doesn't see any more what is around it.
        const label = category === "" ? (rootLabel ?? advancedTexts.all) : category.slice(0, -this.separator!.length);
        return [{ value: category, label }, ...level].map(withCount);
    }

    // Going into a category and back

    private show(category: string): void {
        this.category = category;
        this.hasMoved = true;
        this.filter();
        this.showRows();
    }

    private enterCategory(category: string): void {
        this.show(category);
        this.moveTo(0);
    }

    private back(): void {
        const before = this.category;
        if (before === "") return;
        this.show(this.parents.get(before) ?? "");
        this.moveTo(this.indexOf(before));
    }

    protected override select(index: number): void {
        const item = this.shown[index]!;
        const isSearching = this.words.length > 0;
        if (this.isTop(item) && item.value === this.value) {
            this.back();
            return;
        }
        this.lastValue = item.value;
        this.isFound = true;
        if (isSearching) this.category = this.levelFor(item.value);
        else if (this.isCategory(item) && !this.isTop(item)) this.enterCategory(item.value);
        super.select(this.indexOf(item.value));
        this.redraw();
    }

    protected override enter(index: number): void {
        const item = this.shown[index]!;
        if (this.isTop(item)) this.back();
        else if (this.isCategory(item) && this.props.selectable !== false) this.select(index);
        else super.enter(index);
    }

    protected override openItem(item: CategoryItem): void {
        if (this.isTop(item)) this.back();
        else if (!this.isCategory(item)) super.openItem(item);
        else if (this.words.length === 0) this.enterCategory(item.value);
    }

    protected override pressed(key: string): boolean {
        const item = this.shown[this.active];
        if (key === "ArrowLeft") this.back();
        else if (key !== "ArrowRight") return false;
        else if (item && this.words.length === 0 && this.isCategory(item) && !this.isTop(item)) this.enterCategory(item.value);
        return true;
    }

    private isOnBack(event: Event): boolean {
        return event.target instanceof Element && event.target.closest('.pk-list-arrow[data-shows="chevron-left"]') !== null;
    }

    protected override itemAt(event: Event): CategoryItem | undefined {
        const isSecondClick = event instanceof MouseEvent && event.detail > 1;
        return this.isOnBack(event) || (isSecondClick && this.hasMoved) ? undefined : super.itemAt(event);
    }

    // Rows

    /** The keyboard goes on from the category that holds the selected name, when that isn't shown itself. */
    protected override startIndex(): number {
        const index = this.indexOf(this.value);
        return index >= 0 ? index : this.shown.findIndex((item) => this.holdsSelected(item));
    }

    private holdsSelected(item: CategoryItem): boolean {
        return this.words.length === 0 && !this.isTop(item) && this.isCategory(item) && this.value.startsWith(item.value);
    }

    protected override showItem(row: HTMLElement, item: CategoryItem): void {
        super.showItem(row, item);
        if (this.holdsSelected(item)) row.setAttribute("aria-selected", "true");
        showArrow(row, !this.hasArrows ? undefined : this.isTop(item) ? "chevron-left" : this.isCategory(item) ? "chevron-right" : "nothing");
        const arrow = row.querySelector(":scope > .pk-list-arrow");
        if (arrow) setTooltip(arrow, this.isTop(item) ? advancedTexts.back : undefined);
    }
}

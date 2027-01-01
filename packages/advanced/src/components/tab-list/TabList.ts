import type { Side } from "@persephone-ui/core";
import { advancedTexts } from "../../texts.js";
import { TabsBase, type TabsProps } from "./TabsBase.js";
import { AddRow, TabView, type TabItem } from "./TabView.js";

export interface TabListProps extends TabsProps {
    /** Where a tab of a narrow list grows; "left" when the list is at the right edge of the window. */
    direction?: Extract<Side, "left" | "right"> | undefined;
}

/** Narrower than this, in pixels, only the icons are seen. */
const NARROW = 70;
/** Narrower than this there is no room for the x beside the label. */
const TIGHT = 100;

/** Tabs below each other. As wide as its container; when that is narrow, a tab shows its label above the page. */
export class TabList extends TabsBase<TabListProps> {
    private readonly addRow = new AddRow();
    private isNarrow = false;

    constructor(props: TabListProps = {}) {
        super(props, false);
    }

    override dispose(): void {
        super.dispose();
        this.addRow.flyout?.dispose();
    }

    protected override onMount(): void {
        const { root, box, addRow } = this;
        root.className = "pk-tabs";
        root.append(box);
        addRow.name.onclick = () => this.props.onAdd?.();
        this.showDirection();
        super.onMount();

        const sizes = new ResizeObserver(() => this.fit());
        sizes.observe(root);
        this.own(() => sizes.disconnect());
    }

    protected override onUpdate(changes: Partial<TabListProps>): void {
        if ("direction" in changes) this.showDirection();
        super.onUpdate(changes);
    }

    protected override makeView(item: TabItem): TabView {
        const view = new TabView(item, (closed) => this.close(closed), true);
        view.flyout?.update({ direction: this.direction, disabled: !this.isNarrow });
        return view;
    }

    protected override showAdd(): void {
        const { root, addRow } = this;
        const { onAdd, addItems, addLabel } = this.props;
        if (onAdd) root.append(addRow.root);
        else addRow.root.remove();
        addRow.show(addLabel ?? advancedTexts.newTab, addItems !== undefined);
        this.showAddMenu(addRow.more);
    }

    private get direction(): "left" | "right" {
        return this.props.direction ?? "right";
    }

    private showDirection(): void {
        this.root.dataset.direction = this.direction;
        for (const { flyout } of [...this.views, this.addRow]) flyout?.update({ direction: this.direction });
    }

    private fit(): void {
        const { root, addRow } = this;
        const width = root.clientWidth;
        if (width === 0) return; // not seen at the moment
        const isNarrow = width < NARROW;
        root.toggleAttribute("data-narrow", isNarrow);
        root.toggleAttribute("data-tight", width < TIGHT);
        root.style.setProperty("--_pk-width", `${width}px`);
        if (isNarrow !== this.isNarrow) {
            this.isNarrow = isNarrow;
            for (const { flyout } of [...this.views, addRow]) flyout?.update({ disabled: !isNarrow });
        }
        this.scrollToSelected();
    }

    protected override scrollToSelected(): void {
        const { root } = this;
        const view = this.viewOf(this.value);
        if (!this.hasToScroll || !view || root.clientHeight === 0) return;
        this.hasToScroll = false;
        const list = root.getBoundingClientRect();
        const row = view.root.getBoundingClientRect();
        // At the ends the edge of the list is seen too.
        if (view === this.views[0]) root.scrollTop = 0;
        else if (row.top < list.top) root.scrollTop -= list.top - row.top;
        else if (row.bottom > list.bottom) root.scrollTop += row.bottom - list.bottom;
    }
}

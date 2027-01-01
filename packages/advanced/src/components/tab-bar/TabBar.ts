import { icon, type IconName, Menu, type MenuItem, texts } from "@persephone-ui/core";
import { advancedTexts } from "../../texts.js";
import { TabsBase, type TabsProps } from "../tab-list/TabsBase.js";
import { iconButton, TabView, type TabItem } from "../tab-list/TabView.js";

export interface TabBarProps extends TabsProps {
    /** Where the bar stands, seen from what the tabs show. The line of the selected tab is at the other side. */
    edge?: "top" | "bottom" | undefined;
}

/** So much of the tab beside the selected one is seen too, in pixels: there are more. */
const PEEK = 24;

/** Tabs beside each other, above or below what they show. When there is no room for all, they scroll, and a menu has all of them. */
export class TabBar extends TabsBase<TabBarProps> {
    private readonly scroller = document.createElement("div");
    private readonly addButtons = document.createElement("span");
    private readonly add = iconButton();
    /** Opens the menu with other kinds of tabs. */
    private readonly more = iconButton();
    private readonly all = iconButton();
    private allMenu: Menu | undefined;
    private width = 0;

    constructor(props: TabBarProps = {}) {
        super(props, true);
    }

    override dispose(): void {
        super.dispose();
        this.allMenu?.dispose();
    }

    protected override onMount(): void {
        const { root, scroller, box, addButtons, add, more, all } = this;
        root.className = "pk-tab-bar";
        scroller.className = "pk-tab-bar-tabs";
        addButtons.className = "pk-split-button";
        add.dataset.name = "add-tab";
        more.dataset.name = "add-tab-more";
        all.dataset.name = "all-tabs";
        all.title = advancedTexts.allTabs;
        all.setAttribute("aria-label", advancedTexts.allTabs);
        all.hidden = true;
        add.append(icon("plus"));
        more.append(icon("chevron-down"));
        all.append(icon("view-list"));
        scroller.append(box);
        root.append(scroller, all);

        add.onclick = () => this.props.onAdd?.();
        this.allMenu = new Menu({ button: all, items: () => this.menuOfAll(), search: texts.search });
        this.listen(scroller, "wheel", (event) => this.onWheel(event));
        this.showEdge();
        super.onMount();

        // The box gets another width also by itself, for example when a font has come.
        const sizes = new ResizeObserver(() => this.fit());
        sizes.observe(root);
        sizes.observe(box);
        this.own(() => sizes.disconnect());
    }

    protected override onUpdate(changes: Partial<TabBarProps>): void {
        if ("edge" in changes) this.showEdge();
        super.onUpdate(changes);
    }

    protected override makeView(item: TabItem): TabView {
        return new TabView(item, (closed) => this.close(closed), false);
    }

    protected override showAdd(): void {
        const { scroller, addButtons, add, more } = this;
        const { onAdd, addItems, addLabel } = this.props;
        const label = addLabel ?? advancedTexts.newTab;
        add.title = label;
        add.setAttribute("aria-label", label);
        more.title = texts.more;
        more.setAttribute("aria-label", texts.more);
        addButtons.replaceChildren(add, ...(addItems ? [more] : []));
        if (onAdd) scroller.after(addButtons);
        else addButtons.remove();
        this.showAddMenu(more);
    }

    private showEdge(): void {
        const edge = this.props.edge ?? "top";
        this.root.dataset.edge = edge;
        this.allMenu?.update({ placement: edge === "top" ? "bottom-end" : "top-end" });
    }

    private menuOfAll(): MenuItem[] {
        return this.items.map((item) => ({
            label: item.label,
            name: item.name,
            icon: pictureOf(item),
            selected: item.value === this.value,
            onClick: () => {
                this.select(item);
                // The selected one may be out of sight too.
                this.hasToScroll = true;
                this.scrollToSelected();
            },
        }));
    }

    private fit(): void {
        const width = this.root.clientWidth;
        if (width === 0) return; // not seen at the moment
        this.showAll();
        if (width !== this.width) this.hasToScroll = true;
        this.width = width;
        this.scrollToSelected();
    }

    /** Shows the button with all tabs, when they don't fit. */
    private showAll(): void {
        const { root, scroller, all } = this;
        // Measured as if the button weren't there, or it would come and go at one width.
        const room = all.hidden ? 0 : all.offsetWidth + (parseFloat(getComputedStyle(root).columnGap) || 0);
        // Parts of a pixel are rounded.
        all.hidden = scroller.scrollWidth <= scroller.clientWidth + room + 1;
    }

    protected override scrollToSelected(): void {
        const { scroller } = this;
        const view = this.viewOf(this.value);
        if (!this.hasToScroll || !view || this.root.clientWidth === 0) return;
        this.hasToScroll = false;
        this.showAll();
        const bar = scroller.getBoundingClientRect();
        const tab = view.root.getBoundingClientRect();
        // The browser stops at the ends by itself.
        if (tab.left - PEEK < bar.left) scroller.scrollLeft -= bar.left - tab.left + PEEK;
        else if (tab.right + PEEK > bar.right) scroller.scrollLeft += tab.right + PEEK - bar.right;
    }

    /** A mouse wheel turns up and down, and the tabs only go sideways. */
    private onWheel(event: WheelEvent): void {
        const { scroller } = this;
        if (event.deltaX !== 0 || event.ctrlKey || scroller.scrollWidth <= scroller.clientWidth) return;
        event.preventDefault();
        scroller.scrollLeft += event.deltaY;
    }
}

/** For the menu. An element can't be at two places, so it gets a copy. */
function pictureOf({ icon: from, image }: TabItem): IconName | Element | undefined {
    if (image) {
        const picture = document.createElement("img");
        picture.alt = "";
        picture.referrerPolicy = "no-referrer";
        picture.src = image;
        return picture;
    }
    return from instanceof Element ? (from.cloneNode(true) as Element) : from;
}

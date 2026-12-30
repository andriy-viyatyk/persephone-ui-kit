import { dateDefaults, monthName, shiftMonth } from "../../dates/dates.js";
import { hasDays, monthInside, type DayRules } from "../../dates/dayRules.js";
import { icon, type IconName } from "../../icons/icon.js";
import { texts } from "../../texts.js";
import { List } from "../list/List.js";
import type { ListItem } from "../list/ListBase.js";
import { Popover } from "../popover/Popover.js";

/** The years that can be chosen when there is no min or max. */
export const FIRST_YEAR = 1900;
export const LAST_YEAR = 2100;
const MAX_ROWS = 9;

interface Shown extends DayRules {
    month: string;
    locale: string;
}

/** Above the days: ‹ March ▾ 2026 ▾ ›. It only says which month the user wants; the calendar shows it. */
export class MonthHeader {
    readonly root = document.createElement("div");
    private shown: Shown = { month: "2026-01", locale: dateDefaults.locale };
    private readonly previous = arrow("chevron-left");
    private readonly next = arrow("chevron-right");
    private readonly month = listButton();
    private readonly year = listButton();
    private readonly popover: Popover;
    private list: List | undefined;
    /** The button that the open list belongs to. */
    private opener: HTMLButtonElement | undefined;
    private readonly onGo: (month: string) => void;

    constructor(onGo: (month: string) => void) {
        this.onGo = onGo;
        const { root, previous, next, month, year } = this;
        root.className = "pk-calendar-header";
        root.append(previous, month, year, next);
        this.popover = new Popover({
            content: document.createDocumentFragment(),
            placement: "bottom",
            takesFocus: false, // the list gets it
            onClose: () => this.onClosed(),
        });
        this.popover.root.classList.add("pk-select-list", "pk-calendar-list");
        this.popover.root.removeAttribute("role"); // the list in it has one
        previous.addEventListener("click", () => this.go(shiftMonth(this.shown.month, -1)));
        next.addEventListener("click", () => this.go(shiftMonth(this.shown.month, 1)));
        month.addEventListener("click", () => this.toggle(month, this.months(), Number(this.shown.month.slice(5))));
        year.addEventListener("click", () => this.toggle(year, this.years(), Number(this.shown.month.slice(0, 4))));
    }

    show(shown: Shown): void {
        this.shown = shown;
        const { month, locale } = shown;
        const name = monthName(locale, Number(month.slice(5)));
        const year = String(Number(month.slice(0, 4)));
        this.month.firstElementChild!.textContent = name;
        this.month.setAttribute("aria-label", `${texts.month}: ${name}`);
        this.year.firstElementChild!.textContent = year;
        this.year.setAttribute("aria-label", `${texts.year}: ${year}`);
        this.previous.setAttribute("aria-label", texts.previousMonth);
        this.next.setAttribute("aria-label", texts.nextMonth);
        // Not `disabled`: at the last month the arrow would lose the keyboard.
        for (const [button, by] of [[this.previous, -1], [this.next, 1]] as const) {
            const to = shiftMonth(month, by);
            button.setAttribute("aria-disabled", String(to === month || !hasDays(to, shown)));
        }
    }

    dispose(): void {
        this.popover.dispose();
    }

    private go(month: string): void {
        if (month !== this.shown.month && hasDays(month, this.shown)) this.onGo(month);
    }

    private months(): ListItem[] {
        const { month, locale } = this.shown;
        return Array.from({ length: 12 }, (_, index) => ({
            value: index + 1,
            label: monthName(locale, index + 1),
            disabled: !hasDays(monthIn(Number(month.slice(0, 4)), index + 1), this.shown),
        }));
    }

    private years(): ListItem[] {
        const { month, min, max } = this.shown;
        const year = Number(month.slice(0, 4));
        const first = min ? Number(min.slice(0, 4)) : FIRST_YEAR;
        const last = max ? Number(max.slice(0, 4)) : LAST_YEAR;
        const from = Math.min(year, first, last);
        return Array.from({ length: Math.max(year, last, first) - from + 1 }, (_, index) => ({ value: from + index, label: String(from + index) }));
    }

    private toggle(button: HTMLButtonElement, items: ListItem[], value: number): void {
        const isOpen = this.opener === button;
        this.popover.close();
        if (isOpen) return;
        this.opener = button;
        this.list = new List({
            items,
            value,
            selectable: false,
            scrollbar: "always",
            maxRows: MAX_ROWS,
            label: button === this.month ? texts.month : texts.year,
            onOpen: (item) => this.choose(button, Number(item.value)),
        });
        this.popover.update({ content: this.list.mount() });
        this.popover.open(button);
        button.setAttribute("aria-expanded", "true");
        this.list.focus();
        this.list.scrollTo(value, "center");
    }

    private choose(button: HTMLButtonElement, value: number): void {
        const { month } = this.shown;
        this.popover.close();
        const to = button === this.month ? monthIn(Number(month.slice(0, 4)), value) : monthIn(value, Number(month.slice(5)));
        this.go(monthInside(to, this.shown));
    }

    private onClosed(): void {
        this.opener?.setAttribute("aria-expanded", "false");
        this.opener = undefined;
        this.list?.dispose();
        this.list = undefined;
    }
}

function monthIn(year: number, month: number): string {
    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

function arrow(name: IconName): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pk-icon-button";
    button.append(icon(name));
    return button;
}

function listButton(): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pk-button";
    button.dataset.variant = "quiet";
    button.setAttribute("aria-haspopup", "listbox");
    button.setAttribute("aria-expanded", "false");
    button.append(document.createElement("span"), icon("chevron-down"));
    return button;
}

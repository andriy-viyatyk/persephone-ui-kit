import { longDate } from "../../dates/dates.js";
import { setAttribute } from "../../label.js";
import type { Tone } from "../notification/Notification.js";

/** What a day shows besides its number. */
export interface DayExtras {
    /** A short text in the corner, such as a count. */
    text?: string | undefined;
    /** A dot below the number: `true`, or a tone. */
    dot?: boolean | Tone | undefined;
    /** Says what the text or the dot means, also to a screen reader. */
    tooltip?: string | undefined;
    /** For styles of the page. */
    className?: string | undefined;
}

export interface DayState {
    locale: string;
    extras: DayExtras | undefined;
    isToday: boolean;
    isAllowed: boolean;
    /** It belongs to another month than the one that is shown. */
    isOutside: boolean;
    isSelected: boolean;
    /** Where it is in a range of several days. "open": on the side without an end. */
    inRange: "start" | "middle" | "end" | "open" | undefined;
    /** The short name of its month, where one can't see otherwise that a month begins. */
    monthLabel: string | undefined;
}

/** One day in a calendar. It is painted again in place, so the pointer and the keyboard stay on it. */
export class DayCell {
    readonly root = document.createElement("div");
    /** The day that it shows, or `undefined`, when it is empty. */
    date: string | undefined;
    private readonly number = part("pk-calendar-number");
    private readonly text = part("pk-calendar-text");
    private readonly month = part("pk-calendar-month-label");
    private readonly dot = part("pk-dot");
    /** The class of the page that it has now. */
    private className = "";

    constructor() {
        const { root, number } = this;
        root.className = "pk-calendar-day";
        root.setAttribute("role", "gridcell");
        root.tabIndex = -1;
        root.append(number);
    }

    get hasText(): boolean {
        return this.text.parentNode !== null;
    }

    showNothing(): void {
        this.date = undefined;
        this.root.style.visibility = "hidden";
        this.root.removeAttribute("data-date");
    }

    show(date: string, state: DayState): void {
        const { root, number, text, dot, month } = this;
        const { extras, inRange, monthLabel } = state;
        this.date = date;
        root.style.visibility = "";
        root.dataset.date = date;
        number.textContent = String(Number(date.slice(8)));
        root.toggleAttribute("data-outside", state.isOutside);
        setAttribute(root, "data-range", inRange);
        setAttribute(root, "aria-current", state.isToday ? "date" : undefined);
        setAttribute(root, "aria-disabled", state.isAllowed ? undefined : "true");
        root.setAttribute("aria-selected", String(state.isSelected));

        const says = extras?.tooltip ?? extras?.text;
        root.setAttribute("aria-label", longDate(state.locale, date) + (says ? `, ${says}` : ""));
        setAttribute(root, "title", extras?.tooltip);
        setAttribute(dot, "data-tone", typeof extras?.dot === "string" ? extras.dot : undefined);
        month.textContent = monthLabel ?? "";
        text.textContent = extras?.text ?? "";
        this.put(month, Boolean(monthLabel));
        this.put(text, Boolean(extras?.text));
        this.put(dot, Boolean(extras?.dot));
        this.showClass(extras?.className ?? "");
    }

    private put(element: HTMLElement, isThere: boolean): void {
        if (!isThere) element.remove();
        else if (element.parentNode !== this.root) this.root.append(element);
    }

    private showClass(className: string): void {
        if (className === this.className) return;
        const { classList } = this.root;
        if (this.className) classList.remove(...this.className.split(" "));
        if (className) classList.add(...className.split(" "));
        this.className = className;
    }
}

const DAYS = 7;

/** Seven days, one after the other. */
export class WeekRow {
    readonly root = document.createElement("div");
    readonly days = Array.from({ length: DAYS }, () => new DayCell());

    constructor() {
        this.root.className = "pk-calendar-week";
        this.root.setAttribute("role", "row");
        this.root.append(...this.days.map((day) => day.root));
    }
}

function part(className: string): HTMLElement {
    const result = document.createElement("span");
    result.className = className;
    return result;
}

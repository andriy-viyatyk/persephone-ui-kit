import { View } from "@persephone-ui/core";
import { dateTexts } from "../../texts.js";
import { halfOf, hasTimes, hourInHalf, hourOfDay, NOON, timeInside, timeOf, timeProblemOf, type Half, type TimeRules } from "../../times.js";
import { FIRST_HOUR, type TypedTime } from "./timeMask.js";

export interface TimePanelProps extends TimeRules {
    time: TypedTime;
    hours24: boolean;
    /** Minutes from one cell to the next. */
    step: number;
    /** `isLast`: hour and minute are chosen. */
    onChoose: (time: TypedTime, event: Event, isLast: boolean) => void;
}

/** One hour or one minute */
interface Cell {
    root: HTMLButtonElement;
    value: number;
}

const HALVES: Half[] = ["AM", "PM"];
/** Cells side by side, at most. */
const COLUMNS = 6;
let lastSwitch = 0;

/** Below a time input: AM or PM, the hours and the minutes. It shows what stands in the field and says what is chosen. */
export class TimePanel extends View<TimePanelProps> {
    private readonly halves = document.createElement("div");
    private readonly radios = HALVES.map(() => document.createElement("input"));
    private readonly hourGrid = document.createElement("div");
    private readonly minuteGrid = document.createElement("div");
    private hours: Cell[] = [];
    private minutes: Cell[] = [];
    /** Where the keyboard was last. */
    private active: HTMLElement | undefined;

    constructor(props: TimePanelProps) {
        super(document.createElement("div"), props);
    }

    /** Puts the keyboard on the chosen hour, or on 8. */
    focus(): void {
        const { hour } = this.props.time;
        const wanted = this.hours.find((cell) => cell.root.ariaSelected === "true") ?? this.hours.find((cell) => this.hourOf(cell) === (hour ?? FIRST_HOUR));
        const cell = wanted && !wanted.root.disabled ? wanted : this.hours.find(({ root }) => !root.disabled);
        this.moveTo(cell?.root);
    }

    protected override onMount(): void {
        const { root, halves, radios, hourGrid, minuteGrid } = this;
        root.className = "pk-time-panel";
        root.tabIndex = -1;
        this.buildHalves();
        root.append(halves, ...block(dateTexts.hour, hourGrid), ...block(dateTexts.minute, minuteGrid));
        this.buildCells();
        this.show();

        this.listen(root, "click", (event) => this.onClick(event));
        radios.forEach((radio, index) => this.listen(radio, "change", (event) => this.chooseHalf(HALVES[index]!, event)));
        this.listen(root, "keydown", (event) => this.onKeyDown(event));
        // A press beside the cells leaves the keyboard where it is.
        this.listen(root, "mousedown", (event) => {
            if (!(event.target as Element).closest("button, label")) event.preventDefault();
        });
        this.listen(root, "focusin", (event) => this.stopAt(event.target as HTMLElement));
    }

    override update(changes: Partial<TimePanelProps>): void {
        const { hours24, step } = this.props;
        super.update(changes);
        if (this.props.hours24 === hours24 && this.props.step === step) return;
        // Other cells. The keyboard stays in the panel meanwhile, or the field would think that it has been left.
        const hasFocus = this.root.contains(document.activeElement);
        if (hasFocus) this.root.focus({ preventScroll: true });
        this.buildCells();
        this.show();
        if (hasFocus) this.focus();
    }

    protected override onUpdate(): void {
        this.show();
    }

    // Building

    private buildHalves(): void {
        const { halves, radios } = this;
        const name = `pk-time-half-${++lastSwitch}`;
        halves.className = "pk-segments";
        halves.dataset.size = "small";
        halves.setAttribute("role", "radiogroup");
        halves.setAttribute("aria-label", dateTexts.halfOfDay);
        radios.forEach((radio, index) => {
            const label = document.createElement("label");
            radio.type = "radio";
            radio.name = name;
            radio.tabIndex = -1; // Tab closes; the arrow keys come here from the hours
            label.append(radio, HALVES[index]!);
            halves.append(label);
        });
    }

    private buildCells(): void {
        const { hours24, step } = this.props;
        this.hours = Array.from({ length: hours24 ? 24 : 12 }, (_, hour) => cell(hour, hours24 ? undefined : String(hourInHalf(hour))));
        this.minutes = Array.from({ length: 60 / step }, (_, index) => cell(index * step));
        for (const [grid, cells] of [[this.hourGrid, this.hours], [this.minuteGrid, this.minutes]] as const) {
            grid.style.setProperty("--_pk-columns", String(Math.min(COLUMNS, cells.length)));
            grid.replaceChildren(...cells.map(({ root }) => root));
        }
        this.active = undefined;
    }

    // What is shown

    private show(): void {
        const { halves, radios, hours, minutes, props } = this;
        const { time, hours24 } = props;
        halves.hidden = hours24;
        radios.forEach((radio, index) => {
            const start = index * NOON;
            radio.checked = HALVES[index] === (time.hour === undefined ? time.half : halfOf(time.hour));
            radio.disabled = !hasTimes(start, start + NOON - 1, props);
        });
        for (const cell of hours) {
            const hour = this.hourOf(cell);
            paint(cell, hour === time.hour, hasTimes(hour * 60, hour * 60 + 59, props));
        }
        for (const cell of minutes) {
            const isAllowed = time.hour === undefined || !timeProblemOf(timeOf(time.hour, cell.value), props);
            paint(cell, cell.value === time.minute, isAllowed);
        }
        const { active } = this;
        const hasFocus = active !== undefined && active === document.activeElement;
        if (active?.matches(":disabled")) {
            this.active = undefined;
            if (hasFocus) this.focus();
        }
        if (!this.active) this.stopAt((hours.find(({ root }) => root.ariaSelected === "true") ?? hours.find(({ root }) => !root.disabled))?.root);
    }

    /** The hour of the day that a click on this cell means now. */
    private hourOf({ value }: Cell): number {
        const { time, hours24 } = this.props;
        if (hours24) return value;
        const half = time.hour === undefined ? time.half : halfOf(time.hour);
        const likely = hourOfDay(hourInHalf(value), half);
        if (half) return likely;
        const other = (likely + 12) % 24;
        const isAllowed = (hour: number): boolean => hasTimes(hour * 60, hour * 60 + 59, this.props);
        return !isAllowed(likely) && isAllowed(other) ? other : likely;
    }

    // Choosing

    private onClick(event: MouseEvent): void {
        const { target } = event;
        const hour = this.hours.find(({ root }) => root === target);
        const minute = this.minutes.find(({ root }) => root === target);
        const { time } = this.props;
        if (hour) this.choose({ ...time, hour: this.hourOf(hour), minute: time.minute ?? 0 }, event, false);
        else if (minute) this.choose({ ...time, minute: minute.value }, event, time.hour !== undefined);
    }

    private chooseHalf(half: Half, event: Event): void {
        const { time } = this.props;
        const { hour } = time;
        if (hour === undefined) this.choose({ ...time, half }, event, false);
        else if (halfOf(hour) !== half) this.choose({ ...time, hour: (hour + 12) % 24 }, event, false);
    }

    /** In the first and the last hour that is allowed the minute goes along to the nearest one. */
    private choose(time: TypedTime, event: Event, isLast: boolean): void {
        const { hour, minute } = time;
        if (hour === undefined || minute === undefined) return this.props.onChoose(time, event, false);
        const inside = timeInside(timeOf(hour, minute), this.props);
        this.props.onChoose({ hour: Number(inside.slice(0, 2)), minute: Number(inside.slice(3)), half: undefined }, event, isLast);
    }

    // The keyboard

    private onKeyDown(event: KeyboardEvent): void {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
        const { key, target } = event;
        const isInHalves = this.radios.includes(target as HTMLInputElement);
        const isSideways = key === "ArrowLeft" || key === "ArrowRight";
        if (isSideways && isInHalves) return; // the browser does it
        const half = { a: "AM", p: "PM" }[key.toLowerCase()] as Half | undefined;
        if (key === "Enter" && isInHalves) event.preventDefault(); // it has been chosen already
        else if (half && !this.props.hours24) {
            if (!this.radios[HALVES.indexOf(half)]!.disabled) this.chooseHalf(half, event);
        } else if (isSideways) this.goBeside(target as HTMLElement, key === "ArrowLeft" ? -1 : 1);
        else if (key === "ArrowUp" || key === "ArrowDown") this.goToRow(target as HTMLElement, key === "ArrowUp" ? -1 : 1);
        else return;
        event.preventDefault();
    }

    /** The next cell that can be pressed, also in the row before or after, but not in the other block. */
    private goBeside(from: HTMLElement, by: 1 | -1): void {
        const block = [this.hours, this.minutes].find((cells) => cells.some(({ root }) => root === from));
        if (!block) return;
        const usable = block.filter(({ root }) => !root.disabled);
        this.moveTo(usable[usable.findIndex(({ root }) => root === from) + by]?.root);
    }

    /** The nearest one above or below, also in another block. */
    private goToRow(from: HTMLElement, by: 1 | -1): void {
        const at = centreOf(from);
        const all = [...this.radios, ...this.hours.map(({ root }) => root), ...this.minutes.map(({ root }) => root)];
        const places = all
            .filter((element) => !element.disabled && element.checkVisibility())
            .map((element) => ({ element, ...centreOf(element) }))
            .filter(({ y }) => (y - at.y) * by > 1);
        const row = Math.min(...places.map(({ y }) => Math.abs(y - at.y)));
        const inRow = places.filter(({ y }) => Math.abs(y - at.y) < row + 1);
        inRow.sort((a, b) => Math.abs(a.x - at.x) - Math.abs(b.x - at.x));
        this.moveTo(inRow[0]?.element);
    }

    private moveTo(element: HTMLElement | undefined): void {
        if (!element) return;
        this.stopAt(element);
        element.focus({ preventScroll: true });
    }

    /** Tab stops only at one cell, so that the next Tab closes. */
    private stopAt(element: HTMLElement | undefined): void {
        if (!element || element === this.active || !element.matches(".pk-time-cell")) return;
        if (this.active) this.active.tabIndex = -1;
        this.active = element;
        element.tabIndex = 0;
    }
}

function block(name: string, grid: HTMLElement): HTMLElement[] {
    const title = document.createElement("div");
    title.className = "pk-time-title";
    title.textContent = name;
    title.ariaHidden = "true";
    grid.className = "pk-time-cells";
    grid.setAttribute("role", "listbox");
    grid.setAttribute("aria-label", name);
    return [title, grid];
}

function cell(value: number, text = String(value).padStart(2, "0")): Cell {
    const root = document.createElement("button");
    root.type = "button";
    root.className = "pk-time-cell";
    root.setAttribute("role", "option");
    root.tabIndex = -1;
    root.textContent = text;
    return { root, value };
}

function paint({ root }: Cell, isSelected: boolean, isAllowed: boolean): void {
    root.setAttribute("aria-selected", String(isSelected));
    root.disabled = !isAllowed;
}

function centreOf(element: Element): { x: number; y: number } {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
}

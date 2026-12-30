/** A turn of a mouse wheel by one notch, in pixels. */
const NOTCH = 100;
/** Smaller steps come from a touchpad: they move the strip directly. */
const SMALL_STEP = 40;
/** How far a touchpad moves the strip: months would fly by at full speed. */
const TOUCHPAD_SPEED = 0.5;
const WHEEL_TIME = 140;
/** Going somewhere takes this time, and more for each week. */
const GO_TIME = 120;
const GO_TIME_PER_WEEK = 20;
const LONGEST_TIME = 300;
/** Farther away it jumps near first. */
const FAR = 12;
/** A drag over the edge scrolls so many weeks in a second, and more for each week that the pointer is away. */
const EDGE_SPEED = 4;
const EDGE_SPEED_PER_WEEK = 6;
const EDGE_SPEED_MAX = 30;
/** After this time without a step of a touchpad the strip goes to a whole week. */
const SETTLE_TIME = 250;
/** A finger that moves less than this has tapped. */
const TAP = 6;

/** Which weeks a strip shows: `top` is the number of the first one, with a fraction while it moves. */
export class StripMotion {
    top = 0;
    /** Where it stops. */
    goal = 0;
    /** The first and the last `top`. */
    first = 0;
    last = 0;
    private readonly strip: HTMLElement;
    private readonly rows: number;
    /** `isByUser`: the user scrolls freely. Otherwise it goes to a month or a day. */
    private readonly onMove: (isByUser: boolean) => void;
    private frame = 0;
    private settling: ReturnType<typeof setTimeout> | undefined;

    constructor(strip: HTMLElement, rows: number, onMove: (isByUser: boolean) => void) {
        this.strip = strip;
        this.rows = rows;
        this.onMove = onMove;
    }

    /** At once, and without `onMove`. */
    jump(top: number): void {
        this.stop();
        this.top = this.goal = this.inside(top);
    }

    go(top: number, isByUser = false): void {
        const goal = this.inside(top);
        const way = goal - this.top;
        if (Math.abs(way) > FAR) this.top = goal - Math.sign(way) * FAR;
        this.animate(goal, Math.min(LONGEST_TIME, GO_TIME + GO_TIME_PER_WEEK * Math.abs(way)), isByUser);
    }

    stop(): void {
        clearTimeout(this.settling);
        cancelAnimationFrame(this.frame);
        this.frame = 0;
        this.goal = this.top;
    }

    /** The user has let go, so no week stays cut off. */
    settle(): void {
        this.stop();
        if (this.top !== Math.round(this.top)) this.go(Math.round(this.top), true);
    }

    /** A notch of the wheel is a week, so that no week is cut off. At the ends the page scrolls on. */
    onWheel(event: WheelEvent): void {
        if (event.ctrlKey || event.deltaY === 0) return;
        const pixels = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : Math.sign(event.deltaY) * NOTCH;
        if (this.top === (pixels < 0 ? this.first : this.last)) return;
        event.preventDefault();
        if (Math.abs(pixels) < SMALL_STEP) {
            this.stop();
            this.moveBy((pixels * TOUCHPAD_SPEED) / this.weekHeight);
            this.settling = setTimeout(() => this.settle(), SETTLE_TIME);
            return;
        }
        const weeks = Math.max(1, Math.round(Math.abs(pixels) / NOTCH));
        const goal = pixels > 0 ? Math.floor(this.goal + 0.01) + weeks : Math.ceil(this.goal - 0.01) - weeks;
        this.animate(this.inside(goal), WHEEL_TIME, true);
    }

    /** A finger moves the strip. */
    onTouch(start: PointerEvent): void {
        this.stop();
        const { top } = this;
        const { signal, abort } = this.follow(start);
        let isMoved = false;
        window.addEventListener("pointermove", (move) => {
            if (move.pointerId !== start.pointerId) return;
            const way = move.clientY - start.clientY;
            isMoved ||= Math.abs(way) > TAP;
            if (isMoved) this.moveTo(top - way / this.weekHeight);
        }, { signal });
        window.addEventListener("pointerup", () => {
            abort();
            if (!isMoved) return;
            this.settle();
            const swallow = (click: Event): void => click.stopPropagation(); // it wasn't a tap
            window.addEventListener("click", swallow, { capture: true, once: true });
            setTimeout(() => window.removeEventListener("click", swallow, { capture: true }));
        }, { signal });
    }

    /** While a range is dragged over the upper or lower edge. `look` is called after each step. */
    scrollAtEdge(pointer: () => number, look: () => void): void {
        this.stop();
        let last = performance.now();
        const step = (now: number): void => {
            this.frame = requestAnimationFrame(step);
            const seconds = Math.min(0.1, (now - last) / 1000);
            last = now;
            const { top, bottom } = this.strip.getBoundingClientRect();
            const y = pointer();
            const up = (top - y) / this.weekHeight;
            const down = (y - bottom) / this.weekHeight;
            const away = Math.max(up, down);
            if (away <= 0) return;
            const speed = Math.min(EDGE_SPEED_MAX, EDGE_SPEED + EDGE_SPEED_PER_WEEK * away);
            this.moveBy(seconds * speed * (up > down ? -1 : 1));
            look();
        };
        this.frame = requestAnimationFrame(step);
    }

    get weekHeight(): number {
        return this.strip.clientHeight / this.rows || 1;
    }

    private follow(start: PointerEvent): { signal: AbortSignal; abort: () => void } {
        const ended = new AbortController();
        const abort = (): void => ended.abort();
        window.addEventListener("pointercancel", (event) => event.pointerId === start.pointerId && abort(), { signal: ended.signal });
        return { signal: ended.signal, abort };
    }

    private inside(top: number): number {
        return Math.min(this.last, Math.max(this.first, top));
    }

    private moveBy(weeks: number): void {
        this.moveTo(this.top + weeks);
    }

    private moveTo(top: number): void {
        const before = this.top;
        this.top = this.goal = this.inside(top);
        if (this.top !== before) this.onMove(true);
    }

    private animate(goal: number, time: number, isByUser: boolean): void {
        clearTimeout(this.settling);
        cancelAnimationFrame(this.frame);
        this.frame = 0;
        this.goal = goal;
        const from = this.top;
        const isInstant = document.hidden || !this.strip.isConnected || matchMedia("(prefers-reduced-motion: reduce)").matches;
        const start = performance.now();
        const step = (now: number): void => {
            const part = isInstant ? 1 : Math.min(1, Math.max(0, (now - start) / time));
            this.top = part === 1 ? goal : from + (goal - from) * (1 - (1 - part) ** 3);
            this.frame = part === 1 ? 0 : requestAnimationFrame(step);
            this.onMove(isByUser);
        };
        step(start);
    }
}

export interface DragHost {
    /** The day at this place of the window, if there is one. */
    dayAt(x: number, y: number): string | undefined;
    /** The pointer is over another day than before. */
    over(date: string): void;
    /** The user has released the button, or, with `false`, the drag has been cancelled. */
    end(isDone: boolean, event: Event): void;
}

/** The user has pressed on a day and moves the pointer. Over anything that is no day, the last one stays. */
export class DayDrag {
    x: number;
    y: number;
    private date: string;
    private readonly host: DragHost;
    private readonly ended = new AbortController();

    constructor(event: PointerEvent, date: string, host: DragHost) {
        this.x = event.clientX;
        this.y = event.clientY;
        this.date = date;
        this.host = host;
        const options = { capture: true, signal: this.ended.signal };
        const isOther = ({ pointerId }: PointerEvent): boolean => pointerId !== event.pointerId;
        window.addEventListener("pointermove", (move) => {
            if (isOther(move)) return;
            if (move.buttons === 0) return this.end(false, move); // released where the page couldn't see it
            this.x = move.clientX;
            this.y = move.clientY;
            this.look();
        }, options);
        window.addEventListener("pointerup", (up) => !isOther(up) && this.end(true, up), options);
        window.addEventListener("pointercancel", (cancel) => !isOther(cancel) && this.end(false, cancel), options);
        window.addEventListener("blur", (blur) => blur.target === window && this.end(false, blur), options);
        window.addEventListener("keydown", (key) => {
            key.preventDefault(); // no other key does anything meanwhile
            key.stopPropagation();
            if (key.key === "Escape") this.end(false, key);
        }, options);
    }

    /** The days have moved below the pointer. */
    look(): void {
        const date = this.host.dayAt(this.x, this.y);
        if (date === undefined || date === this.date) return;
        this.date = date;
        this.host.over(date);
    }

    /** Without a word to the host. */
    stop(): void {
        this.ended.abort();
    }

    private end(isDone: boolean, event: Event): void {
        this.stop();
        this.host.end(isDone, event);
    }
}

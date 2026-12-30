/** Letters typed faster than this are one word. */
const TYPING_PAUSE = 600;

/** Typing in a list goes to the item that begins so; the same letter again goes to the next one with it. */
export class TypeAhead {
    private typed = "";
    private typedAt = 0;

    get isTyping(): boolean {
        return this.typed !== "" && performance.now() - this.typedAt < TYPING_PAUSE;
    }

    /**
     * The index of the item to go to, or -1. `labels` are asked from `active` on; one that can't be chosen has no label.
     */
    find(letter: string, count: number, active: number, labelOf: (index: number) => string | undefined): number {
        this.typed = (this.isTyping ? this.typed : "") + letter.toLocaleLowerCase();
        this.typedAt = performance.now();
        const isRepeated = [...this.typed].every((typed) => typed === this.typed[0]);
        const text = isRepeated ? this.typed[0]! : this.typed;
        const from = active < 0 ? 0 : active + (isRepeated ? 1 : 0);
        for (let step = 0; step < count; step++) {
            const index = (from + step) % count;
            if (labelOf(index)?.toLocaleLowerCase().startsWith(text)) return index;
        }
        return -1;
    }
}

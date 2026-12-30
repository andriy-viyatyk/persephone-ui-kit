/**
 * A component with behaviour: one element (`root`) that stays the same from the constructor to the end.
 *
 *     const notes = new Textarea({ minRows: 3, onChange: save });
 *     panel.append(notes.mount());
 *     notes.update({ disabled: true });
 *     notes.dispose();
 */
export abstract class View<Props extends object> {
    readonly root: HTMLElement;

    protected props: Props;

    private mounted = false;
    private disposed = false;
    private readonly cleanups = new Set<() => void>();

    protected constructor(root: HTMLElement, props: Props) {
        this.root = root;
        this.props = { ...props };
    }

    /** Builds the component, once, and returns its element. */
    mount(): HTMLElement {
        if (!this.mounted && !this.disposed) {
            this.mounted = true;
            this.onMount();
        }
        return this.root;
    }

    /** Changes the options that are given; the others stay as they are. */
    update(changes: Partial<Props>): void {
        if (this.disposed) return;
        this.props = { ...this.props, ...changes };
        if (this.mounted) this.onUpdate(changes);
    }

    /** Ends listeners and everything else that runs. Who put the element into the page takes it out. */
    dispose(): void {
        if (this.disposed) return;
        this.disposed = true;
        for (const cleanup of this.cleanups) cleanup();
        this.cleanups.clear();
    }

    protected abstract onMount(): void;

    protected abstract onUpdate(changes: Partial<Props>): void;

    /** Runs `cleanup` on dispose, or earlier, when the returned function is called. */
    protected own(cleanup: () => void): () => void {
        this.cleanups.add(cleanup);
        return () => {
            if (this.cleanups.delete(cleanup)) cleanup();
        };
    }

    /** Listens until dispose, or until the returned function is called. */
    protected listen<K extends keyof HTMLElementEventMap>(
        target: HTMLElement,
        type: K,
        listener: (event: HTMLElementEventMap[K]) => void,
    ): () => void {
        target.addEventListener(type, listener);
        return this.own(() => target.removeEventListener(type, listener));
    }
}

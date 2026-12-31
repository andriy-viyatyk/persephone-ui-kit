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

    /** The present options. When the user changes one of them, such as `value`, the component writes it here: `update` compares with it. */
    protected props: Props;

    private viewStage: "new" | "mounted" | "disposed" = "new";
    /** Of the `update` that is going on. */
    private givenOptions: Partial<Props> = {};
    private readonly cleanups = new Set<() => void>();

    protected constructor(root: HTMLElement, props: Props) {
        this.root = root;
        this.props = { ...props };
    }

    /** Builds the component, once, and returns its element. */
    mount(): HTMLElement {
        if (this.viewStage === "new") {
            this.viewStage = "mounted";
            this.onMount();
        }
        return this.root;
    }

    /**
     * Changes the options that are given; the others stay as they are. One that is the same as the present one (`===`) does nothing, so a page may
     * give all of them each time. An array or object that was changed in place is still the same one: give a new one, `[...items]`.
     */
    update(changes: Partial<Props>): void {
        if (this.viewStage === "disposed") return;
        const different = differentFrom(this.props, changes);
        if (!different) return;
        this.props = { ...this.props, ...different };
        if (this.viewStage === "new") return;
        const { givenOptions } = this;
        this.givenOptions = changes;
        try {
            this.onUpdate(different);
        } finally {
            this.givenOptions = givenOptions;
        }
    }

    /** Ends listeners and everything else that runs. Who put the element into the page takes it out. */
    dispose(): void {
        if (this.viewStage === "disposed") return;
        this.viewStage = "disposed";
        const errors: unknown[] = [];
        for (const cleanup of this.cleanups) {
            try {
                cleanup();
            } catch (error) {
                errors.push(error); // the others have to run too
            }
        }
        this.cleanups.clear();
        if (errors.length > 0) throw errors[0];
    }

    /** It has been built, or `onMount` is just building it, and it isn't disposed. */
    protected get isMounted(): boolean {
        return this.viewStage === "mounted";
    }

    /** For what comes later, after an `await`, and for methods that open something. */
    protected get isDisposed(): boolean {
        return this.viewStage === "disposed";
    }

    protected abstract onMount(): void;

    /** `changes` are the options that are different now. */
    protected abstract onUpdate(changes: Partial<Props>): void;

    /** In `onUpdate`, for what is done "unless the page says it": whether the page has given this option, also when it is the same as before. */
    protected isGiven(option: keyof Props): boolean {
        return option in this.givenOptions;
    }

    /** Runs `cleanup` on dispose, or earlier, when the returned function is called. After the end it runs at once. */
    protected own(cleanup: () => void): () => void {
        if (this.viewStage === "disposed") {
            cleanup();
            return () => {};
        }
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

/** Those of the options that aren't the same as before, or `undefined`, when all are. NaN is the same as NaN. */
function differentFrom<Props extends object>(before: Props, changes: Partial<Props>): Partial<Props> | undefined {
    const different: Partial<Props> = {};
    let hasSome = false;
    for (const name of Object.keys(changes) as (keyof Props)[]) {
        if (Object.is(changes[name], before[name])) continue;
        different[name] = changes[name];
        hasSome = true;
    }
    return hasSome ? different : undefined;
}

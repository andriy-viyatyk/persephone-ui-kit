// @vitest-environment happy-dom
import { expect, test, vi } from "vitest";
import { View } from "./view.js";

interface Props {
    value?: number | undefined;
    items?: string[] | undefined;
}

class Part extends View<Props> {
    readonly updates: Partial<Props>[] = [];
    readonly given: boolean[] = [];

    constructor(props: Props = {}) {
        super(document.createElement("div"), props);
    }

    get options(): Props {
        return this.props;
    }

    get state(): string {
        return this.isDisposed ? "disposed" : this.isMounted ? "mounted" : "new";
    }

    /** As the user would do it. */
    choose(value: number): void {
        this.props.value = value;
    }

    override own(cleanup: () => void): () => void {
        return super.own(cleanup);
    }

    protected override onMount(): void {}

    protected override onUpdate(changes: Partial<Props>): void {
        this.updates.push(changes);
        this.given.push(this.isGiven("value"));
    }
}

const mounted = (props?: Props) => {
    const part = new Part(props);
    part.mount();
    return part;
};

test("update tells only what is different, and nothing when all is the same", () => {
    const items = ["a"];
    const part = mounted({ value: 1, items });
    part.update({ value: 1, items });
    part.update({});
    expect(part.updates).toEqual([]);
    part.update({ value: 2, items });
    expect(part.updates).toEqual([{ value: 2 }]);
    part.update({ value: 2, items: ["a"] });
    expect(part.updates[1]).toEqual({ items: ["a"] });
});

test("undefined takes an option away once, and NaN is the same as NaN", () => {
    const part = mounted({ value: 1 });
    part.update({ value: undefined, items: undefined });
    expect(part.updates).toEqual([{ value: undefined }]);
    part.update({ value: undefined });
    expect(part.updates).toHaveLength(1);
    part.update({ value: NaN });
    part.update({ value: NaN });
    expect(part.updates).toHaveLength(2);
});

test("a choice of the user is the present value: the page can put the old one back, or agree", () => {
    const part = mounted({ value: 1 });
    part.choose(2);
    part.update({ value: 2 });
    expect(part.updates).toEqual([]);
    part.choose(3);
    part.update({ value: 2 });
    expect(part.updates).toEqual([{ value: 2 }]);
});

test("isGiven is also true for an option that is the same as before", () => {
    const part = mounted({ value: 1 });
    part.update({ value: 1, items: [] });
    part.update({ items: [] });
    expect(part.given).toEqual([true, false]);
});

test("before it is mounted, an update only changes the options", () => {
    const part = new Part({ value: 1 });
    part.update({ value: 2 });
    expect(part.options.value).toBe(2);
    expect(part.updates).toEqual([]);
});

test("isMounted and isDisposed", () => {
    const part = new Part();
    expect(part.state).toBe("new");
    part.mount();
    expect(part.state).toBe("mounted");
    part.dispose();
    expect(part.state).toBe("disposed");
});

test("dispose runs all cleanups, also when one of them fails, and then says so", () => {
    const part = mounted();
    const [first, last] = [vi.fn(), vi.fn()];
    part.own(first);
    part.own(() => {
        throw new Error("no");
    });
    part.own(last);
    expect(() => part.dispose()).toThrow("no");
    expect(first).toHaveBeenCalledTimes(1);
    expect(last).toHaveBeenCalledTimes(1);
    expect(() => part.dispose()).not.toThrow();
});

test("what is owned after the end is ended at once", () => {
    const part = mounted();
    part.dispose();
    const late = vi.fn();
    const end = part.own(late);
    expect(late).toHaveBeenCalledTimes(1);
    end();
    expect(late).toHaveBeenCalledTimes(1);
});

// @vitest-environment happy-dom
import { advancedTexts, FindBar, ImageViewport, NumberRange, TabList, TagsInput, type AdvancedTexts } from "@persephone-ui/advanced";
import { gridTexts, type GridTexts } from "@persephone-ui/av-grid";
import { Breadcrumb, MultiList, Splitter, texts, Tree, type Texts } from "@persephone-ui/core";
import { Calendar, dateTexts, DateInput, DualCalendar, TimeInput, type DateTexts } from "@persephone-ui/dates";
import { markdownTexts, type MarkdownTexts } from "@persephone-ui/markdown-viewer";
import { afterEach, expect, it, vi } from "vitest";

// A page can translate the kit completely and change the language while it runs: no component keeps a text from the time when its file was loaded.

type PlainTexts = Record<string, string>;
const marked = <All extends PlainTexts>(all: All) => Object.fromEntries(Object.entries(all).map(([name, text]) => [name, `«${name}»${text.match(/\{\w+\}/g)?.join("") ?? ""}`])) as All;

const english = { texts: { ...texts }, dates: { ...dateTexts }, advanced: { ...advancedTexts } };
const others: { texts: Texts; dates: DateTexts; advanced: AdvancedTexts } = { texts: marked(english.texts), dates: marked(english.dates), advanced: marked(english.advanced) };

function speak(language: typeof others): void {
    Object.assign(texts, language.texts);
    Object.assign(dateTexts, language.dates);
    Object.assign(advancedTexts, language.advanced);
}

afterEach(() => {
    speak(english);
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

interface Part {
    readonly root: HTMLElement;
    mount(): HTMLElement;
    dispose(): void;
}
const parts: Record<string, () => Part> = {
    MultiList: () => new MultiList({ search: true, items: [{ value: 1, label: "1" }] }),
    "empty Tree": () => new Tree({ search: true }),
    Breadcrumb: () => new Breadcrumb({ value: "1/2/3" }),
    Splitter: () => new Splitter(),
    Calendar: () => new Calendar(),
    DualCalendar: () => new DualCalendar({ openEnded: true }),
    DateInput: () => new DateInput(),
    TimeInput: () => new TimeInput(),
    FindBar: () => new FindBar({ target: document.createElement("div") }),
    ImageViewport: () => new ImageViewport(),
    NumberRange: () => new NumberRange(),
    TabList: () => new TabList({ items: [{ value: 1, label: "1" }], onAdd: () => {}, onCloseItem: () => {} }),
    TagsInput: () => new TagsInput({ value: ["1"] }),
};
/** What stands in it, or is read or shown for it. */
const textsOf = (element: Element) =>
    [element, ...element.querySelectorAll("*")].flatMap((one) => [
        ...["title", "aria-label", "placeholder"].map((name) => one.getAttribute(name) ?? ""),
        ...[...one.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent!),
    ]);

it.for(Object.entries(parts))("%s", ([, make]) => {
    const show = () => {
        const part = make();
        document.body.append(part.mount());
        const shown = textsOf(part.root);
        part.dispose();
        return shown;
    };
    const before = show();
    speak(others);
    const after = show();
    const own = Object.values(english).flatMap((all) => Object.values(all)).filter((text) => text.length > 1);
    expect(after.filter((text) => own.includes(text))).toEqual([]);
    expect(after.some((text) => text.includes("«"))).toBe(true);
    speak(english);
    expect(show()).toEqual(before);
});

it("the compiler tells a page which text is missing", () => {
    // @ts-expect-error
    const core: Texts = { close: "" };
    // @ts-expect-error
    const dates: DateTexts = { month: "" };
    // @ts-expect-error
    const advanced: AdvancedTexts = { newTab: "" };
    // @ts-expect-error
    const markdown: MarkdownTexts = { copy: "" };
    // @ts-expect-error
    const grid: GridTexts = { copy: "" };
    const whole: [MarkdownTexts, GridTexts] = [{ ...markdownTexts, copy: "" }, { ...gridTexts, copy: "" }];
    expect([core, dates, advanced, markdown, grid, ...whole]).toHaveLength(7);
});

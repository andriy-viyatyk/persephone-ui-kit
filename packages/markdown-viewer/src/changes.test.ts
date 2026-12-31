// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi, type Mock } from "vitest";
import { MarkdownViewer, type BlockButton, type MarkdownBlock, type MarkdownViewerProps } from "./index.js";

const show = (text: string, props: MarkdownViewerProps = {}) => {
    const viewer = new MarkdownViewer({ text, ...props });
    document.body.append(viewer.mount());
    const find = <T extends HTMLElement>(selector: string) => viewer.root.querySelector<T>(selector)!;
    return { viewer, root: viewer.root, find, write: (next: string) => viewer.update({ text: next }) };
};
/** As if the text had been there from the beginning */
const fresh = (text: string, props: MarkdownViewerProps = {}) => new MarkdownViewer({ text, ...props }).mount().innerHTML;
afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

const fence = "```";
const MESSAGE = `# Plan

Some **bold** text with [a link](https://example.com) and \`code\`[^1].

${fence}ts
const a = 1;
const b = "two";
${fence}

1. First
   ${fence}js
   call();
   ${fence}
2. Second
   - inner *one*
   - inner two

| a | b |
|---|---|
| 1 | ![x](data:image/png;base64,AA==) |
| 3 | 4 |

> A quote
> over two lines

<details><summary>More</summary>

Hidden **text**

</details>

${fence}chart
1 2 3
${fence}

- [x] done
- [ ] open

[^1]: The note.

# Plan

The end.`;

/** These draw a text many hundred times: 1 to 2 seconds, and more on a busy computer. In ms. */
const LONG = 30_000;

describe("the same as when it is drawn at once", () => {
    const blocks = { chart: (code: string) => Object.assign(document.createElement("b"), { textContent: code }) };
    test("letter by letter", { timeout: LONG }, () => {
        const { root, write } = show("", { blocks });
        for (let length = 1; length <= MESSAGE.length; length++) {
            const text = MESSAGE.slice(0, length);
            write(text);
            if (root.innerHTML !== fresh(text, { blocks })) expect(root.innerHTML, `after ${length} letters`).toBe(fresh(text, { blocks }));
        }
    });
    test("backwards, and with parts changed, taken out and put in", { timeout: LONG }, () => {
        const { root, write } = show(MESSAGE, { blocks });
        const parts = MESSAGE.split("\n\n");
        // No real chance, so that a failure comes again
        let seed = 7;
        const chance = (count: number) => (seed = (seed * 48271) % 2147483647) % count;
        for (let round = 0; round < 400; round++) {
            const at = chance(parts.length);
            const kind = chance(4);
            if (kind === 0) parts.splice(at, 1);
            else if (kind === 1) parts.splice(at, 0, MESSAGE.split("\n\n")[chance(12)]!);
            else if (kind === 2) parts[at] = `${parts[at]} more`;
            else parts.push(parts.shift()!);
            if (parts.length < 4) parts.push(...MESSAGE.split("\n\n"));
            const text = parts.join("\n\n");
            write(text);
            // An open one stays open, but none is opened here.
            if (root.innerHTML !== fresh(text, { blocks })) expect(root.innerHTML, `round ${round}`).toBe(fresh(text, { blocks }));
        }
    });
});

describe("what stays", () => {
    test("finished parts", () => {
        const { root, write } = show("One\n\n```js\na();\n```\n\n| a |\n|---|\n| 1 |\n\nTw");
        const before = [...root.children];
        write("One\n\n```js\na();\n```\n\n| a |\n|---|\n| 1 |\n\nTwo\n\n- three");
        expect([...root.children].slice(0, 4)).toEqual(before);
        expect(root.lastElementChild!.localName).toBe("ul");
    });
    test("also when something is put before them, or changes on both sides", () => {
        const { find, write } = show("One[^1]\n\n```js\na();\n```\n\nThree");
        const code = find("pre");
        write("Zero\n\nOne[^1]\n\n```js\na();\n```\n\nThree\n\n[^1]: Note");
        expect(find("pre")).toBe(code);
        expect(find("sup")).toBeTruthy();
    });
    test("a selection, also in a paragraph that gets longer", () => {
        const { find, write } = show("First\n\nSecond par");
        const text = find("p:last-of-type").firstChild!;
        getSelection()!.setBaseAndExtent(text, 0, text, 6);
        write("First\n\nSecond paragraph\n\nThird");
        expect(String(getSelection())).toBe("Second");
    });
    test("what the user has opened", () => {
        const { root, find, write } = show("<details><summary>A</summary>\n\none\n\n</details>");
        find<HTMLDetailsElement>("details").open = true;
        write("<details><summary>A</summary>\n\none\n\ntwo\n\n</details>\n\nEnd");
        expect(find<HTMLDetailsElement>("details").open).toBe(true);
        expect(root.querySelectorAll(".pk-markdown-details > p")).toHaveLength(2);
        write("<details><summary>B</summary>\n\none\n\n</details>");
        expect(find<HTMLDetailsElement>("details").open).toBe(false);
    });
    test("code in a list that gets longer", () => {
        const { find, write } = show("- a\n  ```js\n  x();\n  ```\n- b");
        const code = find("pre");
        write("- a\n  ```js\n  x();\n  ```\n- b\n- c");
        expect(find("pre")).toBe(code);
    });
    test("a picture isn't loaded again", () => {
        const { find, write } = show("![a](a.png) and");
        const image = find("img");
        write("![a](a.png) and more");
        expect(find("img")).toBe(image);
    });
    test("nothing is done for the same text", () => {
        const blockButtons = vi.fn(() => []);
        const { viewer, write } = show("```\na\n```", { blockButtons });
        write("```\na\n```");
        viewer.update({ compact: true, blockButtons });
        expect(blockButtons).toHaveBeenCalledTimes(1);
    });
    test("everything is new with another way to draw", () => {
        const { viewer, find } = show("```js\na\n```");
        const code = find("pre");
        viewer.update({ highlight: () => undefined });
        expect(find("pre")).not.toBe(code);
    });
    test("with another resolveUrl only the addresses that are different", () => {
        const drawn = vi.fn(() => document.createElement("b"));
        const text = "[a](b) ![x](https://example.com/x.png)\n\n![y](y.png)\n\n<details><summary>S</summary>\n\n[c](/d)\n\n</details>\n\n```chart\n1\n```";
        const { viewer, find } = show(text, { blocks: { chart: drawn }, resolveUrl: (url) => url });
        find<HTMLDetailsElement>("details").open = true;
        const [image, chart] = [find("img"), find("b")];
        viewer.update({ resolveUrl: (url) => url.replace(/^\//, "/root/") });
        expect(find("details a").getAttribute("href")).toBe("/root/d");
        expect(find("img")).toBe(image);
        expect(find("b")).toBe(chart);
        expect(find<HTMLDetailsElement>("details").open).toBe(true);
        expect(drawn).toHaveBeenCalledTimes(1);
        viewer.update({ resolveUrl: (url) => url.replace("y.png", "z.png") });
        expect(find("p:nth-of-type(2) img").getAttribute("src")).toBe("z.png");
        expect(find("img")).toBe(image);
    });
});

describe("a block that gets longer", () => {
    test("code keeps its box and buttons, and is copied as it is now", async () => {
        const onCopy = vi.fn();
        const { find, write } = show("```js\nlet a", { onCopy });
        const [pre, button] = [find("pre"), find("button")];
        write("```js\nlet a = 1;\nlet b");
        expect(find("pre")).toBe(pre);
        expect(find("button")).toBe(button);
        expect(find("pre").textContent.trim()).toBe("let a = 1;\nlet b");
        expect(find(".pk-code-keyword")).toBeTruthy();
        button.click();
        expect(onCopy.mock.calls[0]![0]).toMatchObject({ kind: "code", language: "js", text: "let a = 1;\nlet b" });
    });
    test("a table too", () => {
        const onCopy = vi.fn();
        const { find, write } = show("| a |\n|---|\n| 1 |", { onCopy });
        const [table, button] = [find("table"), find("button")];
        write("| a |\n|---|\n| 1 |\n| 2 |");
        expect(find("table")).toBe(table);
        button.click();
        expect(onCopy.mock.calls[0]![0].text).toBe("a\n1\n2\n");
    });
    test("its buttons are asked again; the same ones stay and do what they do now", () => {
        const opened = vi.fn();
        const blockButtons = ({ text }: MarkdownBlock): BlockButton[] => [
            { icon: "open-link", label: "Open", onClick: () => opened(text) },
            ...(text.length > 5 ? [{ icon: "save" as const, label: "Save", onClick: () => {} }] : []),
        ];
        const { root, find, write } = show("```js\na", { blockButtons });
        const open = find("[title=Open]");
        write("```js\nab");
        expect(find("[title=Open]")).toBe(open);
        open.click();
        expect(opened).toHaveBeenLastCalledWith("ab");
        write("```js\nabcdefg");
        expect(root.querySelectorAll("button")).toHaveLength(3);
    });
    test("a highlighter of the page gets the new code, and its element is used as it is", () => {
        const made: HTMLElement[] = [];
        const highlight = (code: string) => {
            made.push(Object.assign(document.createElement("i"), { textContent: code }));
            return made.at(-1);
        };
        const { find, write } = show("```js\na", { highlight });
        write("```js\nab");
        expect(find("code").firstChild).toBe(made[1]);
    });
});

describe("own blocks", () => {
    const makeBlocks = () => {
        const views: { root: HTMLElement; mount: Mock<() => void>; dispose: Mock<() => void> }[] = [];
        const chart = vi.fn((code: string) => {
            views.push({ root: Object.assign(document.createElement("b"), { textContent: code }), mount: vi.fn<() => void>(), dispose: vi.fn<() => void>() });
            return views.at(-1)!;
        });
        return { views, chart, blocks: { chart } };
    };
    test("are drawn when their last fence is there", () => {
        const { chart, blocks } = makeBlocks();
        const { find, write } = show("```chart\n1 2", { blocks });
        write("```chart\n1 2 3\n");
        expect(chart).not.toHaveBeenCalled();
        expect(find("pre").textContent.trim()).toBe("1 2 3");
        write("```chart\n1 2 3\n```");
        expect(chart).toHaveBeenCalledExactlyOnceWith("1 2 3");
        expect(find("[data-block=chart] > b")).toBeTruthy();
    });
    test.each([
        ["~~~~chart\n1\n~~~\n", false],
        ["~~~~chart\n1\n~~~~~  \n\n", true],
        ["```chart", false],
        ["- a\n\n  ```chart\n  1\n  ```", true],
        ["> ```chart\n> 1", false],
        ["```chart\r\n1\r\n```\r\n", true],
    ])("%j", (text, isDrawn) => {
        const { chart, blocks } = makeBlocks();
        show(text, { blocks });
        expect(chart).toHaveBeenCalledTimes(isDrawn ? 1 : 0);
    });
    test("stay while the text goes on, and end when they are gone", () => {
        const { views, blocks } = makeBlocks();
        const { viewer, write } = show("```chart\n1\n```\n\n```chart\n2\n```", { blocks });
        write("```chart\n1\n```\n\nBetween\n\n```chart\n2\n```\n\nMore");
        expect(views).toHaveLength(2);
        write("Between\n\n```chart\n2\n```");
        expect(views.map(({ dispose }) => dispose.mock.calls.length)).toEqual([1, 0]);
        viewer.dispose();
        expect(views.map(({ dispose }) => dispose.mock.calls.length)).toEqual([1, 1]);
    });
    test("one that has failed isn't tried again until it changes", () => {
        vi.stubGlobal("reportError", vi.fn());
        const chart = vi.fn(() => {
            throw new Error("no");
        });
        const { write } = show("```chart\n1\n```", { blocks: { chart } });
        write("```chart\n1\n```\n\nMore");
        expect(chart).toHaveBeenCalledTimes(1);
        write("```chart\n12\n```\n\nMore");
        expect(chart).toHaveBeenCalledTimes(2);
        vi.unstubAllGlobals();
    });
});

test("a text can't say that it is still arriving to get out of the cleaning", () => {
    const { root } = show('<code class="language-js pk-arriving" data-arriving="<b>" onclick="x()">a</code>');
    expect(root.innerHTML).toBe('<p><code class="language-js" data-arriving="">a</code></p>\n');
});

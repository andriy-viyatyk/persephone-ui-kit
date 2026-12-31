// @vitest-environment jsdom
// jsdom and not happy-dom: DOMPurify needs a page that reads HTML exactly as a browser does.
import { afterEach, describe, expect, test, vi } from "vitest";
import { parseCsv } from "@persephone-ui/core";
import { MarkdownViewer, markdownTexts, type MarkdownBlock, type MarkdownViewerProps } from "./index.js";

const show = (text: string, props: MarkdownViewerProps = {}) => {
    const root = new MarkdownViewer({ text, ...props }).mount();
    document.body.append(root);
    return root;
};
const html = (text: string, props?: MarkdownViewerProps) => show(text, props).innerHTML.trim();
afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

describe("Markdown", () => {
    test("nothing", () => {
        expect(html("")).toBe("");
        expect(new MarkdownViewer().mount().innerHTML).toBe("");
    });
    test("tables get a box that scrolls", () => {
        const root = show("| a | b |\n|---|--:|\n| 1 | 2 |");
        expect(root.querySelector(".pk-markdown-table > table")).toBeTruthy();
        expect(root.querySelectorAll("[align=right]")).toHaveLength(2);
    });
    test("tasks", () => {
        const root = show("- [x] done\n- [ ] open\n\n<input value=1><input type=radio>");
        const boxes = [...root.querySelectorAll("input")];
        expect(boxes.map((box) => [box.type, box.checked, box.disabled, box.className])).toEqual([
            ["checkbox", true, true, "pk-checkbox"],
            ["checkbox", false, true, "pk-checkbox"],
        ]);
        expect(root.querySelectorAll(".pk-markdown-task")).toHaveLength(2);
    });
    test("tasks with space between them", () => {
        expect(show("- [x] done\n\n- [ ] open").querySelectorAll(".pk-markdown-task")).toHaveLength(2);
    });
    test("Markdown inside of details", () => {
        const root = show("<details>\n<summary>More</summary>\n\n**bold**\n\n</details>");
        expect(root.querySelector("details > summary + .pk-markdown-details strong")?.textContent).toBe("bold");
    });
    test("data at the beginning is a block of code, a line of dashes isn't", () => {
        const root = show("---\ntitle: Tides\ntags: [sea]\n---\n\n# Text");
        expect(root.querySelector("pre > code.language-yaml")?.textContent).toBe("title: Tides\ntags: [sea]");
        expect(root.querySelector("h1")?.textContent).toBe("Text");
        expect(show("---\n\nSome text\n\n---").querySelectorAll("hr")).toHaveLength(2);
    });
    test.for(["# made by a tool\ntitle: Tides", "\n# one\n\n  # two\ntitle: Tides", '"title": Tides', "'the title' : Tides", "tides.title: Tides", "назва: Tides"])("data may begin with %j", (data) => {
        const root = show(`---\n${data}\n---\n\n# Text`);
        expect(root.querySelector("pre > code.language-yaml")?.textContent.trim()).toBe(data.trim());
        expect(root.querySelectorAll("h1, h2, hr")).toHaveLength(1);
    });
    test.for(["# Tides\n\nSome text", "https://example.com/tides", "- one\n- two"])("%j between two lines is a text", (text) => {
        expect(show(`---\n${text}\n\n---`).querySelectorAll("hr")).toHaveLength(2);
    });
    test("a text that can't be read is shown as it is, and the page is told", () => {
        const report = vi.fn();
        vi.stubGlobal("reportError", report);
        const text = `# Tides ${">".repeat(20_000)} <b>x</b>`.replace("# Tides ", "");
        const viewer = new MarkdownViewer({ text: "# Before" });
        const root = viewer.mount();
        viewer.update({ text });
        expect(root.querySelector("pre")?.textContent).toBe(text);
        expect(root.querySelector("h1, b")).toBeNull();
        expect(report).toHaveBeenCalledTimes(1);
        viewer.update({ text: "# After" });
        expect(root.textContent?.trim()).toBe("After");
        expect(new MarkdownViewer({ text: "[a](b)", resolveUrl: () => { throw new Error("no"); } }).mount().textContent).toContain("[a](b)");
        vi.unstubAllGlobals();
    });
    test("text that changes, and the look", () => {
        const viewer = new MarkdownViewer({ text: "one", compact: true });
        const root = viewer.mount();
        expect(root.hasAttribute("data-compact")).toBe(true);
        viewer.update({ text: "two", compact: false });
        expect(root.textContent!.trim()).toBe("two");
        expect(root.hasAttribute("data-compact")).toBe(false);
    });
});

describe("footnotes", () => {
    test("stand at the end, in the order in which they are mentioned", () => {
        const root = show("One[^b] and two[^a], again[^b].\n\n[^a]: First **note**\n[^b]: Second\n\n    more of it\n\nThe end");
        expect([...root.querySelectorAll("p sup")].map((mark) => mark.textContent)).toEqual(["1", "2", "1"]);
        const notes = [...root.querySelectorAll("section li")];
        expect(notes.map((note) => note.textContent!.replace(/\s+/g, " ").trim())).toEqual(["Second more of it ↩ ↩", "First note ↩"]);
        expect(root.querySelector("section")!.previousElementSibling!.textContent).toBe("The end");
    });
    test("every link has its place", () => {
        const root = show('A[^x"y] b[^x"y] c[^ї]\n\n[^x"y]: note\n[^ї]: інша');
        const links = [...root.querySelectorAll<HTMLElement>("a[href^='#']")];
        expect(links).toHaveLength(6);
        const places = [...root.querySelectorAll<HTMLElement>("[data-anchor]")].map((place) => place.dataset.anchor);
        for (const link of links) expect(places).toContain(link.getAttribute("href")!.slice(1));
    });
    test("one that doesn't exist stays text; what isn't mentioned isn't shown; notes may mention each other", () => {
        expect(html("a[^1]")).toBe("<p>a[^1]</p>");
        expect(html("a\n\n[^1]: note")).toBe("<p>a</p>");
        expect(show("a[^1]\n\n[^1]: see[^2]\n[^2]: see[^1]").querySelectorAll("section li")).toHaveLength(2);
    });
    test.for([
        ["a paragraph", "text[^1]\n[^1]: note\n[^2]: other[^1]\n\nEnd"],
        ["a paragraph of several lines", "text\nand[^1]\n   [^1]: note\n\nEnd"],
        ["a list", "- one\n- text[^1]\n[^1]: note\n\nEnd"],
        ["a quote", "> text[^1]\n[^1]: note\n\nEnd"],
    ])("directly below %s", ([, text]) => {
        const root = show(text!);
        expect([...root.querySelectorAll("section li")].map((note) => note.textContent!.trim())).toEqual(["note\u00a0↩"]);
        expect(root.textContent).not.toContain("[^");
        expect(root.querySelector("section")!.previousElementSibling!.textContent).toBe("End");
    });
    test("the brackets in the middle of a line don't end a paragraph", () => {
        expect(html("a\nb [^1]: c")).toBe("<p>a\nb [^1]: c</p>");
    });
    test("a heading right below isn't part of it", () => {
        const root = show("a[^1]\n\n[^1]: note\n# Heading");
        expect(root.querySelector("h1")?.textContent).toBe("Heading");
    });
});

describe("code", () => {
    test("is coloured, and its text stays the same", () => {
        const code = 'const a = `x${1}`; // <b> & "c"\n\n    indented';
        const root = show("```ts\n" + code + "\n```");
        expect(root.querySelector(".pk-code-keyword")?.textContent).toBe("const");
        expect(root.querySelector("code")?.textContent).toBe(code);
        expect(root.querySelector("b")).toBeNull();
    });
    test.for(["ts", "tsx", "js", "jsx", "json", "jsonc", "json5", "html", "xml", "svg", "css", "scss", "sh", "bash", "zsh", "shell", "console", "powershell", "ps1", "pwsh", "bat", "cmd", "py", "python", "rb", "rs", "go", "cs", "csharp", "c#", "cpp", "c++", "java", "kt", "sql", "yaml", "yml", "toml", "ini", "env", "diff", "patch", "dockerfile", "docker", "makefile", "md", "markdown", "graphql", "vb", "php", "vue"])("knows %s", (language) => {
        const own = vi.fn(() => undefined);
        const root = show("```" + language + "\na\n```", { highlight: own });
        expect(own).toHaveBeenCalledWith("a", language);
        expect(root.querySelector("code")!.innerHTML.endsWith("\n")).toBe(false); // it was drawn
    });
    test("without a language, or with one that isn't known, it stays as it is", () => {
        expect(show("```\nif a\n```").querySelector("pre")!.outerHTML).toBe("<pre><code>if a\n</code></pre>");
        expect(show("<pre class=x>a <code class=language-js>let</code> <code>b</code></pre>").querySelector("pre")!.textContent).toBe("a let b");
        expect(show("```nonsense\nif a\n```").querySelector("code")?.children).toHaveLength(0);
        expect(show("```constructor\nif a\n```").querySelector("code")?.children).toHaveLength(0);
    });
    test("another highlighter", () => {
        const root = show("```mine\nabc\n```\n\n```js\nlet a\n```", {
            highlight: (code, language) => (language === "mine" ? document.createTextNode(code.toUpperCase()) : undefined),
        });
        expect(root.querySelector("code")?.textContent).toBe("ABC");
        expect(root.querySelector(".pk-code-keyword")?.textContent).toBe("let");
    });
});

describe("unsafe HTML", () => {
    test.for([
        "<script>alert(1)</script>",
        "<img src=x onerror=alert(1)>",
        "<svg onload=alert(1)><script>alert(1)</script></svg>",
        "<iframe src='https://example.com'></iframe>",
        "<object data=x></object><embed src=x>",
        "<form action='https://example.com'><button>Go</button></form>",
        "<style>* { display: none }</style>",
        "<link rel=stylesheet href='https://example.com/a.css'>",
        "<base href='https://example.com/'>",
        "<meta http-equiv=refresh content='0;url=https://example.com'>",
        "<math><mtext><table><mglyph><style><!--</style><img title='--&gt;&lt;img src=1 onerror=alert(1)&gt;'>",
        "<video src='https://example.com/a.mp4' poster='https://example.com/a.png'></video>",
        "<picture><source srcset='https://example.com/a.png'></picture>",
        "<div background='https://example.com/a.png'>x</div>",
        "<my-element>x</my-element>",
        "<template><script>alert(1)</script></template>",
        "<noscript><p title='</noscript><img src=x onerror=alert(1)>'></noscript>",
    ])("%s", (text) => {
        const root = show(text);
        for (const buttons of root.querySelectorAll(".pk-markdown-buttons")) buttons.remove(); // those of the viewer
        expect(root.querySelectorAll("script, iframe, object, embed, form, button, style, link, base, meta, svg, math, video, source, my-element, template")).toHaveLength(0);
        for (const element of root.querySelectorAll("*")) {
            expect(element.getAttributeNames().filter((name) => /^on|srcset|poster|background|action/.test(name))).toEqual([]);
        }
    });

    test("classes, ids and names of the page can't be taken", () => {
        const root = show('<div class="pk-dialog" id="app">x</div><a name="top">y</a><code class="pk-button language-js">z</code>');
        expect(root.querySelector("[id], [name], .pk-dialog, .pk-button")).toBeNull();
        expect([...root.querySelectorAll<HTMLElement>("[data-anchor]")].map((place) => place.dataset.anchor)).toEqual(["app", "top"]);
        expect(root.querySelector("code")!.className).toBe("language-js");
    });
    test("styles only change the look of the text", () => {
        const style = (value: string) => show(`<p style="${value}">x</p>`).querySelector("p")!.getAttribute("style") ?? "";
        expect(style("color: red; text-align: center")).toMatch(/color: red;.*text-align: center/);
        expect(style("position: fixed; inset: 0; z-index: 9; transform: scale(9); margin: -99px; display: none")).toBe("");
        expect(style("background: url(https://example.com/a.png)")).not.toContain("url");
        expect(style("background-image: u\\72l(https://example.com/a.png); cursor: url(a.png), auto")).toBe("");
        expect(style("border-image: url(https://example.com/a.png) 1; list-style: url(a.png)")).not.toContain("url");
    });
});

describe("links", () => {
    const href = (text: string, props?: MarkdownViewerProps) => show(text, props).querySelector("a")?.getAttribute("href") ?? null;

    test("open a new window, and tell it nothing", () => {
        const link = show("[a](https://example.com)").querySelector("a")!;
        expect([link.target, link.rel]).toEqual(["_blank", "noopener noreferrer"]);
        expect(show("# A\n[a](#a)").querySelector("a")!.target).toBe("");
    });
    test.for(["https://a.b", "http://a.b", "mailto:a@example.com", "tel:1", "file:///C:/a.txt", "a/b.md", "../a.md", "/a", "?a=1", "#a", "C:/a.ts"])("may lead to %s", (url) => {
        expect(href(`[a](${url})`)).toBe(url);
    });
    test.for(["javascript:alert(1)", "JaVaScRiPt:alert(1)", "java&#115;cript:alert(1)", "java&#10;script:alert(1)", "&#1;javascript:alert(1)", "vbscript:x", "data:text/html,x", "ms-word:x", "blob:x"])("may not lead to %s", (url) => {
        expect(href(`<a href="${url}">a</a>`)).toBeNull();
    });
    test("the page changes addresses, but a script never gets through", () => {
        expect(href("[a](b.md)", { resolveUrl: (url, kind) => `my-app:${kind}/${url}` })).toBe("my-app:link/b.md");
        expect(href("[a](my-app:b)", { resolveUrl: (url) => url })).toBe("my-app:b");
        expect(href("[a](b.md)", { resolveUrl: () => undefined })).toBeNull();
        expect(href("[a](b.md)", { resolveUrl: () => " java\nscript:alert(1)" })).toBeNull();
    });
    test("without an address lead nowhere, and nobody is asked", () => {
        const resolveUrl = vi.fn((url: string) => `C:/work/${url}`);
        for (const text of ["[a]()", "[a](<>)", '<a href="">a</a>']) {
            expect(href(text)).toBeNull();
            expect(href(text, { resolveUrl })).toBeNull();
        }
        expect(href("[a](b)", { resolveUrl: () => " " })).toBeNull();
        expect(show("![A map]()", { resolveUrl }).innerHTML.trim()).toBe("<p><span>A map</span></p>");
        expect(resolveUrl).not.toHaveBeenCalled();
    });
    test("a click", () => {
        const onLink = vi.fn();
        const root = show("[a **b**](c.md) [d](#nowhere) [e](#here)\n\n# Here", { onLink });
        const scroll = vi.fn();
        root.querySelector("h1")!.scrollIntoView = scroll;
        const click = (element: Element, type = "click", button = 0) => {
            const event = new MouseEvent(type, { bubbles: true, cancelable: true, button });
            element.dispatchEvent(event);
            return event.defaultPrevented;
        };
        const [first, nowhere, here] = root.querySelectorAll("a");
        expect(click(first!.querySelector("strong")!)).toBe(true);
        expect(click(first!, "auxclick", 1)).toBe(true);
        expect(click(first!, "auxclick", 2)).toBe(false);
        click(nowhere!);
        click(here!);
        expect(onLink.mock.calls.map(([url]) => url)).toEqual(["c.md", "c.md", "#nowhere"]);
        expect(scroll.mock.calls.map(([options]) => options.block)).toEqual(["start", "nearest"]);
        expect(click(show("[a](https://example.com)").querySelector("a")!)).toBe(false);
    });
});

describe("images", () => {
    const image = (text: string, props?: MarkdownViewerProps) => show(text, props).querySelector("img")?.getAttribute("src") ?? null;

    test.for(["https://example.com/a.png", "a.png", "/a.png", "data:image/png;base64,AAAA"])("may come from %s", (url) => {
        expect(image(`![a](${url})`)).toBe(url);
    });
    test.for(["file:///C:/a.png", "file://server/share/a.png", "C:/a.png", "data:text/html,x", "javascript:x", "my-app:a.png", ""])("may not come from %s", (url) => {
        expect(image(`![a](${url})`)).toBeNull();
    });
    test("the page decides", () => {
        expect(image("![a](a.png)", { resolveUrl: (url) => `file:///C:/${url}` })).toBe("file:///C:/a.png");
        expect(html("![A map](https://example.com/a.png)", { resolveUrl: (url, kind) => (kind === "link" ? url : undefined) })).toBe(
            '<p><a href="https://example.com/a.png" target="_blank" rel="noopener noreferrer">A map</a></p>',
        );
        expect(html("[![A map](https://example.com/a.png)](b.md)", { resolveUrl: (url, kind) => (kind === "link" ? url : undefined) })).toContain("<span>A map</span></a>");
    });
});

describe("headings", () => {
    const text = "# What’s new?\n\n## Rules\n\n## Rules\n\n## rtb.rul.2\n\n## Крок 2\n\n<h2 id='own'>x</h2>";

    test("have the names that GitHub gives them", () => {
        const names = [...show(text).querySelectorAll<HTMLElement>("h1, h2")].map((heading) => heading.dataset.anchor);
        expect(names).toEqual(["whats-new", "rules", "rules-1", "rtbrul2", "крок-2", "own"]);
    });
    test.for([
        ["whats-new", 0],
        ["#rules-1", 2],
        ["Rules", 1],
        ["rtb.rul.2", 3],
        ["%D0%BA%D1%80%D0%BE%D0%BA-2", 4],
        ["own", 5],
        ["100%", undefined],
        ["", undefined],
    ] as const)("scrolls to %s", ([name, index]) => {
        const viewer = new MarkdownViewer({ text });
        const headings = [...viewer.mount().querySelectorAll<HTMLElement>("h1, h2")];
        const scrolled: number[] = [];
        // Twice: to the top of what is around the text, and then into view for the page outside.
        headings.forEach((heading, at) => (heading.scrollIntoView = (options) => void (typeof options === "object" && options.block === "start" && scrolled.push(at))));
        expect(viewer.scrollToAnchor(name)).toBe(index !== undefined);
        expect(scrolled).toEqual(index === undefined ? [] : [index]);
    });
    /** The text of the heading to which it scrolls. */
    const goTo = (text: string, name: string) => {
        const viewer = new MarkdownViewer({ text });
        const root = viewer.mount();
        let found: string | null = null;
        for (const place of root.querySelectorAll<HTMLElement>("[data-anchor]")) place.scrollIntoView = () => void (found = place.textContent || place.dataset.anchor!);
        viewer.scrollToAnchor(name);
        return found;
    };
    test.for([
        ["-features", "🚀 Features"],
        ["#-features-1", "🚀 Features!"],
        ["usage-", "Usage 🎉"],
        ["re\u0301sume\u0301", "Résumé"],
        ["r%C3%A9sum%C3%A9-1", "Re\u0301sume\u0301"],
        ["-", null],
        ["#🚀", null],
    ])("%s finds %s", ([name, heading]) => {
        expect(goTo("# 🎉\n\n# 🚀 Features\n\n# 🚀 Features!\n\n# Usage 🎉\n\n# Résumé\n\n# Re\u0301sume\u0301", name!)).toBe(heading);
    });
    test.for(["links", "images", "title", "body", "location", "method", "name", "ok"])("the author may call a place %s", (name) => {
        expect(goTo(`<a name="${name}"></a>\n\nText`, name)).toBe(name);
        expect(goTo(`<b id="${name}">x</b>`, name)).toBe("x");
    });
    test("one in a closed section is opened, one in the line that is always seen isn't", () => {
        const viewer = new MarkdownViewer({
            text: "<details><summary>A</summary><details><summary><h2>In the line</h2></summary>\n\n## Inside\n\n</details></details>\n\n<details><summary>Other</summary>x</details>",
        });
        const root = viewer.mount();
        const open = () => [...root.querySelectorAll("details")].map((details) => details.open);
        for (const heading of root.querySelectorAll("h2")) heading.scrollIntoView = () => {};
        viewer.scrollToAnchor("in-the-line");
        expect(open()).toEqual([true, false, false]);
        viewer.scrollToAnchor("inside");
        expect(open()).toEqual([true, true, false]);
    });
});

describe("buttons", () => {
    const buttons = (root: Element) => [...root.querySelectorAll<HTMLButtonElement>(".pk-markdown-buttons button")];
    const settle = () => new Promise((resolve) => setTimeout(resolve));
    const all = "```ts\nlet a = 1;\n```\n\n| a |\n|---|\n| 1 |\n\n![A map](a.png) [![In a link](b.png)](c.md)\n\n```own\nx\n```";

    test("each block says what it is", () => {
        const asked: MarkdownBlock[] = [];
        const own = document.createElement("i");
        const root = show(all, { blocks: { own: () => own }, blockButtons: (block) => void asked.push(block) });
        expect(asked.map(({ kind, text, language }) => [kind, text, language])).toEqual([
            ["table", "a\n1\n", undefined],
            ["image", "a.png", undefined],
            ["code", "let a = 1;", "ts"],
            ["own", "x", "own"],
        ]);
        expect(asked.map(({ element }) => element)).toEqual([root.querySelector("table"), root.querySelector("img"), root.querySelector("pre"), own]);
        expect(buttons(root).map((button) => button.title)).toEqual(Array(4).fill("Copy"));
        expect(buttons(root).map((button) => button.dataset.name)).toEqual(Array(4).fill("copy"));
    });
    test("those of the page come behind, and get the event", async () => {
        const opened: unknown[] = [];
        const picture = document.createElement("b");
        const root = show("```ts\na\n```\n\n```js\nb\n```", {
            blockButtons: ({ language, text }) =>
                language === "ts" ? [{ icon: "new-window", title: "Open", onClick: ({ currentTarget }) => void opened.push(text, currentTarget) }, { icon: picture, title: "More", onClick: () => {} }] : [],
        });
        expect(buttons(root).map((button) => button.getAttribute("aria-label"))).toEqual(["Copy", "Open", "More", "Copy"]);
        buttons(root)[1]!.click();
        await settle();
        expect(opened).toEqual(["a", buttons(root)[1]]);
        expect(buttons(root)[1]!.title).toBe("Open"); // only a copy is answered
        expect(picture.parentElement).toBe(buttons(root)[2]);
    });
    test("a copy says that it has worked, for a moment", async () => {
        vi.useFakeTimers();
        const onCopy = vi.fn();
        const [button] = buttons(show("```ts\nlet a;\n```", { onCopy }));
        button!.click();
        await vi.advanceTimersByTimeAsync(100);
        expect(onCopy.mock.calls[0]![0].text).toBe("let a;");
        expect(button!.title).toBe("Copied");
        await vi.advanceTimersByTimeAsync(2000);
        expect(button!.title).toBe("Copy");
        vi.useRealTimers();
    });
    test("what fails says so, and is reported", async () => {
        const report = vi.fn();
        vi.stubGlobal("reportError", report);
        const fail = async () => Promise.reject(new Error("no"));
        const [copy, other] = buttons(show("```\na\n```", { onCopy: fail, blockButtons: () => [{ icon: "edit", title: "Edit", onClick: fail }] }));
        copy!.click();
        other!.click();
        await settle();
        expect([copy!.title, other!.title]).toEqual([markdownTexts.notCopied, markdownTexts.failed]);
        expect(report).toHaveBeenCalledTimes(2);
        vi.unstubAllGlobals();
    });
    test("a button has the name that the page gives it", () => {
        const [copy, other] = buttons(show("```\na\n```", { blockButtons: () => [{ icon: "edit", title: "Edit", name: "edit-code", onClick: () => {} }] }));
        expect([copy!.dataset.name, other!.dataset.name]).toEqual(["copy", "edit-code"]);
    });
    test("onCopy can change without a new drawing, the buttons can't", () => {
        const viewer = new MarkdownViewer({ text: "```\na\n```" });
        const pre = viewer.mount().querySelector("pre");
        const onCopy = vi.fn();
        viewer.update({ onCopy, compact: true, onLink: () => {} });
        expect(viewer.root.querySelector("pre")).toBe(pre);
        buttons(viewer.root)[0]!.click();
        expect(onCopy).toHaveBeenCalledOnce();
        viewer.update({ blockButtons: () => [{ icon: "edit", title: "Edit", onClick: () => {} }] });
        expect(buttons(viewer.root)).toHaveLength(2);
    });
    test("the box of an image takes over its place and its part of the width", () => {
        const box = (text: string) => show(text).querySelector<HTMLElement>(".pk-markdown-image")!;
        expect(box('<img src="a.png" width="50%">').style.width).toBe("50%");
        expect(box('<img src="a.png" align="right">').style.float).toBe("right");
        expect(box('<img src="a.png" style="float: left; max-width: 30%">').style.cssText).toBe("float: left; max-width: 30%;");
        expect(box('<img src="a.png" width="50">').style.cssText).toBe("");
    });
});

describe("own blocks", () => {
    const view = (log: string[], name: string) => {
        const root = document.createElement("section");
        return { root, mount: () => log.push(`${name} mounted ${root.isConnected}`), dispose: () => log.push(`${name} ended`) };
    };

    test("an element, by the language in any case", () => {
        const root = show("```Chart\na <b>\n```", {
            blocks: { chart: (code) => Object.assign(document.createElement("figure"), { textContent: code }) },
        });
        expect(root.querySelector("[data-block=chart] > figure")!.textContent).toBe("a <b>");
        expect(root.querySelector("pre")).toBeNull();
    });
    test("a view lives as long as its text", () => {
        const log: string[] = [];
        const viewer = new MarkdownViewer({ text: "```a\n1\n```\n\n```a\n2\n```", blocks: { a: (code) => view(log, code) } });
        document.body.append(viewer.root);
        viewer.mount();
        expect(log).toEqual(["1 mounted true", "2 mounted true"]);
        viewer.update({ text: "```a\n3\n```" });
        expect(log.slice(2)).toEqual(["1 ended", "2 ended", "3 mounted true"]);
        viewer.dispose();
        expect(log.slice(5)).toEqual(["3 ended"]);
    });
    test("without a result, or with an error, it stays code", () => {
        const report = vi.fn();
        vi.stubGlobal("reportError", report);
        const root = show("```a\n1\n```\n\n```js\nlet b\n```\n\n```constructor\n1\n```", {
            blocks: {
                a: () => undefined,
                js: () => {
                    throw new Error("broken");
                },
            },
        });
        expect(root.querySelectorAll("pre")).toHaveLength(3);
        expect(root.querySelector(".pk-code-keyword")!.textContent).toBe("let");
        expect(report).toHaveBeenCalledOnce();
        vi.unstubAllGlobals();
    });
    test("their links are their own", () => {
        const onLink = vi.fn();
        const link = Object.assign(document.createElement("a"), { href: "#x" });
        show("```a\n1\n```", { onLink, blocks: { a: () => link } });
        link.click();
        expect(onLink).not.toHaveBeenCalled();
    });
});

describe("tables to copy", () => {
    const block = (text: string) => {
        let found: MarkdownBlock | undefined;
        show(text, { blockButtons: (one) => void (one.kind === "table" && (found = one)) });
        return found!;
    };
    const cell = (text: string) => block(`| a |\n|---|\n| ${text} |`).markdown!.split("\n")[2]!.slice(2, -2).trim();

    test("as Markdown", () => {
        expect(block("| Station | Level | State |\n|:--|--:|:-:|\n| North pier | 4.2 | on |\n| x | |").markdown).toBe(
            ["| Station    | Level | State |", "| :--------- | ----: | :---: |", "| North pier | 4.2   | on    |", "| x          |       |       |"].join("\n"),
        );
    });
    test.for(["**bold** and *thin*", "~~old~~", "`code`", "``a ` b``", "[a link](b.md)", "[a](<b c.md>)", "https://example.com/a", "![map](a.png)", "a \\| b", "`a \\| b`", "one<br>two", "a\\*b\\*", "snake_case", "C:\\work", "2 \\* 3", "\\<b>", "&amp;lt;"])("keeps %s", (text) => {
        const again = cell(text);
        expect(cell(again)).toBe(again);
        const shown = (one: string) => show(`| a |\n|---|\n| ${one} |`).querySelector("td")!.innerHTML;
        expect(shown(again)).toBe(shown(text));
    });
    test("with tabs, to be pasted into Excel or the grid", () => {
        const { text } = block('| a, b | "c" |\n|---|---|\n| **x** | one<br>two |\n| | 5" pipe |');
        expect(text).toBe('a, b\t"""c"""\nx\tone two\n\t"5"" pipe"\n');
        expect(parseCsv(text, { delimiter: "\t" })).toEqual([["a, b", '"c"'], ["x", "one two"], ["", '5" pipe']]);
    });
    test("as CSV", () => {
        expect(block('| a, b | "c" |\n|---|---|\n| **x** | one<br>two |').csv).toBe('"a, b","""c"""\nx,one two\n');
    });
    test("cells over several rows and columns; no header", () => {
        const { csv, markdown } = block("<table><tr><td rowspan=2>1</td><td colspan=2>2</td></tr><tr><td>3</td><td><p>4</p><p>5</p></td></tr></table>");
        expect(csv).toBe("1,2,\n,3,4 5\n");
        expect(markdown!.split("\n").map((line) => line.replace(/ +/g, " "))).toEqual(["| | | |", "| --- | --- | --- |", "| 1 | 2 | |", "| | 3 | 4 5 |"]);
        expect(block("<table></table>")).toMatchObject({ csv: "", text: "", markdown: "" });
    });
    test("as HTML, without what only this page knows", () => {
        const { html } = block("| a | b |\n|--:|---|\n| [x](https://example.com) | `<i>` |");
        expect(html).toMatch(/^<table style="border-collapse:collapse">\s*<thead>\s*<tr>\s*<th style="border:1px solid #999;[^"]*;text-align:right">a<\/th>/);
        expect(html).toContain('<a href="https://example.com">x</a>');
        expect(html).toContain("&lt;i&gt;");
        expect(html).not.toMatch(/class|target|data-/);
    });
});

// @vitest-environment jsdom
// jsdom and not happy-dom: DOMPurify needs a page that reads HTML exactly as a browser does.
import { afterEach, describe, expect, test, vi } from "vitest";
import { MarkdownViewer, type MarkdownViewerProps } from "./index.js";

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
        expect(html("```\nif a\n```")).toBe("<pre><code>if a\n</code></pre>");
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
        expect(scroll).toHaveBeenCalledOnce();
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
        headings.forEach((heading, at) => (heading.scrollIntoView = () => void scrolled.push(at)));
        expect(viewer.scrollToAnchor(name)).toBe(index !== undefined);
        expect(scrolled).toEqual(index === undefined ? [] : [index]);
    });
});

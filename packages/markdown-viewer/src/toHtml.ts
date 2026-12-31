import { Marked, type Token, type TokenizerAndRendererExtension, type Tokens } from "marked";
import { markdownTexts } from "./texts.js";

interface Footnote {
    tokens: Token[];
    /** Its place among the footnotes, by the first mention; 0 before that. */
    number: number;
    mentions: number;
}

const DEFINITION = /^ {0,3}\[\^([^\]\s]+)\]:[ \t]*/;
const OWN_BLOCK = /^ {0,3}(?:#{1,6}[ \t]|[-*+][ \t]|\d+[.)][ \t]|>|```|~~~|\||<|\[\^[^\]\s]+\]:)/;
/** Data at the beginning: the first line that isn't empty and no comment has a key, such as `title:` or `"title":`. Else it is a text between two lines. */
const FRONT_MATTER = /^---[ \t]*\r?\n((?:[ \t]*(?:#.*)?\r?\n)*(?:[\p{L}\p{N}_][\p{L}\p{M}\p{N}_.-]*|"[^"\r\n]+"|'[^'\r\n]+')[ \t]*:(?!\/\/)[\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?=\r?\n|$)/u;

/** The footnotes of the text that is read at the moment. */
let footnotes = new Map<string, Footnote>();
let mentioned: string[] = [];

/** `[^1]: What it says`, also over several lines. */
const definition: TokenizerAndRendererExtension = {
    name: "footnote",
    level: "block",
    // Asked for each paragraph with all that follows, so it looks no further than the empty line at its end.
    start: (src) => {
        const [paragraph] = src.split(/\n[ \t]*\n/, 1);
        const at = paragraph!.search(/\n {0,3}\[\^[^\]\s]+\]:/);
        return at < 0 ? undefined : at;
    },
    tokenizer(src) {
        const start = DEFINITION.exec(src);
        if (!start) return undefined;
        const lines = src.split("\n");
        const own = [lines[0]!.slice(start[0].length)];
        for (let next = 1; next < lines.length; next++) {
            const line = lines[next]!;
            const isIndented = /^(?: {2,}|\t)\s*\S/.test(line);
            const isAfterEmpty = !own.at(-1)!.trim() && own.length > 1;
            if (line.trim() && !isIndented && (isAfterEmpty || OWN_BLOCK.test(line))) break;
            own.push(line.replace(/^(?: {1,4}|\t)/, ""));
        }
        while (own.length > 1 && !own.at(-1)!.trim()) own.pop();
        const token = { type: "footnote", raw: lines.slice(0, own.length).join("\n"), tokens: [] as Token[] };
        this.lexer.blockTokens(own.join("\n"), token.tokens);
        const [, name] = start;
        if (!footnotes.has(name!)) footnotes.set(name!, { tokens: token.tokens, number: 0, mentions: 0 });
        return token;
    },
    renderer: () => "",
};

/** `[^1]` in a text. */
const mention: TokenizerAndRendererExtension = {
    name: "footnoteMention",
    level: "inline",
    start: (src) => {
        const at = src.indexOf("[^");
        return at < 0 ? undefined : at;
    },
    tokenizer(src) {
        const [raw, name] = /^\[\^([^\]\s]+)\]/.exec(src) ?? [];
        return raw && footnotes.has(name!) ? { type: "footnoteMention", raw, name } : undefined;
    },
    renderer: ({ name }: Tokens.Generic) => {
        const footnote = footnotes.get(name)!;
        if (!footnote.number) footnote.number = mentioned.push(name);
        const place = ++footnote.mentions;
        return `<sup><a href="#fn-${anchor(name)}" id="${mentionAnchor(name, place)}">${footnote.number}</a></sup>`;
    },
};

/** The class of a code whose last ``` hasn't come yet: the text is still being written. `clean.ts` makes an attribute of it. */
export const ARRIVING = "pk-arriving";

function isArriving(raw: string): boolean {
    const [, fence] = /^ {0,3}(`{3,}|~{3,})/.exec(raw) ?? [];
    return fence !== undefined && !new RegExp(`\\n {0,3}${fence[0]}{${fence.length},}[ \\t]*\\n*$`).test(raw);
}

const marked = new Marked({
    gfm: true,
    extensions: [definition, mention],
    renderer: {
        code({ raw, text, lang }) {
            const [language] = lang?.match(/^\S+/) ?? [];
            if (!language || !isArriving(raw)) return false; // as always
            return `<pre><code class="language-${attribute(language)} ${ARRIVING}">${attribute(text)}\n</code></pre>`;
        },
    },
});

/** Markdown to HTML. What comes out isn't safe yet: the text may have any HTML in it. */
export function toHtml(text: string): string {
    footnotes = new Map();
    mentioned = [];
    const html = marked.parser(marked.lexer(showFrontMatter(text.replace(/^\ufeff/, ""))));
    return html + footnoteList();
}

/** The data at the beginning of a file, as a block of code. Without this its last line would make a heading of it. */
function showFrontMatter(text: string): string {
    return text.replace(FRONT_MATTER, (_, data: string) => `~~~~~~~~yaml\n${data}\n~~~~~~~~`);
}

function footnoteList(): string {
    const items: string[] = [];
    // A footnote may mention another one, so the list gets longer on the way.
    for (let index = 0; index < mentioned.length; index++) {
        const name = mentioned[index]!;
        const footnote = footnotes.get(name)!;
        items.push(marked.parser(footnote.tokens));
    }
    if (!items.length) return "";
    const list = items.map((html, index) => {
        const name = mentioned[index]!;
        const back = Array.from({ length: footnotes.get(name)!.mentions }, (_, place) => `&nbsp;<a href="#${mentionAnchor(name, place + 1)}" title="${attribute(markdownTexts.backToText)}">↩</a>`).join("");
        const end = html.lastIndexOf("</p>");
        const isText = end >= 0 && !html.slice(end + 4).trim();
        return `<li id="fn-${anchor(name)}">${isText ? html.slice(0, end) + back + html.slice(end) : `${html}<p>${back}</p>`}</li>`;
    });
    return `<section><ol>${list.join("")}</ol></section>`;
}

const attribute = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const anchor = (name: string) => encodeURIComponent(name);
const mentionAnchor = (name: string, place: number) => `fnref-${anchor(name)}${place > 1 ? `-${place}` : ""}`;

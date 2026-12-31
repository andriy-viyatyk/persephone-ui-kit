import createDOMPurify, { type DOMPurify } from "dompurify";
import { ARRIVING } from "./toHtml.js";

export type UrlKind = "link" | "image";

/** Gives the address for one that is in the text, or `undefined` to leave it out. What it returns is used without another check, except that a link never runs a script. */
export type ResolveUrl = (url: string, kind: UrlKind) => string | undefined;

const TAGS = `a abbr b bdi bdo blockquote br caption center cite code col colgroup dd del details dfn div dl dt em figcaption figure
    h1 h2 h3 h4 h5 h6 hr i img input ins kbd li mark ol p pre q rp rt ruby s samp section small span strike strong sub summary sup
    table tbody td tfoot th thead time tr tt u ul var wbr`.split(/\s+/);
/** No `srcset`, `poster` and the like: an address is only in `href` and `src`, where it is checked. */
const ATTRIBUTES = `align alt checked class colspan datetime dir disabled height href id lang name open reversed rowspan scope span
    src start style title type valign value width`.split(/\s+/);

/** What a style in the text may change: nothing that puts an element somewhere else on the page, or that loads something. */
const STYLES =
    /^(?:color|background-color|text-(?:align|decoration|transform|indent)(?:-.+)?|font-(?:weight|style|size|family)|(?:max-)?(?:width|height)|vertical-align|white-space(?:-collapse)?|text-wrap(?:-mode)?|padding-.+|border-(?!image).+|float|list-style-type)$/;

const LINK_SCHEMES = ["http", "https", "mailto", "tel", "file"];
/** These run, or show, what is in the address itself. */
const DANGEROUS_SCHEMES = ["javascript", "vbscript", "data"];

let purify: DOMPurify | undefined;

/** Only what is harmless, in a document of its own in which nothing is loaded yet. */
export function clean(html: string, resolveUrl: ResolveUrl | undefined): DocumentFragment {
    purify ??= createDOMPurify(window); // one of our own, so that hooks and settings of the page don't change it
    if (!purify.isSupported) throw new Error("The Markdown viewer needs a browser: without one its text can't be made safe.");
    const content = purify.sanitize(html, {
        ALLOWED_TAGS: TAGS,
        ALLOWED_ATTR: ATTRIBUTES,
        ALLOW_DATA_ATTR: false,
        ALLOW_ARIA_ATTR: false,
        SANITIZE_DOM: false, // it would drop ids such as "links"; none of them gets into the page, see `cleanNames`
        ALLOWED_URI_REGEXP: /^(?!(?:java|vb)script:)/i, // the rest is decided below
        RETURN_DOM_FRAGMENT: true,
    });
    if (!content) return document.createDocumentFragment(); // there was nothing in it
    for (const element of content.querySelectorAll<HTMLElement>("*")) {
        cleanNames(element);
        if (element.hasAttribute("style")) cleanStyle(element);
        if (element.localName === "a") cleanLink(element as HTMLAnchorElement, resolveUrl);
        else if (element.localName === "img") cleanImage(element as HTMLImageElement, resolveUrl);
        else if (element.localName === "input") cleanInput(element as HTMLInputElement);
        else element.removeAttribute("href");
    }
    return content;
}

/**
 * A text can't dress up as a part of the page, so it has no classes but the language of a code. And its ids aren't ids of the
 * page: two messages with the same heading would be in each other's way. They are places that a link in the text leads to.
 */
function cleanNames(element: HTMLElement): void {
    const language = element.localName === "code" && /(?:^|\s)(language-\S+)/.exec(element.className)?.[1];
    const isArriving = language && element.classList.contains(ARRIVING);
    element.removeAttribute("class");
    if (language) element.className = language;
    if (isArriving) element.dataset.arriving = "";
    const name = element.id || (element.localName === "a" && element.getAttribute("name"));
    element.removeAttribute("id");
    element.removeAttribute("name");
    if (name) element.dataset.anchor = name;
}

function cleanStyle(element: HTMLElement): void {
    const { style } = element;
    const kept = Array.from(style, (name) => [name, style.getPropertyValue(name)] as const).filter(([name]) => STYLES.test(name));
    element.removeAttribute("style");
    for (const [name, value] of kept) style.setProperty(name, value);
}

function cleanLink(link: HTMLAnchorElement, resolveUrl: ResolveUrl | undefined): void {
    const written = link.getAttribute("href");
    link.removeAttribute("href");
    if (!written?.trim()) return; // `[text]()`, not finished yet: it would lead to the page itself
    const isPlace = written.startsWith("#");
    const url = isPlace || !resolveUrl ? written : resolveUrl(written, "link");
    if (!url?.trim() || !isLink(url, resolveUrl !== undefined)) return;
    link.setAttribute("href", url);
    if (isPlace) return;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
}

function cleanImage(image: HTMLImageElement, resolveUrl: ResolveUrl | undefined): void {
    const written = image.getAttribute("src") ?? "";
    const url = resolveUrl && written.trim() ? resolveUrl(written, "image") : written;
    if (url && (resolveUrl || isImage(url))) {
        image.setAttribute("src", url);
        image.referrerPolicy = "no-referrer";
        return;
    }
    // What isn't loaded is still said, and the user can open it.
    const { ownerDocument } = image;
    const isWeb = /^https?$/.test(schemeOf(written) ?? "") && !image.closest("a");
    const instead = ownerDocument.createElement(isWeb ? "a" : "span") as HTMLElement;
    instead.textContent = image.alt || (isWeb ? written : "");
    if (isWeb) {
        instead.setAttribute("href", written);
        cleanLink(instead as HTMLAnchorElement, resolveUrl);
    }
    image.replaceWith(instead);
}

/** Only the boxes of a list of tasks. */
function cleanInput(input: HTMLInputElement): void {
    if (input.type !== "checkbox") return input.remove();
    input.className = "pk-checkbox";
    input.disabled = true;
}

/** As a browser reads it, which ignores spaces and control characters. */
function schemeOf(url: string): string | undefined {
    return /^([a-z][a-z\d+.-]*):/i.exec(url.replace(/[\0- ]/g, ""))?.[1]!.toLowerCase();
}

/** `isResolved`: it comes from the page, which may have schemes of its own. */
function isLink(url: string, isResolved: boolean): boolean {
    const scheme = schemeOf(url);
    if (!scheme || scheme.length === 1) return true; // a path, also C:\work
    return isResolved ? !DANGEROUS_SCHEMES.includes(scheme) : LINK_SCHEMES.includes(scheme);
}

/** From the web, from the page's own place, or in the text itself. Never from a disk or a network share. */
function isImage(url: string): boolean {
    if (/^data:/i.test(url)) return /^data:image\//i.test(url);
    let address: URL;
    let page: URL;
    try {
        page = new URL(document.baseURI);
        address = new URL(url, page);
    } catch {
        return false;
    }
    if (["http:", "https:", "blob:"].includes(address.protocol)) return true;
    return address.protocol === page.protocol && address.host === page.host;
}

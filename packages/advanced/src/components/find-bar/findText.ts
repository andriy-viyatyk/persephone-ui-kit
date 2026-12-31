/** Where a text was found. It may begin in one text node and end in another: "the **low** water". */
export interface Found {
    startContainer: Text;
    startOffset: number;
    endContainer: Text;
    endOffset: number;
}

/** Aren't read, or have no text of the page: a minimap is a copy with `aria-hidden`. */
const SKIPPED = `script, style, noscript, template, textarea, select, datalist, [aria-hidden="true"], .pk-find-bar, svg :is(title, desc, metadata)`;
/** Between two paragraphs. No text has it, and it isn't a space, so nothing is found across it. */
const EDGE = "\uE000";

/** Finds a text in what an element shows, in capital or small letters, and with any space between its words. */
export function findText(root: Element, text: string): Found[] {
    const words = text.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const nodes: Text[] = [];
    /** Where each of them begins in `all` */
    const starts: number[] = [];
    let all = "";
    const read = (element: Element) => {
        for (const child of element.childNodes) {
            if (child.nodeType === Node.TEXT_NODE) {
                nodes.push(child as Text);
                starts.push(all.length);
                all += (child as Text).data;
            } else if (child.nodeType === Node.ELEMENT_NODE) enter(child as Element);
        }
    };
    const enter = (element: Element) => {
        if (element.localName === "br") all += "\n";
        if (element.matches(SKIPPED)) return;
        const { display, visibility } = getComputedStyle(element);
        if (display === "none" || visibility === "hidden") return;
        const isInLine = display === "inline" || display === "contents" || display.startsWith("ruby");
        if (!isInLine) all += EDGE;
        read(element);
        if (!isInLine) all += EDGE;
    };
    read(root);

    const pattern = new RegExp(words.map((word) => word.replace(/[\^$\\.*+?()[\]{}|/]/g, "\\$&")).join("\\s+"), "giu");
    const found: Found[] = [];
    let node = 0;
    // What is found begins and ends with a letter of a text node, never with something put in between.
    const nodeAt = (place: number) => {
        while (node + 1 < nodes.length && starts[node + 1]! <= place) node++;
        return node;
    };
    for (const { index, 0: match } of all.matchAll(pattern)) {
        const first = nodeAt(index);
        const last = nodeAt(index + match.length - 1);
        found.push({
            startContainer: nodes[first]!,
            startOffset: index - starts[first]!,
            endContainer: nodes[last]!,
            endOffset: index + match.length - starts[last]!,
        });
    }
    return found;
}

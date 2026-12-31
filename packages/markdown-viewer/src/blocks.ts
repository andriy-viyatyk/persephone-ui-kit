import { tableToCsv, tableToHtml, tableToMarkdown } from "./table.js";

/** A part of the text that has buttons: a code, a table, an image, or a block that the page draws itself. */
export interface MarkdownBlock {
    kind: "code" | "table" | "image" | "own";
    /** What is shown: the `<pre>`, `<table>` or `<img>`, or what the page has made. */
    element: Element;
    /** The code, also of an own block; the table with tabs between its cells, for Excel or a grid; the address of the image. */
    text: string;
    /** Of a code: what is written behind its ```, if there is something. */
    language?: string | undefined;
    /** Of a table: with commas, for a file. */
    csv?: string;
    /** Of a table: with lines around the cells, for Word, Teams or a mail. */
    html?: string;
    /** Of a table: for an editor. */
    markdown?: string;
    /** Of an image. Fails when its server doesn't allow to read it. */
    toPng?: () => Promise<Blob>;
}

export function tableBlock(element: HTMLTableElement): MarkdownBlock {
    return {
        kind: "table",
        element,
        // Made when they are needed: most tables are never copied.
        get text() {
            return tableToCsv(element, "\t"); // Excel and the grid don't divide a pasted text at commas
        },
        get csv() {
            return tableToCsv(element, ",");
        },
        get html() {
            return tableToHtml(element);
        },
        get markdown() {
            return tableToMarkdown(element);
        },
    };
}

export function imageBlock(element: HTMLImageElement): MarkdownBlock {
    return { kind: "image", element, text: element.getAttribute("src") ?? "", toPng: () => imageToPng(element) };
}

async function imageToPng(image: HTMLImageElement): Promise<Blob> {
    try {
        return await draw(image, image.naturalWidth || image.width, image.naturalHeight || image.height);
    } catch {
        // An image of another server is shown, but not read. Some servers allow it when they are asked for it that way.
        const answer = await fetch(image.currentSrc || image.src, { credentials: "omit", referrerPolicy: "no-referrer" });
        const picture = await createImageBitmap(await answer.blob());
        return draw(picture, picture.width, picture.height);
    }
}

async function draw(picture: CanvasImageSource, width: number, height: number): Promise<Blob> {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")!.drawImage(picture, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("The image can't be made a PNG.");
    return blob;
}

/** Puts a block into the clipboard: an image as a picture, a table as text and as HTML, everything else as text. */
export async function copyBlock({ text, html, toPng }: MarkdownBlock): Promise<void> {
    // The promise is given on, because the browser only allows to copy right after a click.
    if (toPng) return navigator.clipboard.write([new ClipboardItem({ "image/png": toPng() })]);
    try {
        if (html === undefined) return await navigator.clipboard.writeText(text);
        const part = (value: string, type: string) => new Blob([value], { type });
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": part(text, "text/plain"), "text/html": part(html, "text/html") })]);
    } catch (error) {
        // A frame may not be allowed to do that; the old way always works after a click.
        if (!copyByCommand(text, html)) throw error;
    }
}

function copyByCommand(text: string, html: string | undefined): boolean {
    let isCopied = false;
    const onCopy = (event: ClipboardEvent) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        event.clipboardData?.setData("text/plain", text);
        if (html !== undefined) event.clipboardData?.setData("text/html", html);
        isCopied = true;
    };
    window.addEventListener("copy", onCopy, true);
    try {
        document.execCommand("copy");
    } finally {
        window.removeEventListener("copy", onCopy, true);
    }
    return isCopied;
}

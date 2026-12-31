/** The cells of a table as rows of the same length. A cell over several columns or rows stands in its first place, the others are empty. */
function cellsOf(table: HTMLTableElement): (HTMLTableCellElement | undefined)[][] {
    const rows = [...table.rows];
    const grid: (HTMLTableCellElement | undefined)[][] = rows.map(() => []);
    rows.forEach((row, top) => {
        let left = 0;
        for (const cell of row.cells) {
            while (left in grid[top]!) left++;
            const bottom = Math.min(rows.length, top + Math.max(1, cell.rowSpan));
            const right = left + Math.min(100, cell.colSpan);
            for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) grid[y]![x] = y === top && x === left ? cell : undefined;
            left = right;
        }
    });
    const width = Math.max(0, ...grid.map((row) => row.length));
    return grid.map((row) => Array.from({ length: width }, (_, x) => row[x]));
}

/** For a spreadsheet or a grid. Each cell is one line of plain text. */
export function tableToCsv(table: HTMLTableElement): string {
    const value = (text: string) => (/[",]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text);
    return cellsOf(table)
        .map((row) => row.map((cell) => value(cell ? inLine(plain(cell)) : "")).join(","))
        .join("\r\n");
}

/** Wider columns aren't filled up with spaces, so that one long text doesn't make every line long. */
const MAX_FILLED = 40;

export function tableToMarkdown(table: HTMLTableElement): string {
    const cells = cellsOf(table);
    if (!cells[0]?.length) return "";
    // Markdown has no table without a header.
    if (!cells[0].some((cell) => cell?.localName === "th")) cells.unshift(cells[0].map(() => undefined));
    const rows = cells.map((row) => row.map((cell) => (cell ? inLine(markdown(cell)).replaceAll("|", "\\|") : "")));
    const widths = rows[0]!.map((_, x) => Math.min(MAX_FILLED, Math.max(3, ...rows.map((row) => row[x]!.length))));
    const lines = widths.map((width, x) => {
        const align = alignOf(cells.map((row) => row[x]).find((cell) => cell));
        const isLeft = align === "left" || align === "center";
        const isRight = align === "right" || align === "center";
        return `${isLeft ? ":" : "-"}${"-".repeat(width - 2)}${isRight ? ":" : "-"}`;
    });
    const line = (row: string[]) => `| ${row.map((text, x) => text.padEnd(widths[x]!)).join(" | ")} |`;
    return [line(rows[0]!), line(lines), ...rows.slice(1).map(line)].join("\n");
}

const CELL_STYLE = "border:1px solid #999;padding:4px 8px;vertical-align:top";

/** For Excel, Word or a mail. They don't know the styles of the page, so the lines are written into it. */
export function tableToHtml(table: HTMLTableElement): string {
    const copy = table.cloneNode(true) as HTMLTableElement;
    for (const buttons of copy.querySelectorAll(".pk-markdown-buttons")) buttons.remove();
    for (const element of copy.querySelectorAll<HTMLElement>("*")) {
        const align = alignOf(element);
        for (const name of element.getAttributeNames()) {
            if (!["href", "src", "alt", "colspan", "rowspan"].includes(name)) element.removeAttribute(name);
        }
        if (element.matches("th, td")) element.setAttribute("style", CELL_STYLE + (align ? `;text-align:${align}` : ""));
    }
    for (const name of copy.getAttributeNames()) copy.removeAttribute(name);
    copy.setAttribute("style", "border-collapse:collapse");
    return copy.outerHTML;
}

function alignOf(cell: HTMLElement | undefined): string | undefined {
    const align = (cell?.style.textAlign || cell?.getAttribute("align"))?.toLowerCase();
    return align && ["left", "right", "center"].includes(align) ? align : undefined;
}

const inLine = (text: string) => text.replace(/\s+/g, " ").trim();
const BLOCKS = "p, div, li, dt, dd, pre, blockquote, tr, td, th, h1, h2, h3, h4, h5, h6";

/** Like `textContent`, but words of two lines or paragraphs don't grow together. */
function plain(node: Node): string {
    if (!(node instanceof Element)) return node.textContent ?? "";
    if (node.localName === "br") return " ";
    const text = Array.from(node.childNodes, plain).join("");
    return node.matches(BLOCKS) ? ` ${text} ` : text;
}

const MARKS: Record<string, string> = { strong: "**", b: "**", em: "*", i: "*", del: "~~", s: "~~", strike: "~~" };

/** What a cell can have in Markdown; of everything else only the text. */
function markdown(node: Node): string {
    if (node instanceof Text) return escape(node.data);
    if (!(node instanceof Element)) return "";
    const name = node.localName;
    if (name === "br") return "<br>";
    if (name === "code") return code(node.textContent);
    if (name === "img") return `![${escape(node.getAttribute("alt") ?? "")}](${address(node.getAttribute("src") ?? "")})`;
    const text = Array.from(node.childNodes, markdown).join("");
    const url = node.getAttribute("href");
    if (url !== null && text.trim()) return isBare(url, node.textContent) ? node.textContent : `[${text}](${address(url)})`;
    const mark = MARKS[name];
    // A mark next to a space wouldn't be one.
    if (mark && text.trim()) return text.replace(/^(\s*)([^]*?)(\s*)$/, `$1${mark}$2${mark}$3`);
    return node.matches(BLOCKS) ? ` ${text} ` : text;
}

const isBare = (url: string, text: string) => /^(?:https?:|mailto:)/.test(url) && url.replace(/^mailto:/, "") === text;
const address = (url: string) => (/[\s()<>]/.test(url) ? `<${url.replace(/[<>\n]/g, encodeURIComponent)}>` : url);

/** Only what would become something else. The | of a cell comes later, as it counts in code too. */
function escape(text: string): string {
    return text.replace(/\\(?=[!-/:-@[-`{-~])|[*`<]|~~|(?<!\w)_|_(?!\w)|&(?=#?\w+;)|\](?=\()/g, "\\$&");
}

function code(text: string): string {
    const longest = Math.max(0, ...Array.from(text.matchAll(/`+/g), ([ticks]) => ticks.length));
    const fence = "`".repeat(longest + 1);
    const space = /^`|`$/.test(text) ? " " : "";
    return text.trim() ? fence + space + text + space + fence : text;
}

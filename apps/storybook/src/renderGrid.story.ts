import type { Story } from "@persephone-ui/core/stories";

/** They are here and not in the package, because that is an unchanged copy until av-grid moves in. */
export const renderGridStories: Story[] = [
    {
        id: "grid",
        name: "RenderGrid",
        summary: "Rows and columns in any number, of which only those in view are elements. It has no look: the page draws the cells.",
        rules: [
            "For many items take a List, for a table the data grid. This is for what neither of them can show.",
            "Its container needs a height; otherwise nothing is in view.",
            "In renderCell always take p.previous, then p.recycle(), and only then a new element. Otherwise scrolling is slow.",
            "Call applyCellStyle(element, p.style), or the cells lie on top of each other.",
            "An element is used again for another cell, so set everything that differs, also what the new cell doesn't have.",
        ],
        apiTitle: "The most important options and members",
        api: [
            { name: "rowCount, columnCount", description: "A number, or a function that returns it." },
            { name: "rowHeight, columnWidth", description: "In pixels, or a function. A column may also have a width such as \"100%\"." },
            { name: "renderCell(p)", description: "Returns the element for the cell p.row, p.col." },
            { name: "height", description: "\"100%\" for one that fills its container." },
            { name: "stickyTop, stickyBottom, stickyLeft, stickyRight", description: "So many rows or columns stay in view." },
            { name: "model.update({ all: true })", description: "Draws again, after the data have changed. { rows: [3, 4] } draws only these." },
            { name: "model.scrollToRow(row)", description: "Brings a row into view." },
            { name: "destroy()", description: "Ends it." },
            { name: "Everything else", description: "In packages/render-grid/docs/api.md." },
        ],
        examples: [
            {
                title: "100,000 rows",
                html: `<div style="height: 200px"></div>`,
                script: `
new RenderGrid(root.firstElementChild, {
    rowCount: 100_000,
    columnCount: 1,
    rowHeight: 26,
    columnWidth: () => "100%",
    height: "100%",
    renderCell: (p) => {
        const cell = p.previous ?? p.recycle?.() ?? document.createElement("div");
        applyCellStyle(cell, p.style);
        cell.textContent = "Row " + (p.row + 1);
        return cell;
    },
});`,
            },
            {
                title: "10,000 rows and 1,000 columns",
                note: "The first row and the first column stay in view",
                layout: "page",
                html: `<section class="pk-panel" style="height: 300px"></section>`,
                script: `
new RenderGrid(root.firstElementChild, {
    rowCount: 10_001,
    columnCount: 1_001,
    rowHeight: 26,
    columnWidth: 90,
    height: "100%",
    stickyTop: 1,
    stickyLeft: 1,
    renderCell: (p) => {
        const cell = p.previous ?? p.recycle?.() ?? document.createElement("div");
        applyCellStyle(cell, p.style);
        const isHead = p.row === 0 || p.col === 0;
        cell.style.boxSizing = "border-box";
        cell.style.padding = "3px 8px";
        cell.style.borderBottom = "1px solid var(--pk-divider)";
        cell.style.background = "var(--pk-surface)";
        cell.style.color = isHead ? "var(--pk-text-muted)" : "var(--pk-text)";
        cell.textContent = p.row === 0 ? (p.col === 0 ? "" : "Day " + p.col) : p.col === 0 ? "St. " + p.row : ((p.row * p.col) % 37) + "°";
        return cell;
    },
});`,
            },
        ],
    },
];

import type { Story } from "@persephone-ui/core/stories";

const tickets = `
const names = ["Ada", "Alan", "Grace", "Linus"];
const makeRows = (count, first = 1) => Array.from({ length: count }, (_, i) => ({
    id: first + i,
    title: ["Tabs lose their order", "Save asks twice", "Slow start", "Wrong colour in the menu"][i % 4] + " " + (first + i),
    owner: names[(i * 7) % names.length],
    state: ["open", "waiting", "closed"][(i * 11) % 3],
    hours: (i * 13) % 40,
    due: "2026-03-" + String((i * 5) % 28 + 1).padStart(2, "0"),
}));`.trim();

const panel = (height: number, header = "") => `
<section class="pk-panel" style="height: ${height}px">
    ${header}<div class="grid" style="flex: 1; min-height: 0"></div>
</section>`;

export const ownParts: Story = {
    id: "data-grid-own-parts",
    name: "Own cells, editors and filters",
    summary: "What a page draws itself in the grid: cells, the editor of a cell, the body of a filter, and what stands below the rows.",
    rules: [
        "First look whether the grid has it: formatValue, options, filterPresets. What the page draws has to work in every theme and with the keyboard.",
        "render returns HTML. Put every text from the data through cell.highlight(text): it escapes it, and marks what was searched.",
        "Don't listen on an element in a cell. The cells are used again for other rows; onCellClick says which one was clicked.",
        "An editor that opens something, such as a calendar, says when it is finished: with edit.commit(). The loss of the focus doesn't say it.",
    ],
    apiTitle: "Of a column, and options",
    api: [
        { name: "render(cell)", description: "HTML or an element. cell is { value, row, column, rowIndex, colIndex, rowKey, highlight }." },
        { name: "cellClass, rowClass", description: "Classes for a cell, or for all cells of a row. In the stylesheet: .pk-grid-data-cell.is-late." },
        { name: "sortValue(row), copyValue(cell)", description: "What it is sorted by, and what is copied, when that isn't the value." },
        { name: "editor(edit)", description: "An element, or { element, focus, destroy }. edit has value, row, setValue(value), commit() and cancel()." },
        { name: "filter", description: "{ name, create, label, match }: the body of the popover, the text in the filter bar, and which rows pass." },
        { name: "footerRows, extraElement", description: "Rows that are always in view below the others, and one element that scrolls with them." },
        { name: "All of it", description: "In packages/av-grid/docs: cells.md, editing.md, filters.md and rows.md." },
    ],
    examples: [
        {
            title: "Cells",
            note: "Tags, a bar, and a button that is found by onCellClick",
            layout: "page",
            html: panel(260),
            script: `${tickets}

const tones = { open: "info", waiting: "warning", closed: "success" };
AVGrid.create(root.querySelector(".grid"), {
    rows: makeRows(200),
    columns: [
        { key: "title", name: "Title", width: "100%", render: (cell) => \`<span class="pk-grid-cell-text"><b>#\${cell.row.id}</b> \${cell.highlight(cell.value)}</span>\` },
        {
            key: "state",
            name: "State",
            width: 100,
            render: (cell) => \`<span class="pk-tag" data-tone="\${tones[cell.value]}">\${cell.highlight(cell.value)}</span>\`,
            sortValue: (row) => Object.keys(tones).indexOf(row.state),
        },
        {
            key: "hours",
            name: "Hours",
            width: 140,
            dataType: "number",
            align: "left",
            render: (cell) => \`<progress class="pk-progress" max="40" value="\${cell.value}" title="\${cell.value} hours"></progress>\`,
        },
        {
            key: "open",
            name: "",
            width: 40,
            filterType: null,
            render: () => {
                const button = document.createElement("button");
                button.className = "pk-icon-button";
                button.dataset.size = "small";
                button.title = "Open";
                button.setAttribute("aria-label", "Open");
                button.append(icon("open-link"));
                return button;
            },
        },
    ],
    onCellClick: (cell, event) => {
        if (event.target.closest("button")) notify("Ticket " + cell.row.id);
    },
});`,
        },
        {
            title: "An editor",
            note: "The date input of the kit. Press F2 on a date",
            layout: "page",
            html: panel(220),
            script: `${tickets}

AVGrid.create(root.querySelector(".grid"), {
    rows: makeRows(30),
    editable: true,
    columns: [
        { key: "title", name: "Title", width: 260 },
        { key: "owner", name: "Owner", width: 120, options: names },
        {
            key: "due",
            name: "Due",
            width: 150,
            formatValue: (column, row) => formatDate(row.due),
            editor: (edit) => {
                const input = new DateInput({
                    label: "Due",
                    size: "small",
                    value: isDate(edit.value) ? edit.value : null,
                    onChange: (date) => {
                        edit.setValue(date);
                        edit.commit();
                    },
                });
                return { element: input.mount(), focus: () => input.focus(), destroy: () => input.dispose() };
            },
        },
    ],
});`,
        },
        {
            title: "A filter",
            note: "Click on the funnel of Hours",
            layout: "page",
            html: panel(220),
            script: `${tickets}

const atMost = {
    name: "at-most",
    create: ({ value }) => {
        const label = document.createElement("label");
        label.className = "pk-field";
        label.innerHTML = '<span class="pk-field-label"></span><input class="pk-slider" type="range" max="40">';
        const [text, slider] = label.children;
        slider.value = value ?? 40;
        slider.oninput = () => (text.textContent = "At most " + slider.value + " hours");
        slider.oninput();
        return { element: label, getValue: () => (slider.value === "40" ? undefined : Number(slider.value)) };
    },
    label: (hours) => "at most " + hours,
    match: (hours, row) => row.hours <= hours,
};
AVGrid.create(root.querySelector(".grid"), {
    rows: makeRows(200),
    filterBar: true,
    filters: [{ columnKey: "hours", value: 20 }],
    columns: [
        { key: "title", name: "Title", width: 260 },
        { key: "hours", name: "Hours", width: 100, dataType: "number", filter: atMost },
    ],
});`,
        },
        {
            title: "Below the rows",
            note: "The total follows the search",
            layout: "page",
            html: panel(260, `<header class="pk-panel-header">
        <h3 class="pk-panel-title">Tickets</h3>
        <input class="pk-input pk-push" type="search" placeholder="Search" aria-label="Search" style="width: 200px">
    </header>
    `),
            script: `${tickets}

const more = document.createElement("div");
more.style.padding = "4px 8px";
more.innerHTML = '<button class="pk-button" data-size="small">Load 20 more</button>';
const totalOf = (rows) => [{ title: rows.length + " tickets", hours: rows.reduce((sum, row) => sum + row.hours, 0) }];
const grid = AVGrid.create(root.querySelector(".grid"), {
    rows: makeRows(20),
    columns: [
        { key: "title", name: "Title", width: "100%" },
        { key: "hours", name: "Hours", width: 100, dataType: "number" },
    ],
    footerRows: totalOf(makeRows(20)),
    onVisibleRowsChange: (rows) => grid.setOptions({ footerRows: totalOf(rows) }),
    extraElement: more,
    whiteSpaceY: 32,
});
more.firstChild.onclick = () => grid.setRows([...grid.getRows(), ...makeRows(20, grid.getRows().length + 1)]);
root.querySelector("input").oninput = (event) => grid.setOptions({ searchString: event.target.value });`,
        },
    ],
};

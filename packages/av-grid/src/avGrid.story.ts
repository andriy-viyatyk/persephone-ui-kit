import type { Story } from "@persephone-ui/core/stories";

const people = `
const names = ["Ada", "Alan", "Grace", "Linus", "Barbara", "Edsger", "Katherine", "Donald"];
const teams = ["Compiler", "Editor", "Terminal", "Release"];
const states = ["open", "waiting", "closed"];
const makeRows = (count) => Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    title: ["Tabs lose their order", "Save asks twice", "Slow start", "Wrong colour in the menu", "Copy leaves out a row"][i % 5] + " " + (i + 1),
    owner: names[(i * 7) % names.length],
    team: teams[(i * 5) % teams.length],
    state: states[(i * 11) % states.length],
    hours: (i * 13) % 40,
    created: new Date(Date.UTC(2026, 0, 1 + (i * 17) % 360)).toISOString().slice(0, 10),
    isUrgent: i % 4 === 0,
}));`;

export const avGrid: Story = {
    id: "data-grid",
    name: "AVGrid",
    summary: "A table of any size, with sorting, filters, a search, editing, and copy and paste. For a list of single items take a List.",
    rules: [
        "Its container needs a height. The grid fills it.",
        "Give it the rows; everything else has a default. Columns that you don't name are found in the rows.",
        "The grid keeps its own state: what the user sorts, filters and selects. Read it from the grid, or listen to its callbacks.",
        "After your data have changed call setRows. The rows are found again by their key, getRowKey or the column id.",
    ],
    apiTitle: "The most important options and members",
    api: [
        { name: "AVGrid.create(element, { rows, columns })", description: "Makes a grid in the element, and returns it." },
        { name: "columns", description: "{ key, name, width, dataType, options, align, pinned, render, … }" },
        { name: "editable, canAddRows, canDeleteRows", description: "What the user may change. Methods always work." },
        { name: "onEdit, onDataChange", description: "Before a value is written, and once after each action. Save in the second." },
        { name: "filterBar", description: "Shows the filters that are set above the grid. AVGrid.createFilterBar(element, { grid, pinned }) puts them anywhere." },
        { name: "getFilters(), applyFilter(filter), onFiltersChange", description: 'A filter is { columnKey, value: { op: "in", values } }. The other conditions have a text, two ends, or nothing: { op: "contains", text }, { op: "range", from: 100, to: null }, { op: "blank" }.' },
        { name: "filterType, filterOps", description: 'Of a column. What the filter opens with: "options" (the list), "text", "number" or "date"; dates have it by themselves. The only conditions that a server knows, such as ["in", "notIn"].' },
        { name: "filterPresets", description: 'Of a column: ready values. Rows above the list, { label, values }, which one click applies, or periods for dates, { id, label, value: ({ today }) => ({ from, to }) }, in place of "Last month" and the others.' },
        { name: "externalFilter, onGetOptions", description: "A server filters: the grid only asks for the filters and tells them with onFiltersChange. onGetOptions brings the values of a column, and may return { options, more: true }." },
        { name: "AVGrid.createColumnsButton(element, { grid })", description: "A button with the list of all columns, in which the user shows, hides and orders them. label gives it a text. In the bar above the grid it is filterBar: { columnsButton: true }." },
        { name: "hidden, hideable", description: "Of a column. It isn't shown, but is in that list; false: the user can't hide it." },
        { name: "persistColumns", description: '{ name: "tickets" }: the browser remembers the order, the widths and the hidden columns, as far as the user has changed them.' },
        { name: "resetColumns()", description: "Order, widths and hidden columns as you have written them. The list has a button for it." },
        { name: "searchString", description: "Shows only rows with these words." },
        { name: "setRows(rows), setColumns(columns), setOptions(options)", description: "Change it later." },
        { name: "destroy()", description: "Ends it." },
        { name: "Everything else", description: "In packages/av-grid/docs/index.md, a page for each task." },
    ],
    examples: [
        {
            title: "100,000 rows",
            note: "Sort, filter, search, select, copy",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 420px">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Tickets</h3>
        <input class="pk-input pk-push" type="search" placeholder="Search" aria-label="Search" style="width: 220px">
    </header>
    <div style="flex: 1; min-height: 0"></div>
</section>`,
            script: `${people.trim()}

const grid = AVGrid.create(root.querySelector("section > div"), {
    name: "tickets",
    rows: makeRows(100_000),
    selectColumn: true,
    filterBar: true,
    columns: [
        { key: "id", name: "#", width: 80, align: "right", dataType: "number", pinned: "left" },
        { key: "title", name: "Title", width: 260 },
        { key: "owner", name: "Owner", width: 120 },
        { key: "team", name: "Team", width: 120 },
        { key: "state", name: "State", width: 110 },
        { key: "hours", name: "Hours", width: 90, align: "right", dataType: "number" },
        { key: "created", name: "Created", width: 120, displayFormat: "date" },
        { key: "isUrgent", name: "Urgent", width: 90, dataType: "boolean" },
    ],
    footerRows: [{ title: "100,000 tickets" }],
});
root.querySelector("input").oninput = (event) => grid.setOptions({ searchString: event.target.value });`,
        },
        {
            title: "Editing",
            note: "Type over a cell, press F2, paste from a spreadsheet, or use the menu",
            layout: "page",
            html: `<section class="pk-panel" style="height: 320px"></section>`,
            script: `${people.trim()}

AVGrid.create(root.firstElementChild, {
    rows: makeRows(30),
    editable: true,
    canAddRows: true,
    canDeleteRows: true,
    newRow: (index) => ({ id: 1000 + index, title: "", owner: "Ada", state: "open", hours: 0, isUrgent: false }),
    columns: [
        { key: "id", name: "#", width: 60, align: "right", dataType: "number", readonly: true },
        { key: "title", name: "Title", width: 260 },
        { key: "owner", name: "Owner", width: 130, options: names, freeText: true },
        { key: "state", name: "State", width: 120, options: states },
        { key: "hours", name: "Hours", width: 90, align: "right", dataType: "number" },
        { key: "isUrgent", name: "Urgent", width: 90, dataType: "boolean" },
    ],
});`,
        },
        {
            title: "Filters",
            note: "Click on the funnel in a header, and then on the condition in the first line",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 380px">
    <header class="pk-panel-header"><div class="filters"></div></header>
    <div style="flex: 1; min-height: 0"></div>
</section>
<pre class="result" style="margin: 0; white-space: pre-wrap"></pre>`,
            script: `${people.trim()}

const labels = ["bug", "idea", "docs", "ui"];
const rows = makeRows(400).map((row, i) => ({
    ...row,
    team: i % 6 === 0 ? null : row.team,
    labels: labels.filter((_, at) => (i >> at) % 3 === 1),
}));
const result = root.querySelector(".result");
const grid = AVGrid.create(root.querySelector("section > div"), {
    rows,
    columns: [
        { key: "title", name: "Title", width: 230, filterType: "text" },
        { key: "state", name: "State", width: 110, filterPresets: [{ label: "Not finished", icon: "star", values: ["open", "waiting"] }] },
        { key: "team", name: "Team", width: 120 },
        { key: "labels", name: "Labels", width: 150, formatValue: (_, row) => row.labels.join(", "), filterValues: (row) => row.labels },
        { key: "hours", name: "Hours", width: 90, align: "right", dataType: "number", filterType: "number" },
        { key: "created", name: "Created", width: 120, displayFormat: "date" },
        { key: "isUrgent", name: "Urgent", width: 90, dataType: "boolean" },
    ],
    filters: [
        { columnKey: "state", value: ["open", "waiting"] },
        { columnKey: "title", value: { op: "notContains", text: "colour menu" } },
        { columnKey: "hours", value: { op: "range", from: 5, to: null } },
    ],
    onFiltersChange: showFilters,
});
AVGrid.createFilterBar(root.querySelector(".filters"), { grid, pinned: ["state", "team"] });

function showFilters() {
    result.textContent = grid.getFilters().map(({ columnKey, value }) => columnKey + ": " + JSON.stringify(value)).join("\\n");
}
showFilters();`,
        },
        {
            title: "Columns",
            note: "The button at the right shows, hides and orders them. Reload the page: they are as you left them",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 320px">
    <header class="pk-panel-header"><h3 class="pk-panel-title">Tickets</h3><span class="pk-push"></span></header>
    <div style="flex: 1; min-height: 0"></div>
</section>`,
            script: `${people.trim()}

const rows = makeRows(500).map((row, i) => ({
    ...row,
    reporter: names[(i * 3) % names.length],
    component: ["Tabs", "Editor", "Grid", "Search"][i % 4],
    version: "5.0." + (20 + (i % 9)),
    votes: (i * 5) % 23,
    comments: (i * 7) % 12,
    due: new Date(Date.UTC(2026, 3, 1 + (i * 5) % 200)).toISOString().slice(0, 10),
}));
const grid = AVGrid.create(root.querySelector("section > div"), {
    rows,
    persistColumns: { name: "storybook-tickets" },
    columns: [
        { key: "id", name: "#", width: 60, align: "right", dataType: "number", pinned: "left" },
        { key: "title", name: "Title", width: 230, hideable: false },
        { key: "state", name: "State", width: 100 },
        { key: "owner", name: "Owner", width: 110 },
        { key: "team", name: "Team", width: 110 },
        { key: "component", name: "Component", width: 110 },
        { key: "hours", name: "Hours", width: 80, align: "right", dataType: "number" },
        { key: "due", name: "Due", width: 110, displayFormat: "date" },
        { key: "isUrgent", name: "Urgent", width: 80, dataType: "boolean" },
        { key: "reporter", name: "Reporter", width: 110, hidden: true },
        { key: "version", name: "Version", width: 90, hidden: true },
        { key: "votes", name: "Votes", width: 80, align: "right", dataType: "number", hidden: true },
        { key: "comments", name: "Comments", width: 100, align: "right", dataType: "number", hidden: true },
        { key: "created", name: "Created", width: 110, displayFormat: "date", hidden: true },
    ],
});
AVGrid.createColumnsButton(root.querySelector(".pk-push"), { grid });`,
        },
        {
            title: "A server filters",
            note: "5,000 tickets, of which it sends 100",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 320px">
    <header class="pk-panel-header"><h3 class="pk-panel-title">Tickets</h3><span class="pk-push"></span></header>
    <div style="flex: 1; min-height: 0"></div>
</section>`,
            script: `${people.trim()}

// The server. It knows three conditions, and answers after a while.
const tickets = makeRows(5000);
const answer = (data) => new Promise((resolve) => setTimeout(() => resolve(data), 250));
const conditions = {
    in: (cell, { values }) => values.some(({ value }) => value === cell),
    notIn: (cell, { values }) => !values.some(({ value }) => value === cell),
    range: (cell, { from, to, empty = false }) => (cell === null ? empty : (from === null || cell >= from) && (to === null || cell <= to)),
};
const find = (filters) => tickets.filter((ticket) => filters.every(({ columnKey, value }) => conditions[value.op](ticket[columnKey], value)));
const values = (filters, key, search = "") => [...new Set(find(filters).map((ticket) => ticket[key]))].filter((value) => String(value).toLowerCase().includes(search.toLowerCase()));

// The page
const count = root.querySelector(".pk-push");
const filterOps = ["in", "notIn"];
const grid = AVGrid.create(root.querySelector("section > div"), {
    rows: [],
    columns: [
        { key: "title", name: "Title", width: 260, filterOps },
        { key: "state", name: "State", width: 110, filterOps },
        { key: "hours", name: "Hours", width: 90, align: "right", dataType: "number", filterOps: ["range"] },
        { key: "created", name: "Created", width: 120, displayFormat: "date", filterOps: ["range"] },
    ],
    externalFilter: true,
    filterBar: true,
    onFiltersChange: load,
    onGetOptions: async (columns, filters, key, search) => {
        const found = await answer(values(filters, key, search));
        return { options: found.slice(0, 50).map((value) => ({ value, label: String(value) })), more: found.length > 50 };
    },
});

let last;
async function load(filters) {
    const request = (last = answer(find(filters)));
    const found = await request;
    if (request !== last) return; // a newer one is on its way
    grid.setRows(found.slice(0, 100));
    count.textContent = found.length.toLocaleString() + " found";
}
load([]);`,
        },
        {
            title: "Groups of columns, and a tree",
            layout: "page",
            html: `
<div style="display: flex; gap: 8px; height: 260px">
    <section class="pk-panel" style="flex: 1; min-width: 0"></section>
    <section class="pk-panel" style="flex: 1; min-width: 0"></section>
</div>`,
            script: `${people.trim()}

const [left, right] = root.querySelectorAll("section");
AVGrid.create(left, {
    rows: makeRows(50),
    columns: [
        { key: "title", name: "Title", width: 200, group: "Ticket" },
        { key: "state", name: "State", width: 90, group: "Ticket" },
        { key: "owner", name: "Owner", width: 90, group: "Who" },
        { key: "team", name: "Team", width: 100, group: "Who" },
    ],
});

const folders = [
    { id: "src", name: "src", size: "", depth: 0 },
    { id: "main", name: "main.ts", size: "4 KB", depth: 1, parent: "src" },
    { id: "ui", name: "ui", size: "", depth: 1, parent: "src" },
    { id: "tabs", name: "tabs.ts", size: "12 KB", depth: 2, parent: "ui" },
    { id: "docs", name: "docs", size: "", depth: 0 },
    { id: "readme", name: "readme.md", size: "2 KB", depth: 1, parent: "docs" },
];
const closed = new Set();
const isHidden = (row) => row && (closed.has(row.parent) || isHidden(folders.find((f) => f.id === row.parent)));
const visible = () => folders.filter((row) => !isHidden(row));
const tree = AVGrid.create(right, {
    rows: visible(),
    treeColumn: {
        key: "name",
        depth: (row) => row.depth,
        hasChildren: (row) => folders.some((f) => f.parent === row.id),
        expanded: (row) => !closed.has(row.id),
    },
    onTreeToggle: (row, isOpen) => {
        isOpen ? closed.delete(row.id) : closed.add(row.id);
        tree.setRows(visible());
    },
    columns: [
        { key: "name", name: "Name", width: 260 },
        { key: "size", name: "Size", width: 90, align: "right" },
    ],
});`,
        },
    ],
};

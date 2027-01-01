import type { Story } from "../../story.js";

export const list: Story = {
    id: "list",
    name: "List",
    summary: "Items below each other, of which one can be selected: pages, files, results of a search. Also very long.",
    rules: [
        "It fills its container, so the container needs a height. In a panel, put it into a pk-panel-body with data-flush. For a list as high as its rows there is maxRows.",
        "A click selects: show what belongs to the item beside the list. A double click or Enter opens it, for example in a new tab.",
        "When there is nothing to show beside the list and a click opens the item at once, set selectable: false.",
        "The scrollbar is seen only while the mouse is on the list. For the main view of a page, where one should see that there is more, set scrollbar: “always”.",
        "Give every list a label.",
        "For more than about 20 items connect an input for searching, with search.",
        "Buttons in a row can't be reached with the keyboard, so put the same actions into its context menu.",
        "A click on a button in a row leaves the keyboard in the list.",
        "Buttons that are in every row are shown only under the mouse, with trailingVisibility: “hover”.",
        "A long list makes its elements when they are needed: trailing is a function then.",
        "To select several items take a list with checkboxes; for a list that opens from a field, a select.",
        "For several columns take the data grid, and for actions a menu.",
    ],
    exports: ["List", "ListProps", "ListItem", "Drop", "moveItem", "RowAlign"],
    apiTitle: "Options and members",
    api: [
        { name: "items", description: "All items. To change one, give a new array with update({ items }); the selected item and the place stay." },
        { name: "value", description: "The value of the selected item, or null. list.value is always the current one. The list goes to another value, and to one whose item comes later, unless the user is somewhere else by then." },
        { name: "onChange(value, item)", description: "The user has selected another item. Not called after update." },
        { name: "onOpenItem(item)", description: "A double click, or Enter, which selects the item first." },
        { name: "selectable", description: "false: no item stays selected, and one click calls onOpenItem." },
        { name: "menu(item)", description: "Returns the items of the context menu, as for Menu. item is undefined for the empty place below the rows; an empty array shows none." },
        { name: "label", description: "The element with the label, or a text when none is shown." },
        { name: "search", description: "An input of the page, or true for one that the list has itself, above the rows. The list shows the items that have all its words. Arrow keys and Enter in the input work in the list. Its own one has the class pk-list-search around it, and focus() goes there." },
        { name: "maxRows", description: "As high as its rows, up to this number of them; more scroll. Infinity: as high as all its rows, for a few items with something right below them." },
        { name: "compact", description: "true: lower rows with the same text, to see more of them, as in a file tree." },
        { name: "scrollbar", description: "“always”: it is always seen. Without it only while the mouse is on the list." },
        { name: "size", description: "“small” for smaller text." },
        { name: "draggable, onDrop, canDrop", description: "The user can drag the rows, to put them in order or into another list. See Tree, where they are the same. Alt with an arrow moves the item too, where the keyboard is." },
        { name: "rowHeight", description: "In pixels, when rows of the normal height don't fit." },
        { name: "loading", description: "Shows a spinner instead of the rows." },
        { name: "empty", description: "A text or an element for a list without items. When a search finds nothing, the list says so itself; while the page still searches somewhere else, set loading: true." },
        { name: "itemOf(event)", description: "The item that an event in the list is about, for what the list doesn't do itself, such as a middle click; undefined below the rows." },
        { name: "keyItem", description: "The item with the outline, where the arrow keys or a letter have gone; undefined after a click. For a key of the page, such as Delete: it is for this item, or else for the selected one." },
        { name: "focus(), scrollTo(value)", description: "Gives it the keyboard, in its own search if it has one; brings an item into view, with a second argument “top”, “center” or “bottom”." },
        { name: "refresh()", description: "Reads the items again, for a change that list.update doesn't tell: items that were changed in place." },
        { name: "update({ … }), dispose()", description: "Changes the options that are given; ends it." },
        { name: "Item: value, label", description: "What tells it from the others, a text or a number; and what is shown, in one line: a line break in it is a space." },
        { name: "Item: name", description: "Written as data-name on the row, for tests and agents: only rows in view are in the page." },
        { name: "Item: icon", description: "The name of an icon, or an element." },
        { name: "Item: trailing", description: "At the right end: a text, an element, or a function that returns one when the row is drawn." },
        { name: "Item: trailingVisibility", description: "“hover”: only under the mouse." },
        { name: "Item: tooltip", description: "More than the label says: a text, or a function that returns a text or an element, or a promise of one, when it is shown. A label that is cut off has a tooltip anyway. Needs startTooltips()." },
        { name: "Item: disabled, section", description: "Can't be chosen; is a heading above the items that follow." },
        { name: "Keys", description: "Arrows, Page up and down, Home and End, or the first letters go to an item. Space selects it, Enter selects and opens it." },
    ],
    examples: [
        {
            title: "In a panel, with a search",
            note: "Arrow keys and Enter work in the search too",
            html: `
<section class="pk-panel" style="width: 340px; height: 300px">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Stations</h3>
        <label class="pk-input pk-push">
            <svg data-icon="search"></svg>
            <input type="search" placeholder="Find a station" aria-label="Find a station">
        </label>
    </header>
    <div class="pk-panel-body" data-flush></div>
</section>
<span class="result">Nothing selected yet</span>`,
            script: `
const names = ("Lviv, airport|Lviv, centre|Odesa, harbour|Odesa, lighthouse|Kharkiv, north|Kharkiv, university|Poltava, station with a very long name|" +
    "Uzhhorod, castle|Chernivtsi, roof|Dnipro, bridge|Dnipro, island|Rivne, park|Lutsk, tower|Ternopil, lake|Sumy, garden").split("|");
const result = root.querySelector(".result");

const stations = new List({
    label: root.querySelector("h3"),
    search: root.querySelector("input"),
    items: names.map((name, index) => ({
        value: index,
        label: name,
        icon: "home",
        trailing: (index * 7) % 19 - 4 + "°",
        disabled: name.startsWith("Dnipro, i"),
    })),
    value: 1,
    onChange: (value, item) => (result.textContent = "Selected: " + item.label),
    onOpenItem: (item) => (result.textContent = "Opened: " + item.label),
});
root.querySelector(".pk-panel-body").append(stations.mount());`,
        },
        {
            title: "Headings, buttons in the rows, context menu",
            note: "Right click on a row, or below them",
            html: `
<section class="pk-panel" style="width: 340px; height: 290px">
    <div class="pk-panel-body" data-flush></div>
</section>`,
            script: `
let requests = [
    { value: "weather", label: "Get weather", icon: "globe", isPinned: true },
    { value: "cities", label: "List of cities", icon: "globe", isPinned: true },
    { value: "forecast", label: "Forecast for a week", icon: "globe" },
    { value: "add", label: "Add a station", icon: "globe", tooltip: "Needs a token" },
    { value: "delete", label: "Delete a station", icon: "globe", tooltip: "Needs a token" },
];

const pinButton = (request) => {
    const button = document.createElement("button");
    button.className = "pk-icon-button";
    button.title = request.isPinned ? "Unpin" : "Pin";
    button.setAttribute("aria-label", button.title);
    button.append(icon(request.isPinned ? "pin-filled" : "pin"));
    button.onclick = () => pin(request);
    return button;
};
const pin = (request) => {
    request.isPinned = !request.isPinned;
    show();
};
const remove = (request) => {
    requests = requests.filter((other) => other !== request);
    show();
};
const row = (request) => ({ ...request, request, trailing: () => pinButton(request), trailingVisibility: "hover" });

const list = new List({
    label: "Requests",
    value: "weather",
    menu: (item) =>
        item
            ? [
                { label: item.isPinned ? "Unpin" : "Pin", icon: "pin", onClick: () => pin(item.request) },
                { label: "Delete", icon: "delete", danger: true, startGroup: true, onClick: () => remove(item.request) },
            ]
            : [{ label: "New request", icon: "plus" }],
});
const show = () => {
    const pinned = requests.filter((request) => request.isPinned);
    const others = requests.filter((request) => !request.isPinned);
    list.update({
        items: [
            ...(pinned.length > 0 ? [{ value: "pinned", label: "Pinned", section: true }, ...pinned.map(row)] : []),
            ...(others.length > 0 ? [{ value: "all", label: "All others", section: true }, ...others.map(row)] : []),
        ],
    });
};
show();
root.querySelector(".pk-panel-body").append(list.mount());`,
        },
        {
            title: "100,000 rows",
            note: "Only those in view are drawn. Its scrollbar is always seen",
            html: `
<section class="pk-panel" style="width: 340px; height: 260px">
    <div class="pk-toolbar">
        <label class="pk-input" style="flex: 1">
            <svg data-icon="search"></svg>
            <input type="search" placeholder="Find a line, for example “warning 99”" aria-label="Find a line">
        </label>
    </div>
    <div class="pk-panel-body" data-flush></div>
</section>`,
            script: `
const kinds = ["info", "warning", "info", "error", "info"];
const lines = new List({
    label: "Lines",
    size: "small",
    scrollbar: "always",
    search: root.querySelector("input"),
    items: Array.from({ length: 100000 }, (_, index) => ({ value: index, label: kinds[index % 5] + " " + (index + 1) })),
});
root.querySelector(".pk-panel-body").append(lines.mount());`,
        },
        {
            title: "One click opens, and as high as its rows",
            html: `
<div class="pk-panel" style="width: 340px"></div>
<span class="result"></span>`,
            script: `
const recent = new List({
    label: "Recent files",
    selectable: false,
    maxRows: 5,
    items: ["weather.rest.json", "stations.csv", "notes.md", "report.html"].map((name) => ({
        value: name,
        label: name,
        icon: "log",
        tooltip: "D:\\\\weather\\\\" + name,
    })),
    onOpenItem: (item) => (root.querySelector(".result").textContent = "Opened: " + item.label),
});
root.querySelector(".pk-panel").append(recent.mount());`,
        },
        {
            title: "Loading and empty",
            layout: "row",
            html: `
<div class="pk-panel" style="width: 220px; height: 120px"></div>
<div class="pk-panel" style="width: 220px; height: 120px"></div>
<button class="pk-button">Load again</button>`,
            script: `
const [first, second] = root.querySelectorAll(".pk-panel");
const files = new List({ label: "Files", loading: true });
const boards = new List({ label: "Boards", empty: "No boards yet" });
first.append(files.mount());
second.append(boards.mount());

const load = () => {
    files.update({ loading: true });
    setTimeout(() => {
        files.update({ loading: false, items: ["stations.csv", "notes.md"].map((name) => ({ value: name, label: name, icon: "log" })) });
    }, 1500);
};
root.querySelector("button").onclick = load;
load();`,
        },
    ],
};

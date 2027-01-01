import type { Story } from "../../story.js";

export const tree: Story = {
    id: "tree",
    name: "Tree",
    summary: "Items in branches that open and close: folders and files, groups of requests, the parts of a document.",
    rules: [
        "Everything that a list has works here too: icons, trailing, context menu, search, maxRows, size, loading. See List.",
        "A click selects, also a branch. The arrow, a double click or Enter opens and closes it. When branches only hold the others and can't be chosen themselves, extend the tree: see “Branches that only open” in extending.md.",
        "It fills its container, so the container needs a height. In a panel, put it into a pk-panel-body with data-flush.",
        "For many items, such as files, set compact: true. Then more of them are seen.",
        "Items that take time to load, such as folders: give the branch hasItems: true, and loadItems to the tree. It shows that it is loading, and when that has failed.",
        "Let either the tree keep the items that were loaded, or the page, which then says with loading and error of the branch how it goes. Not both.",
        "The search finds only what is loaded.",
        "The item that is given as value is brought into view, and the branches around it are opened.",
        "To remember what is open, save what onExpandedChange brings, and give it back as expanded.",
        "Rows that can be dragged need draggable and onDrop. In onDrop change the items and give them to update; moveItem does it for most cases.",
        "To drag rows in a tree whose branches are loaded, keep the items in the page: moveItem doesn't know those that the tree keeps, and the row would stay where it was.",
        "When the order is fixed, as with files sorted by name, allow only place “inside” in canDrop.",
        "Dragging needs a mouse, so have the same in the context menu, for example “Move to…”.",
        "To select several items with Ctrl and Shift, and drag them together, as in a file manager, take a MultiTree.",
        "One level isn't a tree: take a list, with headings.",
    ],
    exports: ["Tree", "TreeProps", "TreeItem", "Drop", "moveItem"],
    apiTitle: "Options and members, besides those of a list",
    api: [
        { name: "items", description: "The items of the first level. value is unique in the whole tree: of two items with the same one only the first is shown, and the console says so." },
        { name: "Item: items", description: "The items in it, which make it a branch. Those of a heading (section) are always shown below it." },
        { name: "Item: hasItems", description: "true: it is a branch also without items: an empty folder, or one whose items are loaded when it is opened." },
        { name: "Item: openIcon", description: "Instead of icon while the branch is open." },
        { name: "Item: loading, error", description: "For a page that loads the items itself. loading: true shows a spinner in place of the arrow. error is a text: “Couldn't be loaded” stands in the open branch, above the items that it still has, with the text as its tooltip and a button to try again. Give new items to update each time, as for every change: update({ items: [...] })." },
        { name: "loadItems(branch)", description: "Called when an open branch with hasItems has no items, also when it was opened in a search, and to try again. It returns a promise with the items, which the tree keeps. Or nothing, when the page loads and keeps them: the spinner stays until the next update({ items }). When the branch has neither items nor loading nor error then, for example because its loading was given up, the page is asked again." },
        { name: "expanded", description: "An array with the values of the open branches, or “all”. tree.expanded is always the current array. Give it once, or keep what onExpandedChange says: an old one in update closes and opens what the user has changed." },
        { name: "onExpandedChange(expanded)", description: "Branches were opened or closed. Not called for what a search opens, nor after update." },
        { name: "branchesOpenAsItems", description: "true: a double click or Enter on a branch calls onOpenItem too, instead of opening and closing it." },
        { name: "compact", description: "true: lower rows with the same text, 22 pixels instead of 26. For a list too." },
        { name: "scrollbar", description: "“always”: it is always seen. Without it only while the mouse is on the tree. For a list too." },
        { name: "rowHeight", description: "The height of a row in pixels, when none of these fits. For a list too." },
        { name: "draggable", description: "The user can drag the rows, or those for which the function returns true. For a list too." },
        { name: "onDrop({ item, items, target, place, source, event })", description: "Something was dropped before, inside or after the item target, or below all rows: then there is no target. source is the list or tree that the item comes from; for files from outside there is no item, and event.dataTransfer has them. items are all that are dragged together. For a list too." },
        { name: "canDrop(drop)", description: "Whether it may be dropped there. It may set drop.event.dataTransfer.dropEffect, the sign at the mouse. Without it only the own rows may: before and after every item, and inside of a branch. For a list too." },
        { name: "onDragStart(item, event)", description: "To give data with event.dataTransfer.setData to something that isn't of the kit, for example the label as “text/plain” for an editor. Without it only lists and trees of the kit take the row. For a list too." },
        { name: "moveItem(items, drop)", description: "A function of the kit: the items after the drop, as a new array. For lists and trees." },
        { name: "expand(value), collapse(value), expandAll(), collapseAll()", description: "Open and close branches. expandAll leaves out what isn't loaded." },
        { name: "reload(value)", description: "Loads the items of a branch again. The old ones stay until the new ones are there." },
        { name: "scrollTo(value)", description: "Brings an item into view, and opens the branches around it." },
        { name: "Keys", description: "As in a list, and: right opens a branch or goes into it, left closes it or goes to the one above. Enter opens and closes a branch." },
    ],
    examples: [
        {
            title: "In a panel, with a search",
            note: "The search opens the branches that hold what was found, and closes them again after it",
            html: `
<section class="pk-panel" style="width: 340px; height: 340px">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Requests</h3>
        <button class="pk-icon-button pk-push" title="Open all" aria-label="Open all"><svg data-icon="tree-expanded"></svg></button>
        <button class="pk-icon-button" title="Close all" aria-label="Close all"><svg data-icon="tree-collapsed"></svg></button>
    </header>
    <div class="pk-panel-body" data-flush></div>
</section>
<span class="result">Nothing selected yet</span>`,
            script: `
const group = (name, ...items) => ({ value: name, label: name, icon: "folder", openIcon: "folder-open", items });
const request = (method, name) => ({ value: name, label: name, icon: "globe", trailing: method });
const result = root.querySelector(".result");

const requests = new Tree({
    label: root.querySelector("h3"),
    search: true,
    items: [
        group("Stations",
            request("GET", "List of stations"),
            request("GET", "One station"),
            group("Changes", request("POST", "Add a station"), request("PUT", "Rename a station"), request("DELETE", "Delete a station")),
        ),
        group("Weather",
            request("GET", "Weather now"),
            request("GET", "Forecast for a week"),
            group("Archive", request("GET", "Weather of a day"), request("GET", "Weather of a month, with the highest and lowest temperature")),
        ),
        request("GET", "Status of the service"),
    ],
    expanded: ["Stations"],
    value: "One station",
    onChange: (value) => (result.textContent = "Selected: " + value),
    onOpenItem: (item) => (result.textContent = "Opened: " + item.label),
});
root.querySelector(".pk-panel-body").append(requests.mount());

const [openAll, closeAll] = root.querySelectorAll("button");
openAll.onclick = () => requests.expandAll();
closeAll.onclick = () => requests.collapseAll();`,
        },
        {
            title: "Folders that are loaded when they are opened",
            note: "“Old” is empty, and “Private” can't be loaded the first time",
            html: `
<section class="pk-panel" style="width: 340px; height: 300px">
    <div class="pk-panel-body" data-flush></div>
</section>`,
            script: `
const files = {
    "": ["Reports/", "Stations/", "Private/", "Old/", "notes.md", "weather.rest.json"],
    "Reports/": ["2025/", "2026/", "summary.html"],
    "Reports/2025/": ["autumn.csv", "winter.csv"],
    "Reports/2026/": ["spring.csv", "summer.csv"],
    "Stations/": ["harbour.json", "lighthouse.json"],
    "Private/": ["diary.md"],
    "Old/": [],
};
const itemsOf = (folder) =>
    files[folder].map((name) => ({
        value: folder + name,
        label: name.replace("/", ""),
        hasItems: name.endsWith("/"),
        icon: name.endsWith("/") ? "folder" : "log",
        openIcon: "folder-open",
    }));

let isFirst = true;
const explorer = new Tree({
    label: "Files",
    items: itemsOf(""),
    loadItems: async (folder) => {
        await new Promise((done) => setTimeout(done, 700));
        if (folder.value === "Private/" && isFirst) {
            isFirst = false;
            throw new Error("Access to “Private” was denied");
        }
        return itemsOf(folder.value);
    },
    menu: (item) => (item?.hasItems ? [{ label: "Load again", icon: "refresh", onClick: () => explorer.reload(item.value) }] : []),
});
root.querySelector(".pk-panel-body").append(explorer.mount());`,
        },
        {
            title: "The page loads the items and keeps them",
            note: "For items that others use too. “Harbour” can't be loaded the first time; then it can, and later “Load again” fails and leaves the old ones",
            html: `
<section class="pk-panel" style="width: 340px; height: 260px">
    <div class="pk-panel-body" data-flush></div>
</section>`,
            script: `
const stations = [{ id: "harbour", name: "Harbour" }, { id: "airport", name: "Airport" }];
let attempts = 0;
const askServer = async (station) => {
    await new Promise((done) => setTimeout(done, 700));
    if (station.id === "harbour" && attempts++ % 2 === 0) throw new Error("The station doesn't answer");
    return ["Wind", "Rain", "Temperature"];
};

const itemOf = ({ id, name, isLoading, problem, sensors }) => ({
    value: id,
    label: name,
    icon: "folder",
    openIcon: "folder-open",
    hasItems: true,
    items: sensors?.map((sensor) => ({ value: id + "/" + sensor, label: sensor, icon: "log" })),
    loading: isLoading,
    error: problem,
});
const show = () => tree.update({ items: stations.map(itemOf) });
const load = async (id) => {
    const station = stations.find((one) => one.id === id);
    if (station.isLoading) return;
    station.isLoading = true;
    show();
    try {
        station.sensors = await askServer(station);
        station.problem = undefined;
    } catch (error) {
        station.problem = error.message;
    }
    station.isLoading = false;
    show();
};

const tree = new Tree({
    label: "Stations",
    items: stations.map(itemOf),
    loadItems: (branch) => void load(branch.value),
    menu: (item) => (item?.hasItems ? [{ label: "Load again", icon: "refresh", onClick: () => load(item.value) }] : []),
});
root.querySelector(".pk-panel-body").append(tree.mount());`,
        },
        {
            title: "Compact, for many files",
            note: "The same items, on the right with compact: true",
            layout: "row",
            html: `
<section class="pk-panel" style="width: 280px; height: 320px">
    <div class="pk-panel-body" data-flush></div>
</section>
<section class="pk-panel" style="width: 280px; height: 320px">
    <div class="pk-panel-body" data-flush></div>
</section>`,
            script: `
const folder = (name, ...items) => ({ value: name, label: name, icon: "folder", openIcon: "folder-open", items });
const file = (name) => ({ value: name, label: name, icon: "log" });
const items = [
    folder("boards", folder("weather", file("board-manifest.json"), file("index.html"), file("weather.css"), file("weather.js"))),
    folder("data", file("harbours.csv"), file("mountains.csv"), file("stations.csv")),
    folder("reports", file("autumn.html"), file("winter.html")),
    file("notes.md"),
    file("todo.md"),
    file("weather.rest.json"),
];
root.querySelectorAll(".pk-panel-body").forEach((body, index) => {
    const files = new Tree({ label: "Files", items, expanded: "all", value: "stations.csv", compact: index === 1 });
    body.append(files.mount());
});`,
        },
        {
            title: "Dragging, in the tree and from a list",
            note: "Between two rows, or onto a group. The list on the right can be put in order too",
            layout: "row",
            html: `
<section class="pk-panel" style="width: 300px; height: 320px">
    <header class="pk-panel-header"><h3 class="pk-panel-title">Bookmarks</h3></header>
    <div class="pk-panel-body" data-flush></div>
</section>
<section class="pk-panel" style="width: 240px; height: 320px">
    <header class="pk-panel-header"><h3 class="pk-panel-title">Not sorted yet</h3></header>
    <div class="pk-panel-body" data-flush></div>
</section>`,
            script: `
const group = (name, ...names) => ({ value: name, label: name, icon: "folder", openIcon: "folder-open", hasItems: true, items: names.map(page) });
const page = (name) => ({ value: name, label: name, icon: "bookmark" });
let bookmarks = [group("Weather", "Radar", "Warnings", "Sea"), group("Maps", "Harbours", "Mountains"), group("Later"), page("News")];
let others = ["Tides", "Wind for sailors", "Snow", "Sunrise"].map(page);
const [left, right] = root.querySelectorAll(".pk-panel");

const tree = new Tree({
    label: left.querySelector("h3"),
    items: bookmarks,
    expanded: ["Weather", "Maps"],
    draggable: true,
    // From the list too, and into groups only
    canDrop: ({ item, target, place }) => item !== undefined && (place !== "inside" || target.hasItems),
    onDrop: (drop) => {
        tree.update({ items: (bookmarks = moveItem(bookmarks, drop)) });
        if (drop.source === list) list.update({ items: (others = others.filter((other) => other.value !== drop.item.value)) });
    },
});
const list = new List({
    label: right.querySelector("h3"),
    items: others,
    draggable: true,
    empty: "All are sorted",
    onDrop: (drop) => list.update({ items: (others = moveItem(others, drop)) }),
});
left.querySelector(".pk-panel-body").append(tree.mount());
right.querySelector(".pk-panel-body").append(list.mount());`,
        },
        {
            title: "Headings, and as high as its rows",
            note: "One click opens",
            html: `
<div class="pk-panel" style="width: 300px"></div>
<span class="result"></span>`,
            script: `
const topic = (name, ...items) => ({ value: name, label: name, items: items.length > 0 ? items.map((label) => topic(label)) : undefined });
const contents = new Tree({
    label: "Contents",
    selectable: false,
    maxRows: 12,
    expanded: ["Stations"],
    items: [
        { ...topic("First steps", "Install", "The first station"), section: true },
        { value: "More", label: "More", section: true, items: [topic("Stations", "Add", "Rename"), topic("Reports", "By day", "By month")] },
    ],
    onOpenItem: (item) => (root.querySelector(".result").textContent = "Opened: " + item.label),
});
root.querySelector(".pk-panel").append(contents.mount());`,
        },
        {
            title: "100,000 items",
            html: `
<section class="pk-panel" style="width: 340px; height: 260px">
    <div class="pk-panel-body" data-flush></div>
</section>`,
            script: `
const days = Array.from({ length: 100 }, (_, day) => ({
    value: "day " + (day + 1),
    label: "Day " + (day + 1),
    items: Array.from({ length: 10 }, (_, station) => ({
        value: day + "/" + station,
        label: "Station " + (station + 1),
        items: Array.from({ length: 100 }, (_, index) => ({ value: day + "/" + station + "/" + index, label: "Measurement " + (index + 1) })),
    })),
}));
const archive = new Tree({ label: "Archive", size: "small", search: true, items: days, expanded: "all" });
root.querySelector(".pk-panel-body").append(archive.mount());`,
        },
    ],
};

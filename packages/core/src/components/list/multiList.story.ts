import type { Story } from "../../story.js";

export const multiList: Story = {
    id: "multi-list",
    name: "List with checkboxes",
    summary: "A list in which any number of items can be selected: files to copy, columns to show, stations for a report.",
    rules: [
        "Everything that a list has works here too: headings, icons, trailing, context menu, search, maxRows, scrollbar, loading. See List.",
        "Up to about 7 fixed choices are simpler as checkboxes below each other, with pk-choices.",
        "In a form, or where there is little room, take a MultiSelect.",
        "Every change works at once. When the user has to confirm, read value when they press the button.",
        "Set search: true for more than about 20 items, or connect an input that the page has already.",
        "When the order counts too, set draggable and onDrop, and show it with the icon drag-handle as trailing.",
        "Set selectAll when selecting everything makes sense. While searching it is for what was found.",
    ],
    exports: ["MultiList", "MultiListProps", "MultiListItem"],
    apiTitle: "Options and members, besides those of a list",
    api: [
        { name: "value", description: "The values of the selected items, an array. list.value is always the current one." },
        { name: "onChange(value, items)", description: "The user has changed something. Both are in the order of the items. Not called after update." },
        { name: "selectAll", description: "Has a checkbox for all items above the rows, and beside it how many are selected." },
        { name: "search", description: "true: the list has an input of its own. Or an input of the page." },
        { name: "readOnly", description: "The user sees what is selected, but can't change it." },
        { name: "Item: locked", description: "Its checkbox can't be changed. Unlike a disabled item it isn't pale, and can be dragged." },
        { name: "Keys", description: "Arrows, Page up and down, or the first letters go to an item. Space or Enter selects or clears it. A click with Shift does it for all from the last click on." },
    ],
    examples: [
        {
            title: "With a search and “Select all”",
            note: "Click with Shift for several at once",
            html: `
<section class="pk-panel" style="width: 340px; height: 320px">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Stations in the report</h3>
    </header>
    <div class="pk-panel-body" data-flush></div>
</section>
<span class="result">3 selected</span>`,
            script: `
const names = ("Lviv, airport|Lviv, centre|Odesa, harbour|Odesa, lighthouse|Kharkiv, north|Kharkiv, university|Poltava, station|" +
    "Uzhhorod, castle|Chernivtsi, roof|Dnipro, bridge|Dnipro, island|Rivne, park|Lutsk, tower|Ternopil, lake|Sumy, garden").split("|");

const stations = new MultiList({
    label: root.querySelector("h3"),
    search: true,
    selectAll: true,
    items: names.map((name, index) => ({
        value: index,
        label: name,
        trailing: name === "Dnipro, island" ? "offline" : "",
        disabled: name === "Dnipro, island",
    })),
    value: [0, 1, 4],
    onChange: (value) => (root.querySelector(".result").textContent = value.length + " selected"),
});
root.querySelector(".pk-panel-body").append(stations.mount());`,
        },
        {
            title: "As high as its rows, with headings and icons",
            html: `
<div class="pk-panel" style="width: 340px"></div>`,
            script: `
const columns = new MultiList({
    label: "Columns",
    maxRows: 8,
    items: [
        { value: "place", label: "Place", section: true },
        { value: "city", label: "City", icon: "home" },
        { value: "height", label: "Height", icon: "home", tooltip: "Above the sea, in metres" },
        { value: "weather", label: "Weather", section: true },
        { value: "temperature", label: "Temperature", icon: "sun" },
        { value: "wind", label: "Wind", icon: "globe" },
    ],
    value: ["city", "temperature"],
});
root.querySelector(".pk-panel").append(columns.mount());`,
        },
        {
            title: "Only to read",
            html: `
<div class="pk-panel" style="width: 340px"></div>`,
            script: `
const rights = new MultiList({
    label: "Rights",
    readOnly: true,
    maxRows: 5,
    items: ["Read files", "Change files", "Start programs"].map((label) => ({ value: label, label })),
    value: ["Read files"],
});
root.querySelector(".pk-panel").append(rights.mount());`,
        },
    ],
};

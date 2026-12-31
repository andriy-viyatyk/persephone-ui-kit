import type { Story } from "../../story.js";

export const breadcrumb: Story = {
    id: "breadcrumb",
    name: "Breadcrumb",
    summary: "Where the user is, in folders or groups in each other, and the way back to every place above it.",
    rules: [
        "It stands at the start of the toolbar or of the header above what it belongs to, and there it takes the place of a title.",
        "Take it when places lie in each other. For places beside each other take a segmented control.",
        "Give it a path as value. When the user goes somewhere else on the page, for example in a tree, give it the new one with update({ value }).",
        "When it has too little room, the first parts go into a menu at its start. The last part is always seen.",
        "With a category list beside it, use the same names and separator, and keepSeparator: true.",
    ],
    exports: ["Breadcrumb", "BreadcrumbProps"],
    apiTitle: "Options and members",
    api: [
        { name: "value", description: "The path of the place where the user is, for example “reports/2026”. breadcrumb.value is always the current one." },
        { name: "rootLabel", description: "The first part, for example “Files”. It stands for the empty path. Without it the path begins with its own first part, as for “D:\\weather\\reports”." },
        { name: "onChange(value)", description: "The user has clicked on a part. value is the path up to there, or an empty text for the first part. Not called after update." },
        { name: "separator", description: "What divides the parts of the path, a text or an array of them. Without it both slashes." },
        { name: "keepSeparator", description: "true: the path that onChange brings ends with the separator, as a category does: “release:”." },
        { name: "size", description: "“small” for smaller text. In a small toolbar it is small by itself." },
        { name: "disabled", description: "true: it only shows the place." },
        { name: "label", description: "A name for a screen reader." },
        { name: "focus()", description: "Goes to the last part, the place where the user is. Shift and Tab lead from there to the parts above it." },
        { name: "update({ … }), dispose()", description: "Changes the options that are given; ends it." },
    ],
    examples: [
        {
            title: "In a toolbar, above the content of a folder",
            note: "A double click on a folder goes into it",
            html: `
<section class="pk-panel" style="width: 380px; height: 220px">
    <div class="pk-toolbar">
        <button class="pk-icon-button pk-push" title="New folder" aria-label="New folder"><svg data-icon="new-folder"></svg></button>
    </div>
    <div class="pk-panel-body" data-flush></div>
</section>`,
            script: `
const folders = {
    "": ["reports", "stations", "notes.md"],
    "reports": ["2025", "2026", "summary.html"],
    "reports/2025": ["autumn.csv", "winter.csv"],
    "reports/2026": ["spring.csv", "summer.csv"],
    "stations": ["harbour.json", "lighthouse.json"],
};
const itemsOf = (folder) =>
    folders[folder].map((name) => {
        const path = folder ? folder + "/" + name : name;
        return { value: path, label: name, icon: folders[path] ? "folder" : "log" };
    });

const place = new Breadcrumb({
    label: "Folder",
    rootLabel: "Weather",
    value: "reports/2026",
    onChange: (folder) => files.update({ items: itemsOf(folder) }),
});
const files = new List({
    label: "Files",
    items: itemsOf(place.value),
    onOpenItem: ({ value }) => {
        if (!folders[value]) return;
        place.update({ value });
        files.update({ items: itemsOf(value) });
    },
});
root.querySelector(".pk-toolbar").prepend(place.mount());
root.querySelector(".pk-panel-body").append(files.mount());`,
        },
        {
            title: "Too little room",
            note: "The first parts are in the menu at the start. A last part that is still too long has a tooltip",
            html: `
<div class="place" style="width: 380px"></div>
<div class="place" style="width: 230px"></div>
<div class="place" style="width: 120px"></div>`,
            script: `
for (const element of root.querySelectorAll(".place")) {
    const place = new Breadcrumb({ label: "Folder", value: "D:\\\\weather\\\\reports\\\\2026\\\\stations by the sea" });
    element.append(place.mount());
}`,
        },
        {
            title: "Another separator, small, disabled",
            html: `
<div class="tags"></div>
<div class="small"></div>
<div class="disabled"></div>
<span class="result"></span>`,
            script: `
const result = root.querySelector(".result");
const tags = new Breadcrumb({
    label: "Tag",
    rootLabel: "Tags",
    value: "station:sea:harbour",
    separator: ":",
    keepSeparator: true,
    onChange: (value) => (result.textContent = "Tag: " + (value || "all")),
});
const small = new Breadcrumb({ label: "Request", rootLabel: "Requests", value: "Stations/Changes/Add a station", size: "small" });
const disabled = new Breadcrumb({ label: "Folder", rootLabel: "Weather", value: "reports/2026", disabled: true });
root.querySelector(".tags").append(tags.mount());
root.querySelector(".small").append(small.mount());
root.querySelector(".disabled").append(disabled.mount());`,
        },
    ],
};

import type { Story } from "@persephone-ui/core/stories";

export const categoryList: Story = {
    id: "category-list",
    name: "Category list",
    summary: "Names by which something beside it is filtered, with the number of what each one holds: tags, senders, kinds.",
    rules: [
        "It makes its items from names: “release/1.0” and “release/1.1” are two names in the category “release/”.",
        "A click on a category selects all in it, and shows what is in it. The arrow, or the left key, goes back; what is selected stays.",
        "Filter with isInCategory(name, value). It knows names, categories, and the first item, which stands for all.",
        "It is for a narrow panel, because it shows one level at a time. To see several levels take a tree; for names without a number, a list may do.",
        "When no name has a category, set separator: null, so that a slash in a name means nothing.",
        "Everything that a list has works here too: search, context menu, compact, size, loading. See List.",
        "Give every category list a label.",
    ],
    exports: ["CategoryList", "CategoryListProps", "CategoryItem", "isInCategory"],
    apiTitle: "Options and members, besides those of a list",
    api: [
        { name: "names", description: "All names, in any order, also several times. The list sorts them. It takes the place of items." },
        { name: "value", description: "The selected name; a category, which ends with the separator; or an empty text for all. list.value is always the current one." },
        { name: "onChange(value)", description: "The user has selected another one. Not called after update." },
        { name: "countOf(value)", description: "Returns the number at the right end of a row, for a name, a category and “” for all. undefined shows none." },
        { name: "separator", description: "What ends a category within a name; “/” without it. null: no categories." },
        { name: "rootLabel", description: "The first item, which stands for all. Without it “All”." },
        { name: "isInCategory(name, value, separator)", description: "A function of the kit: whether a name belongs to what is selected. The separator is “/” without it, null for none." },
        { name: "Keys", description: "As in a list, and: right goes into a category without selecting it, left goes back. Enter does both." },
    ],
    examples: [
        {
            title: "Tags beside what they filter",
            note: "The breadcrumb above shows the same place",
            layout: "row",
            html: `
<section class="pk-panel" style="width: 220px; height: 280px">
    <header class="pk-panel-header"><h3 class="pk-panel-title">Tags</h3></header>
    <div class="pk-panel-body" data-flush></div>
</section>
<section class="pk-panel" style="width: 340px; height: 280px">
    <header class="pk-panel-header"></header>
    <div class="pk-panel-body" data-flush></div>
</section>`,
            script: `
const pages = [
    { name: "Harbour of Odesa", tags: ["place:sea", "favourite"] },
    { name: "Lighthouse", tags: ["place:sea", "kind:station"] },
    { name: "Lviv, castle hill", tags: ["place:city:centre", "kind:station"] },
    { name: "Lviv, airport", tags: ["place:city:airport", "kind:station", "favourite"] },
    { name: "Hoverla", tags: ["place:mountains"] },
    { name: "Warnings for today", tags: ["kind:news", "favourite"] },
    { name: "How a barometer works", tags: ["to read"] },
];
const pagesIn = (value) => pages.filter((page) => value === "" || page.tags.some((tag) => isInCategory(tag, value, ":")));
const [left, right] = root.querySelectorAll(".pk-panel");
const show = (value) => {
    tags.update({ value });
    place.update({ value });
    found.update({ items: pagesIn(value).map((page) => ({ value: page.name, label: page.name, icon: "bookmark" })) });
};

const tags = new CategoryList({
    label: left.querySelector("h3"),
    names: pages.flatMap((page) => page.tags),
    separator: ":",
    countOf: (value) => pagesIn(value).length,
    onChange: show,
});
const place = new Breadcrumb({ label: "Tag", rootLabel: "All pages", separator: ":", keepSeparator: true, onChange: show });
const found = new List({ label: "Pages" });
left.querySelector(".pk-panel-body").append(tags.mount());
right.querySelector(".pk-panel-header").append(place.mount());
right.querySelector(".pk-panel-body").append(found.mount());
show("place:");`,
        },
        {
            title: "Without categories, and with a search",
            html: `
<section class="pk-panel" style="width: 240px; height: 260px">
    <div class="pk-panel-body" data-flush></div>
</section>
<span class="result"></span>`,
            script: `
const counts = { "maps.example": 12, "news.example": 4, "radar.example": 31, "sea.example": 7, "stations.example": 118, "tides.example": 2 };
const sites = new CategoryList({
    label: "Sites",
    search: true,
    names: Object.keys(counts),
    separator: null,
    rootLabel: "All sites",
    countOf: (site) => (site === "" ? 174 : counts[site]),
    onChange: (site) => (root.querySelector(".result").textContent = "Selected: " + (site || "all")),
});
root.querySelector(".pk-panel-body").append(sites.mount());`,
        },
        {
            title: "Many names, compact",
            note: "The open category stays in view",
            html: `
<section class="pk-panel" style="width: 240px; height: 260px">
    <div class="pk-panel-body" data-flush></div>
</section>`,
            script: `
const areas = ["Coast", "Islands", "Lakes", "Mountains/North", "Mountains/South"];
const stations = new CategoryList({
    label: "Stations",
    compact: true,
    search: true,
    names: areas.flatMap((area) => Array.from({ length: 200 }, (_, index) => area + "/Station " + (index + 1))),
    value: "Mountains/South/",
});
root.querySelector(".pk-panel-body").append(stations.mount());`,
        },
    ],
};

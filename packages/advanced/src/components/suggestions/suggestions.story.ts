import type { Story } from "@persephone-ui/core/stories";

export const suggestions: Story = {
    id: "suggestions",
    name: "Suggestions",
    summary: "A list below an input of the page, with what the user may mean, while anything else can be typed too: earlier searches, addresses, names.",
    rules: [
        "First look whether a component has it already: a select, when only an item of the list can be chosen; a path input; a tags input.",
        "It isn't the field, only what is below it. The page says when it opens, and what Enter does with the text.",
        "Call open() when the user clicks into the input, after every change of the text, and with the first arrow down. It opens only when it finds something, and closes when it doesn't.",
        "It closes by itself when the input loses the focus, with Escape and with a click somewhere else. The page closes it when it takes what is typed or picked.",
        "Enter is for the page until the user goes to an item with the arrow keys: ask isAtItem. Listen for keys before the first open(), and call preventDefault() for a key that you have used.",
        "Make it once for an input, and give new items with update({ items }).",
    ],
    exports: ["Suggestions", "SuggestionsProps"],
    apiTitle: "Options and members",
    api: [
        { name: "input", description: "The <input> in which the user types. It keeps the focus; arrow keys, Page up and down, and Enter work in the list. It can't be changed later." },
        { name: "field", description: "The element around the input, when that is only a part of the field: the list stands below it and is as wide." },
        { name: "items", description: "As for a list: value, label, name, icon, trailing, tooltip, disabled, section. undefined: the input has no suggestions at all, and a screen reader doesn't announce any." },
        { name: "words()", description: "What to look for in the items, an array. Without it the words in the input. Return [] to show all, for example while the input has the present address and the user hasn't typed yet." },
        { name: "value", description: "The value of the item that is in the field already. It is marked and in view, but Enter is still for the page." },
        { name: "onPick(item)", description: "The user has chosen an item, with a click or Enter. The list stays open, so that one can go on to the next items; otherwise call close()." },
        { name: "takesFirst", description: "true: Enter takes the first item that is found, and when there is none, “Nothing found” stands there. For a field in which only items can be entered." },
        { name: "header", description: "An element above the items, for example a pk-panel-header with a title and a button. A click there leaves the focus in the input." },
        { name: "onClose(reason)", description: "Called after it closed, with the reason, as for a popover." },
        { name: "label", description: "The element with the label of the field, or its name." },
        { name: 'size: "small"', description: "Smaller rows, for a small input." },
        { name: "maxRows", description: "Height at most. 10 without it." },
        { name: "open(), close(), isOpen", description: "open() while it is open looks again for what stands in the input now." },
        { name: "isAtItem", description: "Whether the user has gone to an item. Arrow up on the first one goes back to the text." },
        { name: "goToValue()", description: "Goes to the item with value, as the first arrow key would. Returns whether it did." },
        { name: "pickActive()", description: "Takes the item that the user has gone to, for another key than Enter, such as Tab." },
        { name: "update({ … }), dispose()", description: "Changes the options that are given; ends it. It has no mount()." },
    ],
    examples: [
        {
            title: "A search with the earlier ones",
            note: "Click into it, type, or press arrow down",
            html: `
<label class="pk-input" style="width: 340px"><svg data-icon="search"></svg><input type="text" placeholder="Search the measurements" aria-label="Search"></label>
<header class="pk-panel-header" hidden><h3 class="pk-panel-title">Earlier searches</h3><button class="pk-button pk-push" data-size="small" data-variant="quiet">Clear</button></header>
<span class="result"></span>`,
            script: `
const [field, header, result] = root.children;
const input = field.querySelector("input");
let searches = ["wind harbour", "storm 2025", "wave height", "wind castle", "tides north", "fog airport"];
const toItems = () => searches.map((text) => ({ value: text, label: text, icon: "history" }));

header.remove();
header.hidden = false;
const suggestions = new Suggestions({ input, field, header, label: "Earlier searches", items: toItems(), onPick: (item) => search(item.label) });

function search(text) {
    suggestions.close();
    input.value = text;
    if (!text) return;
    result.textContent = "Searched for: " + text;
    searches = [text, ...searches.filter((other) => other !== text)];
    suggestions.update({ items: toItems() });
}
input.addEventListener("mousedown", () => suggestions.open());
input.addEventListener("input", () => suggestions.open());
input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !suggestions.isAtItem) search(input.value.trim());
    else if (event.key === "ArrowDown" && !suggestions.isOpen) suggestions.open();
    else return;
    event.preventDefault();
});
header.querySelector("button").onclick = () => {
    searches = [];
    suggestions.update({ items: [] });
};`,
        },
        {
            title: "A name that has to exist",
            note: "Enter takes the first one that is found",
            html: `
<div class="pk-field" style="width: 260px"><span class="pk-field-label">Go to station</span><input class="pk-input" type="text"></div>
<span class="result"></span>`,
            script: `
const [field, result] = root.children;
const [label, input] = field.children;
const names = ["Harbour", "Lighthouse", "Castle", "Airport", "Old harbour", "University"];
const suggestions = new Suggestions({
    input,
    label,
    takesFirst: true,
    items: names.map((name) => ({ value: name, label: name, icon: "globe" })),
    onPick: (item) => {
        suggestions.close();
        input.value = "";
        result.textContent = "Station: " + item.label;
    },
});
for (const type of ["mousedown", "input"]) input.addEventListener(type, () => suggestions.open());`,
        },
    ],
};

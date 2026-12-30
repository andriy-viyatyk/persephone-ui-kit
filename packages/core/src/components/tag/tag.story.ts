import { pressable } from "../button/button.story.js";
import type { Story } from "../../story.js";

export const tag: Story = {
    id: "tag",
    name: "Tag",
    summary: "A word or a number that belongs to the thing beside it: a state, a kind, a count. On a <button> it is a filter that is on or off.",
    rules: [
        "One or two words. A sentence is a text, not a tag.",
        "A tone only for a state: success, warning, danger, info. A kind or a count has none, or the colours lose their meaning.",
        "The word says the state, the colour only repeats it: “Failed”, not a red “Tests”.",
        "Not for an action. A tag that does something other than filter is a button.",
        "A tag that can be removed is a <span> with a pk-tag-remove button in it, whose aria-label names the tag.",
        "For tags that the user types, take a tags input.",
    ],
    api: [
        { name: "pk-tag", description: "On a <span>, or on a <button> for a filter." },
        { name: "data-tone", description: "success, warning, danger or info." },
        { name: 'aria-pressed="true"', description: "On a <button>: the filter is on." },
        { name: "pk-tag-remove", description: "On a <button> with the icon close, at the end of the tag." },
        { name: "pk-tag-text", description: "On a <span> around a long text: it is cut off when there is no room." },
        { name: "disabled", description: "On a <button>, as in HTML." },
    ],
    examples: [
        {
            title: "States",
            layout: "row",
            html: `
<span class="pk-tag" data-tone="success">Passed</span>
<span class="pk-tag" data-tone="warning">Slow</span>
<span class="pk-tag" data-tone="danger">Failed</span>
<span class="pk-tag" data-tone="info">New</span>
<span class="pk-tag" data-tone="success"><svg data-icon="check"></svg>Passed</span>
<span class="pk-tag" data-tone="danger"><span class="pk-dot"></span>Offline</span>`,
        },
        {
            title: "Kinds and counts",
            layout: "row",
            html: `
<span>notes.md</span>
<span class="pk-tag">Markdown</span>
<span class="pk-tag"><svg data-icon="git"></svg>main</span>
<span class="pk-tag">3</span>
<span class="pk-tag">128</span>`,
        },
        {
            title: "Filters",
            note: "Buttons",
            layout: "row",
            html: `
<button class="pk-tag" aria-pressed="true">Open</button>
<button class="pk-tag" aria-pressed="false">Closed</button>
<button class="pk-tag" aria-pressed="false">Mine</button>
<button class="pk-tag" aria-pressed="false" disabled>Archived</button>`,
            run: pressable,
        },
        {
            title: "Can be removed",
            layout: "row",
            html: `
<span class="pk-tag">*.ts<button class="pk-tag-remove" aria-label="Remove *.ts" title="Remove"><svg data-icon="close"></svg></button></span>
<span class="pk-tag">*.css<button class="pk-tag-remove" aria-label="Remove *.css" title="Remove"><svg data-icon="close"></svg></button></span>
<span class="pk-tag" data-tone="warning">node_modules<button class="pk-tag-remove" aria-label="Remove node_modules" title="Remove"><svg data-icon="close"></svg></button></span>`,
            script: `
root.addEventListener("click", (event) => {
    event.target.closest(".pk-tag-remove")?.closest(".pk-tag").remove();
});`,
        },
        {
            title: "Too long",
            html: `
<div style="width: 220px">
    <span class="pk-tag"><svg data-icon="git"></svg><span class="pk-tag-text">feature/forecast-for-two-weeks</span></span>
</div>`,
        },
    ],
};

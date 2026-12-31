import type { Story } from "../../story.js";

export const dot: Story = {
    id: "dot",
    name: "Dot",
    summary: "The smallest sign of a state: connected, running, something new. Stands before a text, or in the corner of an icon button.",
    rules: [
        "Never a colour alone: a text beside it says what it means. Where there is no room, give the dot role=\"img\", an aria-label and a title.",
        "Without a tone it is grey: off, unknown, not connected.",
        "On an icon button also change its title, for example to “Settings, update available”.",
    ],
    api: [
        { name: "pk-dot", description: "On an empty <span>. In a pk-icon-button it goes to the corner; alone in it, it stands in the middle, for a button that changes a colour." },
        { name: "data-tone", description: "success, warning, danger or info. In a tag it has the tone of the tag." },
        { name: 'data-size="large"', description: "12 px instead of 8, for a colour that the user has chosen." },
        { name: "--pk-tone", description: "Another colour, only for one that the user has chosen: style=\"--pk-tone: #b48ead\"." },
    ],
    examples: [
        {
            title: "With a text",
            html: `
<span><span class="pk-dot" data-tone="success"></span> Connected</span>
<span><span class="pk-dot" data-tone="warning"></span> Connecting</span>
<span><span class="pk-dot" data-tone="danger"></span> Failed</span>
<span><span class="pk-dot" data-tone="info"></span> Update available</span>
<span><span class="pk-dot"></span> Not connected</span>`,
        },
        {
            title: "On an icon button",
            layout: "row",
            html: `
<button class="pk-icon-button" aria-label="Settings, update available" title="Settings, update available"><svg data-icon="settings"></svg><span class="pk-dot" data-tone="info"></span></button>
<button class="pk-icon-button" aria-label="Log, with errors" title="Log, with errors"><svg data-icon="log"></svg><span class="pk-dot" data-tone="danger"></span></button>`,
        },
        {
            title: "Colours of the user",
            layout: "row",
            html: `
<span><span class="pk-dot" data-size="large" style="--pk-tone: #b48ead"></span> Home</span>
<span><span class="pk-dot" data-size="large" style="--pk-tone: #d08770"></span> Garden</span>`,
        },
    ],
};

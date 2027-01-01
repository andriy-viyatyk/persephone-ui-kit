import { pressable } from "../button/button.story.js";
import type { Story } from "../../story.js";

export const toolbar: Story = {
    id: "toolbar",
    name: "Toolbar",
    summary: "A row of controls for what is below it: the first thing in a panel, a panel of its own, or a status bar at the bottom.",
    rules: [
        "Most used first, from left to right. Settings and the like go to the right end with pk-push.",
        "Icon buttons for what everybody knows; one or two buttons with a text for what matters most.",
        "Put a pk-separator between groups that have nothing to do with each other, not between single buttons.",
        "A panel with a title has a pk-panel-header, and a few actions fit into it. Take a toolbar when there is no title, or as a second row below the header.",
        "With data-size=\"small\" on the toolbar all controls in it are small. Don't set it on each of them.",
    ],
    api: [
        { name: "pk-toolbar", description: "The row. When it is too narrow, it takes a second one. To keep it in one line, set flex-wrap: nowrap, and on what may get shorter, such as a title or a search, flex: 0 1 auto and min-width: 0. role=\"toolbar\" and an aria-label name it." },
        { name: 'data-size="small"', description: "32 px high instead of 38, and small controls in it. For tools with little room." },
        { name: "pk-push", description: "On a control in it: this one and all after it go to the right end." },
        { name: "pk-separator", description: "On an empty <span>: a line between two groups." },
        { name: "pk-panel-title", description: "On a text in it that is the title." },
        { name: "pk-toolbar-text", description: "On any other text in it, for example in a status bar." },
        { name: "pk-input", description: "In a toolbar it is 220 px wide. For another width set flex on it, for example style=\"flex: 1\" for all the room that is left." },
    ],
    examples: [
        {
            title: "At the top of a panel",
            layout: "page",
            html: `
<section class="pk-panel">
    <div class="pk-toolbar" role="toolbar" aria-label="Changes">
        <div class="pk-segments" role="radiogroup" aria-label="Show">
            <label><input type="radio" name="toolbar-show" checked>Changes</label>
            <label><input type="radio" name="toolbar-show">Branches</label>
        </div>
        <span class="pk-separator"></span>
        <div class="pk-split-button">
            <button class="pk-button"><svg data-icon="download"></svg>Pull</button>
            <button class="pk-button" aria-label="More ways to pull" title="More ways to pull" aria-haspopup="menu"><svg data-icon="chevron-down"></svg></button>
        </div>
        <button class="pk-button"><svg data-icon="upload"></svg>Push</button>
        <label class="pk-input pk-push">
            <svg data-icon="search"></svg>
            <input type="search" placeholder="Find a file" aria-label="Find a file">
        </label>
        <button class="pk-icon-button" aria-label="Refresh" title="Refresh"><svg data-icon="refresh"></svg></button>
    </div>
    <div class="pk-panel-body">3 files changed</div>
</section>`,
        },
        {
            title: "Small, and a status bar",
            layout: "page",
            html: `
<section class="pk-panel">
    <div class="pk-toolbar" data-size="small" role="toolbar" aria-label="Editor">
        <button class="pk-button" data-variant="primary"><svg data-icon="run"></svg>Run</button>
        <button class="pk-icon-button" aria-label="Stop" title="Stop" disabled><svg data-icon="stop"></svg></button>
        <span class="pk-separator"></span>
        <button class="pk-icon-button" aria-pressed="true" aria-label="Wrap lines" title="Wrap lines"><svg data-icon="wrap-text"></svg></button>
        <button class="pk-icon-button" aria-pressed="false" aria-label="Show log" title="Show log"><svg data-icon="log"></svg></button>
        <div class="pk-segments pk-push" role="radiogroup" aria-label="Language">
            <label><input type="radio" name="toolbar-language" checked>TypeScript</label>
            <label><input type="radio" name="toolbar-language">JavaScript</label>
        </div>
    </div>
    <div class="pk-panel-body">const answer = 42;</div>
    <div class="pk-toolbar" data-size="small">
        <span class="pk-toolbar-text">Line 1, column 19</span>
        <span class="pk-toolbar-text pk-push">UTF-8</span>
        <span class="pk-separator"></span>
        <span class="pk-toolbar-text">18 characters</span>
    </div>
</section>`,
            run: pressable,
        },
        {
            title: "A panel of its own, with a title",
            layout: "page",
            html: `
<section class="pk-panel">
    <div class="pk-toolbar" role="toolbar" aria-label="Weather stations">
        <h3 class="pk-panel-title">Weather stations</h3>
        <button class="pk-button pk-push"><svg data-icon="plus"></svg>Add station</button>
        <button class="pk-icon-button" aria-label="Settings" title="Settings"><svg data-icon="settings"></svg></button>
    </div>
</section>`,
        },
    ],
};

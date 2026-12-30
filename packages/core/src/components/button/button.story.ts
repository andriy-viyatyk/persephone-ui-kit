import type { Story } from "../../story.js";

export const button: Story = {
    id: "button",
    name: "Button",
    summary: "Starts an action. A class on a normal <button>; a link that looks like a button takes the same class on <a>.",
    rules: [
        "At most one primary button on a page or in a dialog: the thing most people came to do.",
        "The text is a verb: Save, Run, Add file. Not OK or Submit.",
        "Danger is for what can't be undone. Cancel next to it is a normal button.",
        "Use an icon when it helps to find the button again, not on every button.",
    ],
    api: [
        { name: "pk-button", description: "The button." },
        { name: 'data-variant="primary"', description: "The main action." },
        { name: 'data-variant="quiet"', description: "No ground until the mouse is over it, for actions that matter less." },
        { name: 'data-variant="danger"', description: "Deletes or discards something." },
        { name: 'data-size="small"', description: "24 px high, for a dense toolbar." },
        { name: 'data-size="large"', description: "32 px high, for the one main action of an empty page or a dialog." },
        { name: 'aria-pressed="true"', description: "Switched on, for a button that turns something on and off." },
        { name: "disabled", description: "As in HTML." },
    ],
    examples: [
        {
            title: "Variants",
            layout: "row",
            html: `
<button class="pk-button" data-variant="primary">Save</button>
<button class="pk-button">Compare</button>
<button class="pk-button" data-variant="quiet">Cancel</button>
<button class="pk-button" data-variant="danger">Delete</button>`,
        },
        {
            title: "With icon",
            layout: "row",
            html: `
<button class="pk-button" data-variant="primary"><svg data-icon="run"></svg>Run</button>
<button class="pk-button"><svg data-icon="new-file"></svg>New file</button>
<button class="pk-button" data-variant="quiet"><svg data-icon="refresh"></svg>Refresh</button>
<button class="pk-button" data-variant="danger"><svg data-icon="delete"></svg>Delete</button>`,
        },
        {
            title: "Sizes",
            layout: "row",
            html: `
<button class="pk-button" data-size="small"><svg data-icon="copy"></svg>Small</button>
<button class="pk-button"><svg data-icon="copy"></svg>Normal</button>
<button class="pk-button" data-size="large"><svg data-icon="copy"></svg>Large</button>`,
        },
        {
            title: "On and off",
            layout: "row",
            html: `
<button class="pk-button" aria-pressed="true"><svg data-icon="wrap-text"></svg>Wrap lines</button>
<button class="pk-button" aria-pressed="false"><svg data-icon="log"></svg>Show log</button>`,
            run: pressable,
        },
        {
            title: "Disabled",
            layout: "row",
            html: `
<button class="pk-button" data-variant="primary" disabled>Save</button>
<button class="pk-button" disabled><svg data-icon="paste"></svg>Paste</button>`,
        },
    ],
};

/** A click on a button with aria-pressed switches it. */
export function pressable(root: HTMLElement): void {
    root.addEventListener("click", (event) => {
        const pressed = (event.target as Element).closest("[aria-pressed]");
        pressed?.setAttribute("aria-pressed", String(pressed.getAttribute("aria-pressed") !== "true"));
    });
}

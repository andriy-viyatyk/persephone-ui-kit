import type { Story } from "../../story.js";

export const spinner: Story = {
    id: "spinner",
    name: "Spinner",
    summary: "Something is going on, and nobody knows how long it takes. Stands where the result will be, or in the button that started it.",
    rules: [
        "Only when it takes longer than half a second. A spinner that flashes is worse than none.",
        "When it is known how much is done, take a progress bar.",
        "With a text that says what is going on. Without one it needs role=\"status\" and an aria-label.",
        "In a button it takes the place of the icon, and the button is disabled for that time.",
    ],
    api: [
        { name: "pk-spinner", description: "On an empty <span>. As large as an icon, in the colour of the text around it." },
        { name: 'data-size="large"', description: "32 px, in the middle of an empty panel." },
    ],
    examples: [
        {
            title: "With a text",
            layout: "row",
            html: `
<span role="status"><span class="pk-spinner"></span> Looking for stations</span>`,
        },
        {
            title: "In a button",
            note: "Click to start",
            layout: "row",
            html: `
<button class="pk-button" data-variant="primary"><svg data-icon="save"></svg>Save</button>`,
            script: `
const button = root.querySelector("button");
const atRest = [...button.childNodes];
button.onclick = () => {
    const spinner = document.createElement("span");
    spinner.className = "pk-spinner";
    button.replaceChildren(spinner, "Saving");
    button.disabled = true;
    setTimeout(() => {
        button.replaceChildren(...atRest);
        button.disabled = false;
    }, 2000);
};`,
        },
        {
            title: "Large, in an empty panel",
            layout: "page",
            html: `
<section class="pk-panel" style="height: 120px; place-content: center; align-items: center">
    <span class="pk-spinner" data-size="large" role="status" aria-label="Loading"></span>
</section>`,
        },
    ],
};

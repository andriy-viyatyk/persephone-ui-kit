import type { Story } from "../../story.js";

export const checkbox: Story = {
    id: "checkbox",
    name: "Checkbox",
    summary: "Yes or no, or any number of things out of a few. A class on <input type=\"checkbox\">.",
    rules: [
        "For what is saved or sent later with the rest of a form. What works at once is a switch.",
        "Put it in a <label class=\"pk-choice\">, so that a click on the text counts. Without a text, in a row of a list, give it aria-label.",
        "The text says what happens when it is on: “Follow redirects”, not “Don't follow redirects”.",
    ],
    api: [
        { name: "pk-checkbox", description: "On the <input type=\"checkbox\">." },
        { name: "pk-choice", description: "On the <label> around the input and its text." },
        { name: "pk-choices", description: "Around several of them, on a <fieldset>: below each other, with a <legend>." },
        { name: 'data-layout="row"', description: "On pk-choices: beside each other." },
        { name: "indeterminate", description: "Some of the things below it are on. Only a script can set it: input.indeterminate = true." },
        { name: 'aria-invalid="true"', description: "It has to be on, and isn't." },
        { name: "checked, disabled", description: "As in HTML." },
    ],
    examples: [
        {
            title: "With text",
            html: `
<div class="pk-choices">
    <label class="pk-choice"><input type="checkbox" class="pk-checkbox" checked>Follow redirects</label>
    <label class="pk-choice"><input type="checkbox" class="pk-checkbox">Check the certificate</label>
    <label class="pk-choice"><input type="checkbox" class="pk-checkbox" checked disabled>Keep the history</label>
    <label class="pk-choice"><input type="checkbox" class="pk-checkbox" disabled>Send cookies</label>
</div>`,
        },
        {
            title: "With hint",
            note: "The text and the hint are in one <span>.",
            html: `
<label class="pk-choice">
    <input type="checkbox" class="pk-checkbox" checked>
    <span>Watch the folder<span class="pk-field-hint">New files appear in the list at once. Uses more memory in large folders.</span></span>
</label>`,
        },
        {
            title: "All, some or none",
            html: `
<div class="pk-choices">
    <label class="pk-choice"><input type="checkbox" class="pk-checkbox" data-all>All columns</label>
    <label class="pk-choice"><input type="checkbox" class="pk-checkbox" checked>Name</label>
    <label class="pk-choice"><input type="checkbox" class="pk-checkbox">Size</label>
    <label class="pk-choice"><input type="checkbox" class="pk-checkbox">Changed</label>
</div>`,
            run(root) {
                const [all, ...others] = root.querySelectorAll("input");
                const show = () => {
                    const on = others.filter((input) => input.checked).length;
                    all!.checked = on === others.length;
                    all!.indeterminate = on > 0 && on < others.length;
                };
                root.addEventListener("change", (event) => {
                    if (event.target === all) for (const input of others) input.checked = all!.checked;
                    show();
                });
                show();
            },
        },
        {
            title: "Beside each other",
            html: `
<fieldset class="pk-choices" data-layout="row">
    <legend class="pk-field-label">Search in</legend>
    <label class="pk-choice"><input type="checkbox" class="pk-checkbox" checked>Names</label>
    <label class="pk-choice"><input type="checkbox" class="pk-checkbox" checked>Content</label>
    <label class="pk-choice"><input type="checkbox" class="pk-checkbox">Comments</label>
</fieldset>`,
        },
        {
            title: "Must be on",
            html: `
<label class="pk-choice">
    <input type="checkbox" class="pk-checkbox" aria-invalid="true">
    <span>I have saved the recovery key<span class="pk-field-error">Save the key first. Without it the file can't be opened again.</span></span>
</label>`,
        },
    ],
};

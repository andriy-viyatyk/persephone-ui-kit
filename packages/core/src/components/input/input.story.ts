import type { Story } from "../../story.js";

export const input: Story = {
    id: "input",
    name: "Input",
    summary: "A line of text, or a <textarea> for several. With a label, a hint and an error when it is part of a form.",
    rules: [
        "In a form every input has a label above it. A placeholder is an example, never the label.",
        "An error says what to do: “Use a number from 1 to 65535”, not “Invalid value”.",
        "An input is as wide as its container; the container decides.",
        "To put an icon or a button inside, move pk-input from the <input> to a box around it.",
    ],
    api: [
        { name: "pk-input", description: "On <input>, on <textarea>, or on a <label> or <div> with an <input> in it." },
        { name: 'data-size="small"', description: "24 px high, for a dense toolbar." },
        { name: 'aria-invalid="true"', description: "On the <input>: the value is wrong." },
        { name: "disabled", description: "As in HTML." },
        { name: "pk-field", description: "Label, input and hint below each other." },
        { name: "pk-field-label", description: "The label." },
        { name: "pk-field-hint", description: "What to type, when the label can't say it." },
        { name: "pk-field-error", description: "What is wrong. It takes the place of the hint." },
    ],
    examples: [
        {
            title: "Text",
            html: `<input class="pk-input" placeholder="Name of the file" aria-label="File name">`,
        },
        {
            title: "With icon and button",
            html: `
<label class="pk-input">
    <svg data-icon="search"></svg>
    <input type="search" placeholder="Search in files" value="TODO" aria-label="Search in files">
    <button class="pk-icon-button" aria-label="Clear" title="Clear"><svg data-icon="close"></svg></button>
</label>`,
            run(root) {
                const text = root.querySelector("input")!;
                root.querySelector("button")!.addEventListener("click", (event) => {
                    event.preventDefault();
                    text.value = "";
                    text.focus();
                });
            },
        },
        {
            title: "In a form",
            html: `
<label class="pk-field">
    <span class="pk-field-label">Host</span>
    <input class="pk-input" value="localhost">
</label>
<label class="pk-field">
    <span class="pk-field-label">Folder</span>
    <input class="pk-input" placeholder="C:\\projects\\notes">
    <span class="pk-field-hint">Files in its subfolders are found too.</span>
</label>
<label class="pk-field">
    <span class="pk-field-label">Port</span>
    <input class="pk-input" value="80800" aria-invalid="true">
    <span class="pk-field-error">Use a number from 1 to 65535.</span>
</label>`,
        },
        {
            title: "Several lines",
            html: `<textarea class="pk-input" rows="3" aria-label="Notes">First line
Second line</textarea>`,
        },
        {
            title: "Small and disabled",
            html: `
<input class="pk-input" data-size="small" value="Small" aria-label="Small">
<input class="pk-input" value="Disabled" aria-label="Disabled" disabled>`,
        },
    ],
};

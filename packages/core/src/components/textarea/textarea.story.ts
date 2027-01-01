import type { Story } from "../../story.js";

export const textarea: Story = {
    id: "textarea",
    name: "Textarea",
    summary: "Text of several lines. It grows with the text, or is as high as its container. Always used instead of a <textarea>.",
    rules: [
        "Never use a <textarea>: its handle in the corner lets the user break the layout, and it doesn't grow with the text.",
        "In a form give it minRows, so that it looks like a place for several lines, and maxRows, so that a long text doesn't push the rest away.",
        "Use fill when the text is the main thing in its panel, for example notes or a message.",
        "Use singleLine for one value that can be too long for an input, for example an address: it wraps, and Enter adds no line.",
        "A <label> doesn't work around it. Use a <div class=\"pk-field\"> and give the element with the label as the option label.",
        "A <form> doesn't send it. Read value, or take the text from onChange.",
    ],
    exports: ["Textarea", "TextareaProps"],
    apiTitle: "Options and members",
    api: [
        { name: "value", description: "The text. As a member it is always the current one." },
        { name: "onChange", description: "Called with the text after every change by the user." },
        { name: "label", description: "The element with the label; or the name as text, when no label is shown." },
        { name: "placeholder", description: "An example, shown while it is empty." },
        { name: "minRows", description: "Height at least, in lines. Without it: one line." },
        { name: "maxRows", description: "Height at most, in lines; more text scrolls. Without it: no limit." },
        { name: "fill", description: "As high as its container, also when that changes. The container needs a height." },
        { name: "singleLine", description: "Wraps, but has no line breaks. They are taken out of a pasted text." },
        { name: "size", description: "“small”: small text, one line is 24 px high." },
        { name: "disabled", description: "Can't be used now." },
        { name: "readOnly", description: "Can be selected and copied, but not changed." },
        { name: "invalid", description: "The value is wrong. Say why in a pk-field-error." },
        { name: "mount()", description: "Builds it and returns its element, to put into the page." },
        { name: "update({ … })", description: "Changes the options that are given." },
        { name: "focus()", description: "Puts the caret into it." },
        { name: "dispose()", description: "When it is no longer needed, before its element is removed." },
        { name: "root", description: "Its element, for example to listen to keydown or paste; preventDefault() stops what the textarea does. It is the editable element itself, so the caret is that of the page: getSelection()." },
    ],
    examples: [
        {
            title: "Write at the caret",
            note: "For dictation, an emoji, a command. It is like typing: onChange hears it, and Ctrl+Z takes it back",
            html: `
<div class="pk-field" style="width: 320px">
    <span class="pk-field-label">Message</span>
</div>
<button class="pk-button time">Add the time</button>
<button class="pk-button command">/remind</button>`,
            script: `
const message = new Textarea({ label: root.querySelector(".pk-field-label"), value: "High water at ", minRows: 2 });
root.querySelector(".pk-field").append(message.mount());

function write(text) {
    message.focus(); // the caret is where it was
    document.execCommand("insertText", false, text);
}
function caretToEnd() {
    message.focus();
    getSelection().selectAllChildren(message.root);
    getSelection().collapseToEnd();
}

root.querySelector(".time").onclick = () => write("14:20 ");
root.querySelector(".command").onclick = () => {
    message.update({ value: "/remind " }); // another text, with the caret at its beginning
    caretToEnd();
};`,
        },
        {
            title: "Grows with the text",
            note: "3 to 8 lines",
            html: `
<div class="pk-field">
    <span class="pk-field-label">Description</span>
    <span class="pk-field-hint">Shown under the name of the board.</span>
</div>`,
            script: `
const label = root.querySelector(".pk-field-label");
const description = new Textarea({
    label,
    minRows: 3,
    maxRows: 8,
    placeholder: "What the board is for",
    value: "Shows the state of all stations.\\nPress Enter a few times to see it grow.",
    onChange: (text) => console.log(text),
});
label.after(description.mount());`,
        },
        {
            title: "As high as its container",
            html: `
<section class="pk-panel" style="height: 180px">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Notes</h3>
        <button class="pk-button pk-push" data-size="small" aria-pressed="false">Higher panel</button>
    </header>
    <div class="pk-panel-body"></div>
</section>`,
            script: `
const notes = new Textarea({ label: "Notes", fill: true, placeholder: "Write anything" });
root.querySelector(".pk-panel-body").append(notes.mount());

const higher = root.querySelector("button");
higher.onclick = () => {
    const isHigher = higher.getAttribute("aria-pressed") === "false";
    higher.setAttribute("aria-pressed", isHigher);
    root.querySelector(".pk-panel").style.height = isHigher ? "320px" : "180px";
};`,
        },
        {
            title: "One value that wraps",
            note: "Enter adds no line",
            html: "",
            script: `
const address = new Textarea({
    label: "Address",
    singleLine: true,
    value: "https://api.example.com/forecast?station=lviv&days=7&units=metric&fields=temperature,wind,rain",
});
root.append(address.mount());`,
        },
        {
            title: "Error",
            html: `
<div class="pk-field">
    <span class="pk-field-label">Headers</span>
    <span class="pk-field-error">Line 2 has no colon. Write “Name: value”.</span>
</div>`,
            script: `
const label = root.querySelector(".pk-field-label");
const headers = new Textarea({ label, minRows: 2, invalid: true, value: "Accept: application/json\\nX-Trace on" });
label.after(headers.mount());`,
        },
        {
            title: "Small, read-only and disabled",
            html: "",
            script: `
const small = new Textarea({ label: "Small", size: "small", value: "Small\\nwith two lines" });
const readOnly = new Textarea({ label: "Read-only", readOnly: true, value: "Read-only: select and copy me" });
const disabled = new Textarea({ label: "Disabled", disabled: true, value: "Disabled" });
root.append(small.mount(), readOnly.mount(), disabled.mount());`,
        },
    ],
};

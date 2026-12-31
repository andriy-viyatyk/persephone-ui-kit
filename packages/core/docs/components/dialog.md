---
title: "Dialog"
summary: "A window above the page, for a question or a form. Nothing else can be used until it is closed."
---

# Dialog

`import { ask, askText, Dialog } from "@persephone-ui/core";`

## Rules

- For a question take ask(), for one short text askText(). Both return the answer.
- Ask only when something is lost or can't be undone. Better than a question is an action that can be undone: see Notification.
- The title is the question itself, and the button says what happens: “Delete 3 stations?” with “Delete” and “Cancel”. Not “Are you sure?” with “Yes” and “No”.
- The main action is the first button and has the variant primary, or danger when it deletes. “Cancel” is a button without onClick, and the last one.
- Escape, the button in the header and a button without onClick only close the dialog. A click beside it doesn't, because what was entered would be lost.
- A value is wrong: say so at the field, and return false from onClick, so that the dialog stays.
- Enter in a field is the main action. The focus is in the first field, or, without fields, on the button that does nothing.
- What the user may want to look up on the page while filling it in isn't a dialog but a panel.

## Functions, options and members

- `ask({ title, text, action, … })`: Asks a question. Returns a promise: true when the user has chosen the action. Also danger, cancel (another text for “Cancel”), icon.
- `askText({ title, label, action, … })`: Asks for a text. Returns a promise with it, or with undefined when cancelled. Also value, placeholder, text, and check: a function that returns what is wrong with the value.
- `new Dialog({ … })`: For everything else, with the options below.
- `title, icon`: What stands in the header. The icon is a name or an element, also that of a button.
- `content`: An element, the content of a `<template>`, or a text. The dialog has the distances around it.
- `buttons`: A list of { label, onClick, variant, icon, disabled, atStart, name }. atStart puts one to the left; name is written as data-name.
- `Button: onClick`: The dialog closes after it, unless it returns false. When it returns a promise, the button waits and shows a spinner; when that fails, the dialog stays.
- `width, height`: In pixels. Without them the dialog is as large as its content, and never larger than the window.
- `onOpen, onClose`: Called after it opened, and after it closed for any reason.
- `onCancel`: The user wants to close it with Escape or the x. It stays open when this returns false, for example because something was changed.
- `open(), close(), isOpen`: What was entered is still there the next time it opens.
- `update({ … })`: Changes the options that are given, for example the buttons, also while it is open.

## Types

```ts
function ask(options: AskOptions): Promise<boolean>;

function askText(options: AskTextOptions): Promise<string | undefined>;

interface AskOptions {
    title: string;
    text?: string;
    action: string;
    danger?: boolean;
    cancel?: string;
    icon?: IconName;
}

interface AskTextOptions {
    label: string;
    value?: string;
    placeholder?: string;
    check?: (value: string) => string | undefined;
    title: string;
    text?: string;
    action: string;
    cancel?: string;
    icon?: IconName;
}

class Dialog {
    constructor(props: DialogProps);
    readonly isOpen: boolean;
    open(): void;
    close(): void;
    cancel(): void;
}

interface DialogProps {
    title: string;
    icon?: IconName | Element;
    content?: Node | string;
    buttons?: DialogButton[];
    width?: number;
    height?: number;
    onOpen?: () => void;
    onCancel?: () => unknown;
    onClose?: () => void;
}

interface DialogButton {
    label: string;
    onClick?: () => unknown;
    variant?: "primary" | "danger";
    icon?: IconName | Element;
    disabled?: boolean;
    atStart?: boolean;
    name?: string;
}
```

## Examples

### A question, and a name

```html
<button class="pk-button" data-variant="danger"><svg data-icon="delete"></svg>Delete station</button>
<button class="pk-button"><svg data-icon="rename"></svg>Rename</button>
<span class="result"></span>
```

```js
const [remove, rename] = root.querySelectorAll("button");
const result = root.querySelector(".result");
let name = "Lviv, airport";

remove.onclick = async () => {
    const isSure = await ask({
        title: "Delete “" + name + "”?",
        text: "Its measurements of the last 3 years are deleted too. This can't be undone.",
        action: "Delete",
        danger: true,
    });
    result.textContent = isSure ? "Deleted" : "Still there";
};

rename.onclick = async () => {
    const newName = await askText({
        title: "Rename station",
        label: "Name",
        value: name,
        action: "Rename",
        check: (value) => (value.trim() ? undefined : "A station needs a name."),
    });
    if (newName === undefined) return;
    name = newName;
    result.textContent = "Now it is “" + name + "”";
};
```

### A form

Saving takes a moment. The first time it fails

```html
<button class="pk-button" data-variant="primary"><svg data-icon="plus"></svg>Add station</button>
<template>
    <div style="display: grid; gap: 12px">
        <label class="pk-field">
            <span class="pk-field-label">Name</span>
            <input class="pk-input" placeholder="Lviv, airport">
        </label>
        <fieldset class="pk-choices" data-layout="row">
            <legend class="pk-field-label">Sends its data</legend>
            <label class="pk-choice"><input type="radio" class="pk-radio" name="sends" checked>Every hour</label>
            <label class="pk-choice"><input type="radio" class="pk-radio" name="sends">Every day</label>
        </fieldset>
        <span class="pk-field-error" role="alert"></span>
    </div>
</template>
```

```js
const content = root.querySelector("template").content;
const name = content.querySelector("input");
const error = content.querySelector(".pk-field-error");
let tries = 0;

async function save() {
    error.textContent = "";
    await new Promise((done) => setTimeout(done, 1200));
    if (++tries % 2) {
        error.textContent = "The server doesn't answer. Try again.";
        return false;
    }
    notify("Station added", { tone: "success" });
}

const add = new Dialog({
    title: "Add station",
    icon: "plus",
    content,
    width: 400,
    buttons: [
        { label: "Clear", atStart: true, onClick: () => ((name.value = ""), false) },
        { label: "Add", variant: "primary", onClick: save },
        { label: "Cancel" },
    ],
});
root.querySelector("button").onclick = () => add.open();
```

### Text that fills it, and a long one

```html
<button class="pk-button">Edit notes</button>
<button class="pk-button">What's new</button>
```

```js
const [edit, news] = root.querySelectorAll("button");

const notes = new Textarea({ label: "Notes", fill: true, value: "The station on the roof needs a new battery." });
const editor = new Dialog({
    title: "Notes",
    content: notes.mount(),
    width: 700,
    height: 360,
    buttons: [{ label: "Save", variant: "primary", onClick: () => console.log(notes.value) }, { label: "Cancel" }],
});
edit.onclick = () => editor.open();

const lines = Array.from({ length: 40 }, (_, i) => "Version 1." + (40 - i) + ": something works better than before");
const list = new Dialog({ title: "What's new", icon: "info", content: lines.join("\n"), buttons: [{ label: "Close" }] });
news.onclick = () => list.open();
```

---
title: "Textarea"
summary: "Text of several lines. It grows with the text, or is as high as its container. Always used instead of a <textarea>."
---

# Textarea

`import { Textarea } from "@persephone-ui/core";`

## Rules

- Never use a `<textarea>`: its handle in the corner lets the user break the layout, and it doesn't grow with the text.
- In a form give it minRows, so that it looks like a place for several lines, and maxRows, so that a long text doesn't push the rest away.
- Use fill when the text is the main thing in its panel, for example notes or a message.
- Use singleLine for one value that can be too long for an input, for example an address: it wraps, and Enter adds no line.
- A `<label>` doesn't work around it. Use a `<div class="pk-field">` and give the element with the label as the option label.
- A `<form>` doesn't send it. Read value, or take the text from onChange.

## Options and members

- `value`: The text. As a member it is always the current one.
- `onChange`: Called with the text after every change by the user.
- `label`: The element with the label; or the name as text, when no label is shown.
- `placeholder`: An example, shown while it is empty.
- `minRows`: Height at least, in lines. Without it: one line.
- `maxRows`: Height at most, in lines; more text scrolls. Without it: no limit.
- `fill`: As high as its container, also when that changes. The container needs a height.
- `singleLine`: Wraps, but has no line breaks. They are taken out of a pasted text.
- `size`: “small”: small text, one line is 24 px high.
- `disabled`: Can't be used now.
- `readOnly`: Can be selected and copied, but not changed.
- `invalid`: The value is wrong. Say why in a pk-field-error.
- `mount()`: Builds it and returns its element, to put into the page.
- `update({ … })`: Changes the options that are given.
- `focus()`: Puts the caret into it.
- `dispose()`: When it is no longer needed, before its element is removed.
- `root`: Its element, for example to listen to keydown or paste; preventDefault() stops what the textarea does. It is the editable element itself, so the caret is that of the page: getSelection().

## Types

```ts
class Textarea {
    constructor(props?: TextareaProps);
    readonly value: string;
    focus(): void;
}

interface TextareaProps {
    value?: string;
    onChange?: (value: string) => void;
    label?: HTMLElement | string;
    placeholder?: string;
    minRows?: number;
    maxRows?: number;
    fill?: boolean;
    singleLine?: boolean;
    size?: "small";
    disabled?: boolean;
    readOnly?: boolean;
    invalid?: boolean;
}
```

## Examples

### Write at the caret

For dictation, an emoji, a command. It is like typing: onChange hears it, and Ctrl+Z takes it back

```html
<div class="pk-field" style="width: 320px">
    <span class="pk-field-label">Message</span>
</div>
<button class="pk-button time">Add the time</button>
<button class="pk-button command">/remind</button>
```

```js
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
};
```

### Grows with the text

3 to 8 lines

```html
<div class="pk-field">
    <span class="pk-field-label">Description</span>
    <span class="pk-field-hint">Shown under the name of the board.</span>
</div>
```

```js
const label = root.querySelector(".pk-field-label");
const description = new Textarea({
    label,
    minRows: 3,
    maxRows: 8,
    placeholder: "What the board is for",
    value: "Shows the state of all stations.\nPress Enter a few times to see it grow.",
    onChange: (text) => console.log(text),
});
label.after(description.mount());
```

### As high as its container

```html
<section class="pk-panel" style="height: 180px">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Notes</h3>
        <button class="pk-button pk-push" data-size="small" aria-pressed="false">Higher panel</button>
    </header>
    <div class="pk-panel-body"></div>
</section>
```

```js
const notes = new Textarea({ label: "Notes", fill: true, placeholder: "Write anything" });
root.querySelector(".pk-panel-body").append(notes.mount());

const higher = root.querySelector("button");
higher.onclick = () => {
    const isHigher = higher.getAttribute("aria-pressed") === "false";
    higher.setAttribute("aria-pressed", isHigher);
    root.querySelector(".pk-panel").style.height = isHigher ? "320px" : "180px";
};
```

### One value that wraps

Enter adds no line

```js
const address = new Textarea({
    label: "Address",
    singleLine: true,
    value: "https://api.example.com/forecast?station=lviv&days=7&units=metric&fields=temperature,wind,rain",
});
root.append(address.mount());
```

### Error

```html
<div class="pk-field">
    <span class="pk-field-label">Headers</span>
    <span class="pk-field-error">Line 2 has no colon. Write “Name: value”.</span>
</div>
```

```js
const label = root.querySelector(".pk-field-label");
const headers = new Textarea({ label, minRows: 2, invalid: true, value: "Accept: application/json\nX-Trace on" });
label.after(headers.mount());
```

### Small, read-only and disabled

```js
const small = new Textarea({ label: "Small", size: "small", value: "Small\nwith two lines" });
const readOnly = new Textarea({ label: "Read-only", readOnly: true, value: "Read-only: select and copy me" });
const disabled = new Textarea({ label: "Disabled", disabled: true, value: "Disabled" });
root.append(small.mount(), readOnly.mount(), disabled.mount());
```

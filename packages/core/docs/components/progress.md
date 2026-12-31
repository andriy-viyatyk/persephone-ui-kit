---
title: "Progress bar"
summary: "How much of something is done. A class on the native <progress>."
---

# Progress bar

No script: classes on native elements.

## Rules

- With a text that says what is going on, and how much in numbers when that helps: “12 of 40 MB”.
- Without value it moves back to the start again and again: something is going on, but it isn't known how much is left. Set value as soon as it is known.
- The bar never goes back.
- When it is done, take it away or set the tone success; when it failed, the tone danger and a text with the reason.
- For the content of a panel put it into the panel, right after the header: there it is a thin line.

## Classes and attributes

- `pk-progress`: On a `<progress>`. Its width is that of its container.
- `value, max`: As in HTML. Without value it isn't known how much is left.
- `data-tone`: success, warning, danger or info. Without it: the accent.

## Examples

### With a label

```html
<label class="pk-field">
    <span class="pk-field-label">Downloading the map</span>
    <progress class="pk-progress" value="12" max="40"></progress>
    <span class="pk-field-hint">12 of 40 MB</span>
</label>
<label class="pk-field">
    <span class="pk-field-label">Connecting</span>
    <progress class="pk-progress"></progress>
</label>
```

### The end

```html
<label class="pk-field">
    <span class="pk-field-label">Download</span>
    <progress class="pk-progress" data-tone="success" value="1"></progress>
    <span class="pk-field-hint">Done</span>
</label>
<label class="pk-field">
    <span class="pk-field-label">Upload</span>
    <progress class="pk-progress" data-tone="danger" value="0.6"></progress>
    <span class="pk-field-error">The connection was lost. Try again.</span>
</label>
```

### In a panel

```html
<section class="pk-panel">
    <header class="pk-panel-header">
        <h3 class="pk-panel-title">Stations</h3>
        <button class="pk-button pk-push" data-size="small" aria-pressed="true">Loading</button>
    </header>
    <progress class="pk-progress" aria-label="Loading stations"></progress>
    <div class="pk-panel-body">Lviv, Odesa, Kharkiv</div>
</section>
```

```js
const button = root.querySelector("button");
button.onclick = () => {
    const progress = root.querySelector("progress");
    progress.hidden = !progress.hidden;
    button.setAttribute("aria-pressed", !progress.hidden);
};
```

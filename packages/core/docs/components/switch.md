---
title: "Switch"
summary: "Turns something on or off, and it works at once. A class on <input type=\"checkbox\" role=\"switch\">."
---

# Switch

No script: classes on native elements.

## Rules

- Only when the change works at once, as in settings. In a form with a Save button it is a checkbox.
- The text is the name of the thing and stays the same: “Word wrap”, not “Turn on word wrap”.
- In a list of settings the text comes first and the switches stand below each other at the right end.
- In a toolbar take a button with aria-pressed instead.

## Classes and attributes

- `pk-switch`: On the `<input type="checkbox">`. Give it role="switch" too.
- `pk-choice`: On the `<label>`. The order in the HTML is the order on the page.
- `pk-choices`: Around several of them: below each other, over the whole width.
- `checked, disabled`: As in HTML.

## Examples

### Settings

The text is in a `<span>` and comes first, so the switch goes to the right end.

```html
<div class="pk-choices">
    <label class="pk-choice"><span>Word wrap</span><input type="checkbox" role="switch" class="pk-switch" checked></label>
    <label class="pk-choice"><span>Line numbers</span><input type="checkbox" role="switch" class="pk-switch"></label>
    <label class="pk-choice">
        <span>Clipboard history<span class="pk-field-hint">Keeps the last 100 texts on this computer.</span></span>
        <input type="checkbox" role="switch" class="pk-switch" checked>
    </label>
</div>
```

### Before the text

```html
<label class="pk-choice"><input type="checkbox" role="switch" class="pk-switch" checked>Dark theme</label>
```

### Disabled

```html
<div class="pk-choices" data-layout="row">
    <label class="pk-choice"><input type="checkbox" role="switch" class="pk-switch" checked disabled>On</label>
    <label class="pk-choice"><input type="checkbox" role="switch" class="pk-switch" disabled>Off</label>
</div>
```

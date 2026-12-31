---
title: "Radio button"
summary: "One thing out of a few, all of them visible. A class on <input type=\"radio\">."
---

# Radio button

No script: classes on native elements.

## Rules

- For two to five choices whose texts need room. More than that is a select.
- One is always chosen from the start. If none is possible, make “None” a choice.
- All of a group have the same name; that makes them a group, also for the arrow keys.
- The group is a `<fieldset>` with a `<legend>` that asks the question.

## Classes and attributes

- `pk-radio`: On the `<input type="radio">`.
- `pk-choice`: On the `<label>` around the input and its text.
- `pk-choices`: On the `<fieldset>`: below each other.
- `data-layout="row"`: On pk-choices: beside each other.
- `checked, disabled`: As in HTML. On the `<fieldset>`, disabled counts for all.

## Examples

### Below each other

```html
<fieldset class="pk-choices">
    <legend class="pk-field-label">Delimiter</legend>
    <label class="pk-choice"><input type="radio" class="pk-radio" name="delimiter" checked>Comma</label>
    <label class="pk-choice"><input type="radio" class="pk-radio" name="delimiter">Semicolon</label>
    <label class="pk-choice"><input type="radio" class="pk-radio" name="delimiter">Tab</label>
    <label class="pk-choice"><input type="radio" class="pk-radio" name="delimiter" disabled>Other</label>
</fieldset>
```

### Beside each other

```html
<fieldset class="pk-choices" data-layout="row">
    <legend class="pk-field-label">Line endings</legend>
    <label class="pk-choice"><input type="radio" class="pk-radio" name="endings" checked>LF</label>
    <label class="pk-choice"><input type="radio" class="pk-radio" name="endings">CRLF</label>
</fieldset>
```

### With hints

```html
<fieldset class="pk-choices">
    <legend class="pk-field-label">When the file has changed on disk</legend>
    <label class="pk-choice">
        <input type="radio" class="pk-radio" name="changed" checked>
        <span>Ask<span class="pk-field-hint">Shows both versions beside each other.</span></span>
    </label>
    <label class="pk-choice">
        <input type="radio" class="pk-radio" name="changed">
        <span>Load it again<span class="pk-field-hint">Only when you have changed nothing yourself.</span></span>
    </label>
</fieldset>
```

### Disabled

```html
<fieldset class="pk-choices" data-layout="row" disabled>
    <legend class="pk-field-label">Encoding</legend>
    <label class="pk-choice"><input type="radio" class="pk-radio" name="encoding" checked>UTF-8</label>
    <label class="pk-choice"><input type="radio" class="pk-radio" name="encoding">UTF-16</label>
</fieldset>
```

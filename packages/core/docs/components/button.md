---
title: "Button"
summary: "Starts an action. A class on a normal <button>; a link that looks like a button takes the same class on <a>."
---

# Button

No script: classes on native elements.

## Rules

- At most one primary button on a page or in a dialog: the thing most people came to do.
- The text is a verb: Save, Run, Add file. Not OK or Submit.
- Danger is for what can't be undone. Cancel next to it is a normal button.
- Use an icon when it helps to find the button again, not on every button.

## Classes and attributes

- `pk-button`: The button.
- `data-variant="primary"`: The main action.
- `data-variant="quiet"`: No ground until the mouse is over it, for actions that matter less.
- `data-variant="danger"`: Deletes or discards something.
- `data-size="small"`: 24 px high, for a dense toolbar.
- `data-size="large"`: 32 px high, for the one main action of an empty page or a dialog.
- `aria-pressed="true"`: Switched on, for a button that turns something on and off.
- `disabled`: As in HTML.

## Examples

### Variants

```html
<button class="pk-button" data-variant="primary">Save</button>
<button class="pk-button">Compare</button>
<button class="pk-button" data-variant="quiet">Cancel</button>
<button class="pk-button" data-variant="danger">Delete</button>
```

### With icon

```html
<button class="pk-button" data-variant="primary"><svg data-icon="run"></svg>Run</button>
<button class="pk-button"><svg data-icon="new-file"></svg>New file</button>
<button class="pk-button" data-variant="quiet"><svg data-icon="refresh"></svg>Refresh</button>
<button class="pk-button" data-variant="danger"><svg data-icon="delete"></svg>Delete</button>
```

### Sizes

```html
<button class="pk-button" data-size="small"><svg data-icon="copy"></svg>Small</button>
<button class="pk-button"><svg data-icon="copy"></svg>Normal</button>
<button class="pk-button" data-size="large"><svg data-icon="copy"></svg>Large</button>
```

### On and off

```html
<button class="pk-button" aria-pressed="true"><svg data-icon="wrap-text"></svg>Wrap lines</button>
<button class="pk-button" aria-pressed="false"><svg data-icon="log"></svg>Show log</button>
```

### Disabled

```html
<button class="pk-button" data-variant="primary" disabled>Save</button>
<button class="pk-button" disabled><svg data-icon="paste"></svg>Paste</button>
```

---
title: "Spinner"
summary: "Something is going on, and nobody knows how long it takes. Stands where the result will be, or in the button that started it."
---

# Spinner

No script: classes on native elements.

## Rules

- Only when it takes longer than half a second. A spinner that flashes is worse than none.
- When it is known how much is done, take a progress bar.
- With a text that says what is going on. Without one it needs role="status" and an aria-label.
- In a button it takes the place of the icon, and the button is disabled for that time.

## Classes and attributes

- `pk-spinner`: On an empty `<span>`. As large as an icon, in the colour of the text around it.
- `data-size="large"`: 32 px, in the middle of an empty panel.

## Examples

### With a text

```html
<span role="status"><span class="pk-spinner"></span> Looking for stations</span>
```

### In a button

Click to start

```html
<button class="pk-button" data-variant="primary"><svg data-icon="save"></svg>Save</button>
```

```js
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
};
```

### Large, in an empty panel

```html
<section class="pk-panel" style="height: 120px; place-content: center; align-items: center">
    <span class="pk-spinner" data-size="large" role="status" aria-label="Loading"></span>
</section>
```

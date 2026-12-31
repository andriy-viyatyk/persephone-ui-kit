---
title: "Tag"
summary: "A word or a number that belongs to the thing beside it: a state, a kind, a count. On a <button> it is a filter that is on or off."
---

# Tag

No script: classes on native elements.

## Rules

- One or two words. A sentence is a text, not a tag.
- A tone only for a state: success, warning, danger, info. A kind or a count has none, or the colours lose their meaning.
- The word says the state, the colour only repeats it: “Failed”, not a red “Tests”.
- Not for an action. A tag that does something other than filter is a button.
- A tag that can be removed is a `<span>` with a pk-tag-remove button in it, whose aria-label names the tag.
- For tags that the user types, take a tags input.

## Classes and attributes

- `pk-tag`: On a `<span>`, or on a `<button>` for a filter.
- `data-tone`: success, warning, danger or info.
- `aria-pressed="true"`: On a `<button>`: the filter is on.
- `pk-tag-remove`: On a `<button>` with the icon close, at the end of the tag.
- `pk-tag-text`: On a `<span>` around a long text: it is cut off when there is no room.
- `disabled`: On a `<button>`, as in HTML.

## Examples

### States

```html
<span class="pk-tag" data-tone="success">Passed</span>
<span class="pk-tag" data-tone="warning">Slow</span>
<span class="pk-tag" data-tone="danger">Failed</span>
<span class="pk-tag" data-tone="info">New</span>
<span class="pk-tag" data-tone="success"><svg data-icon="check"></svg>Passed</span>
<span class="pk-tag" data-tone="danger"><span class="pk-dot"></span>Offline</span>
```

### Kinds and counts

```html
<span>notes.md</span>
<span class="pk-tag">Markdown</span>
<span class="pk-tag"><svg data-icon="git"></svg>main</span>
<span class="pk-tag">3</span>
<span class="pk-tag">128</span>
```

### Filters

Buttons

```html
<button class="pk-tag" aria-pressed="true">Open</button>
<button class="pk-tag" aria-pressed="false">Closed</button>
<button class="pk-tag" aria-pressed="false">Mine</button>
<button class="pk-tag" aria-pressed="false" disabled>Archived</button>
```

### Can be removed

```html
<span class="pk-tag">*.ts<button class="pk-tag-remove" aria-label="Remove *.ts" title="Remove"><svg data-icon="close"></svg></button></span>
<span class="pk-tag">*.css<button class="pk-tag-remove" aria-label="Remove *.css" title="Remove"><svg data-icon="close"></svg></button></span>
<span class="pk-tag" data-tone="warning">node_modules<button class="pk-tag-remove" aria-label="Remove node_modules" title="Remove"><svg data-icon="close"></svg></button></span>
```

```js
root.addEventListener("click", (event) => {
    event.target.closest(".pk-tag-remove")?.closest(".pk-tag").remove();
});
```

### Too long

```html
<div style="width: 220px">
    <span class="pk-tag"><svg data-icon="git"></svg><span class="pk-tag-text">feature/forecast-for-two-weeks</span></span>
</div>
```

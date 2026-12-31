---
title: "Tooltip"
summary: "A short explanation, when the mouse rests on something. Write a title as always; one call shows all of them in the look of the kit."
---

# Tooltip

`import { startTooltips, setTooltip } from "@persephone-ui/core";`

## Rules

- Call startTooltips() once, when the page starts. It is for every title on the page, also for elements that come later.
- Every icon button has a title, and an aria-label with the same text.
- A tooltip is a hint. What the user has to know stands on the page, because a tooltip is easily missed and doesn't exist on a touch screen.
- Don't repeat the text of a button. Add what it doesn't say, for example the key: “Save, Ctrl+S”.
- The button of something that is open, with aria-haspopup and aria-expanded="true", shows none. The components set both.
- Nothing to click on belongs in it. Take a popover for that.
- While the mouse is on an element its title is empty, so that the browser doesn't show it too. A new title that is written then is shown at once, and one that is taken away stays away.

## Functions

- `startTooltips()`: Shows all titles as tooltips. Returns a function that ends it.
- `title`: The text, on any element. A line break in it is a line break in the tooltip.
- `setTooltip(element, content)`: For more than a text: an element, or a function that is asked when the tooltip opens. The function may return a promise; until then the title is shown.
- `setTooltip(element, undefined)`: Takes it away.
- `Item: tooltip`: The items of a list, a tree, a select, a segmented control, a tab list and a panel stack have this option: a text, or a function as for setTooltip.

## Types

```ts
function startTooltips(): () => void;

function setTooltip(element: Element, content: TooltipContent | (() => TooltipContent | Promise<TooltipContent>)): void;

type TooltipContent = string | Node | undefined;

type ItemTooltip = string | (() => TooltipContent | Promise<TooltipContent>);
```

## Examples

### Titles

After the first one the others in the row come at once

```html
<button class="pk-icon-button" aria-label="New file" title="New file, Ctrl+N"><svg data-icon="new-file"></svg></button>
<button class="pk-icon-button" aria-label="Open file" title="Open file, Ctrl+O"><svg data-icon="folder-open"></svg></button>
<button class="pk-icon-button" aria-label="Save" title="Save, Ctrl+S"><svg data-icon="save"></svg></button>
<button class="pk-button" title="Gets the last version of all files&#10;Your own changes stay">Pull</button>
<span class="pk-tag" title="C:\data\weather\2026\december\stations\measurements-of-all-stations-in-the-north-west.csv"><span class="pk-tag-text">measurements.csv</span></span>
```

```js
startTooltips();
```

### More than a text

```html
<span class="pk-tag">Station 12</span>
<button class="pk-button" title="stations.csv">File details</button>
```

```js
const [station, file] = root.children;

setTooltip(station, () => {
    const details = document.createElement("div");
    details.innerHTML = "<strong>Station 12</strong><br>Lviv, 289 m<br>Last data 4 minutes ago";
    return details;
});

// Shows its title until the details are there.
setTooltip(file, async () => {
    await new Promise((done) => setTimeout(done, 700));
    return "stations.csv\n14 KB, changed today at 9:41";
});
```

---
title: "Collapsible panels"
summary: "Panels that open and close with their header: one alone, or a stack of them in a sidebar, where one is always open."
---

# Collapsible panels

`import { PanelStack } from "@persephone-ui/core";`

## Rules

- For a sidebar with several lists take PanelStack: one panel is open and has all the room, the others are only their headers.
- A click on a header opens that panel. A click on the header of the open one opens the one before it again.
- The content of a panel in a stack is made when it is opened for the first time, when content is a function. After that it stays, also while the panel is closed.
- A stack fills its container, so the container needs a height. Put it on the ground of the page and not into a panel, because each part of it is a panel.
- For a single part that isn't always needed, such as more settings, take `<details class="pk-panel">`. It needs no script and is as high as its content.
- Several `<details>` with the same name close each other; then all may be closed too.
- Don't hide what the user needs in a closed panel. The title has to say what is in it.

## Elements, options and members

- `<details class="pk-panel">`: One collapsible panel. With the attribute open it is open at the beginning.
- `<summary class="pk-panel-header">`: Its header, the first element in it. It has the arrow by itself; the rest is as in every header: pk-panel-title, and pk-push for what goes to the right end.
- `PanelStack: items`: The panels from top to bottom. To add or remove one, give a new array with update({ items }); the content of the others stays.
- `PanelStack: value`: The value of the open panel. Without it, or with null, the first one is open. stack.value is always the current one, null without panels.
- `PanelStack: onChange(value, panel)`: The user has opened another panel. Not called after update.
- `PanelStack: focus()`: Goes to the header of the open panel. For what is in it, call focus() of that.
- `Panel: value, label`: What tells it from the others, and its title.
- `Panel: content`: An element, or a function that makes it when it is needed.
- `Panel: icon, tooltip`: The name of an icon, or an element; and more than the title says, a text or a function that makes it when it is shown.
- `Panel: name`: Written as data-name on the panel, for tests and agents.
- `Panel: actions`: One or several elements at the right end of the header, such as icon buttons or a tag. A click on a button there doesn't open or close the panel.
- `Panel: padding`: true: the content keeps a distance to the edges, for a text or a form. A list reaches them.
- `Keys`: Tab goes from header to header, Enter or Space opens.

## Types

```ts
class PanelStack {
    constructor(props?: PanelStackProps);
    readonly value: string | null;
    focus(): void;
}

interface PanelStackProps {
    items?: StackPanel[];
    value?: string | null;
    onChange?: (value: string, panel: StackPanel) => void;
}

interface StackPanel {
    value: string;
    label: string;
    name?: string;
    icon?: IconName | Element;
    tooltip?: ItemTooltip;
    actions?: Element | Element[];
    content: Element | (() => Element);
    padding?: boolean;
}
```

Elsewhere: `ItemTooltip` in [Tooltip](tooltip.md).

## Examples

### A sidebar

One panel is always open

```html
<div class="sidebar" style="width: 260px; height: 380px"></div>
<span class="result"></span>
```

```js
const list = (label, icon, ...names) => () => new List({ label, items: names.map((name) => ({ value: name, label: name, icon })) }).mount();
const button = (name, title) => {
    const element = document.createElement("button");
    element.className = "pk-icon-button";
    element.title = title;
    element.setAttribute("aria-label", title);
    element.append(icon(name));
    return element;
};
const count = document.createElement("span");
count.className = "pk-tag";
count.textContent = "3";
const about = document.createElement("div");
about.textContent = "12 stations by the sea and in the mountains. They answer every five minutes.";

const sidebar = new PanelStack({
    value: "stations",
    items: [
        { value: "stations", label: "Stations", icon: "home", actions: [button("refresh", "Refresh"), button("plus", "Add a station")],
            content: list("Stations", "home", "Airport", "Castle hill", "Harbour", "Lighthouse", "University") },
        { value: "bookmarks", label: "Bookmarks", icon: "bookmark", actions: count, content: list("Bookmarks", "bookmark", "Radar", "Tides", "Warnings") },
        { value: "history", label: "History", icon: "history", content: list("History", "log", "Today", "Yesterday") },
        { value: "about", label: "About", icon: "info", padding: true, content: about },
    ],
    onChange: (value) => (root.querySelector(".result").textContent = "Open: " + value),
});
root.querySelector(".sidebar").append(sidebar.mount());
```

### One panel, without a script

```html
<details class="pk-panel" open>
    <summary class="pk-panel-header"><span class="pk-panel-title">More settings</span></summary>
    <div class="pk-panel-body">
        <label class="pk-field" style="width: 200px">
            <span class="pk-field-label">Timeout, seconds</span>
            <input class="pk-input" value="30">
        </label>
    </div>
</details>
<details class="pk-panel">
    <summary class="pk-panel-header">
        <svg data-icon="log"></svg>
        <span class="pk-panel-title">Log</span>
        <button class="pk-icon-button pk-push" title="Clear the log" aria-label="Clear the log"><svg data-icon="clear-list"></svg></button>
    </summary>
    <div class="pk-panel-body">10:00 Station answers<br>10:05 Station answers</div>
</details>
```

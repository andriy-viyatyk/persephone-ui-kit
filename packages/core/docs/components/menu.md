---
title: "Menu"
summary: "A list of actions behind a button, or at the mouse as a context menu."
---

# Menu

`import { Menu } from "@persephone-ui/core";`

## Rules

- For actions. To choose a value of a form take radio buttons or a list, because a menu doesn't show what is chosen while it is closed.
- What people need all the time is a button of its own, not an item in a menu.
- Every action of a context menu can be reached without it too, for example with a button.
- Items that belong together are a group: startGroup is on the first of them. What deletes something has danger and is the last group.
- Give an icon only to the items that need one. When one has an icon, the texts of all are moved in line.
- An item that can't be used now is disabled. One that never makes sense here is left out, with hidden.
- Not more than one level of submenus.
- hotKey is only shown. The page has to listen for the key itself.
- A menu that can get longer than 20 items needs the option search, so that it has a search field.

## Options and members

- `button`: A click on it opens and closes the menu. It stays pressed while the menu is open.
- `items`: A list of items; or a function that returns it, asked every time the menu opens.
- `search`: The text in an empty search field. With it a menu of more than 20 items has such a field, without it none has.
- `label`: The name of the menu, when it has no button with one.
- `placement`: “bottom-start” is the default. Also “bottom-end” for a button at the right edge, “right-start” and others.
- `onOpen, onClose(reason)`: Called after it opened, and after it closed: “user”, “page” with close(), “dispose”, or “anchor”, when what it stood at is removed or hidden.
- `within`: The part of the page it belongs to: it closes when this is removed or hidden. For a menu at the mouse, which has no element that could tell.
- `open(event)`: Opens it at the mouse, for a context menu. open(element) opens it beside an element.
- `close(), toggle(), isOpen`: For a page that opens it by itself.
- `refresh()`: Asks the function for the items again, while the menu is open.
- `update({ … })`: Changes the options that are given, also while it is open.
- `dispose()`: When it is no longer needed. Not necessary when its button is removed too.
- `Item: label, onClick`: The text and what it does. The menu is closed before onClick is called.
- `Item: icon, hotKey`: The name of an icon, or an element; and the key that does the same.
- `Item: name`: Written as data-name on the item, for tests and agents.
- `Item: disabled, danger`: Can't be used now; deletes something.
- `Item: selected`: true: has a check mark. false: could have one.
- `Item: startGroup, hidden`: Has a line above it; is left out.
- `Item: items`: The items of a menu beside it.

## Types

```ts
class Menu {
    constructor(props: MenuProps);
    refresh(): void;
    readonly isOpen: boolean;
    open(at?: Anchor): void;
    close(): void;
    cancel(): void; // What Escape and a click on its button do.
    toggle(at?: Anchor): void;
}

interface MenuProps {
    items: MenuItem[] | (() => MenuItem[]);
    label?: string;
    search?: string;
    button?: HTMLElement;
    placement?: Placement;
    onOpen?: () => void;
    onClose?: (reason: CloseReason) => void;
    within?: Element;
}

interface MenuItem {
    label: string;
    name?: string;
    onClick?: () => void;
    icon?: IconName | Element;
    hotKey?: string;
    disabled?: boolean;
    danger?: boolean;
    selected?: boolean;
    startGroup?: boolean;
    hidden?: boolean;
    items?: MenuItem[];
}
```

Elsewhere: `Anchor` in [Popover](popover.md), `CloseReason` in [Popover](popover.md), `Placement` in [Popover](popover.md).

## Examples

### Behind a button

```html
<button class="pk-button"><svg data-icon="folder-open"></svg>File</button>
<button class="pk-icon-button" aria-label="More" title="More"><svg data-icon="more-vert"></svg></button>
<span class="result"></span>
```

```js
const [file, more] = root.querySelectorAll("button");
const result = root.querySelector(".result");
const say = (text) => () => (result.textContent = text);

new Menu({
    button: file,
    items: [
        { label: "New page", icon: "new-file", hotKey: "Ctrl+N", onClick: say("New page") },
        { label: "Open file…", icon: "folder-open", hotKey: "Ctrl+O", onClick: say("Open file") },
        {
            label: "Open recent",
            icon: "history",
            items: [
                { label: "weather.rest.json", onClick: say("weather.rest.json") },
                { label: "stations.csv", onClick: say("stations.csv") },
                { label: "notes.md", onClick: say("notes.md") },
            ],
        },
        { label: "Save", icon: "save", hotKey: "Ctrl+S", disabled: true },
        { label: "Delete file", icon: "delete", danger: true, startGroup: true, onClick: say("Delete file") },
    ],
});

let wraps = true;
new Menu({
    button: more,
    items: () => [
        { label: "Wrap lines", selected: wraps, onClick: () => (wraps = !wraps) },
        { label: "Copy all", hotKey: "Ctrl+Shift+C", onClick: say("Copy all") },
    ],
});
```

### Context menu

Right click on the box

```html
<div class="pk-panel" style="padding: 24px; text-align: center">stations.csv</div>
```

```js
const fileMenu = new Menu({
    label: "stations.csv",
    items: [
        { label: "Open", icon: "open-file" },
        { label: "Open with", items: [{ label: "Grid" }, { label: "Text" }] },
        { label: "Rename", icon: "rename", hotKey: "F2", startGroup: true },
        { label: "Delete", icon: "delete", hotKey: "Del", danger: true },
    ],
});
root.querySelector(".pk-panel").oncontextmenu = (event) => {
    event.preventDefault();
    fileMenu.open(event);
};
```

### One of several, and a long list

More than 20 items have a search field

```html
<button class="pk-button">Sort by name</button>
<button class="pk-button">Language: Markdown</button>
```

```js
const [sort, language] = root.querySelectorAll("button");

new Menu({
    button: sort,
    items: () =>
        ["name", "date", "size"].map((key) => ({
            label: "By " + key,
            selected: sort.textContent.endsWith(key),
            onClick: () => (sort.textContent = "Sort by " + key),
        })),
});

const languages = ("Bash,C,C#,C++,CSS,Dart,Go,GraphQL,HTML,Java,JavaScript,JSON,Kotlin,Lua,Markdown,PHP,PowerShell,Python," +
    "R,Ruby,Rust,SQL,Swift,TypeScript,XML,YAML").split(",");
new Menu({
    button: language,
    search: "Find a language",
    items: () =>
        languages.map((name) => ({
            label: name,
            selected: language.textContent === "Language: " + name,
            onClick: () => (language.textContent = "Language: " + name),
        })),
});
```

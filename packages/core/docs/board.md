---
title: "Boards, and pages without a build"
summary: "The files of the kit that a board copies into its folder, how to load them, a small board to start from, and how to update an old copy."
---

# Boards, and pages without a build

A Persephone board is plain HTML and JavaScript, and has **its own copy of the kit** in its folder. So it works the same in every version of Persephone, in the VS Code
extension “Persephone Boards”, and from any web server. It never loads the kit from somewhere else.

## The files

They lie in `lib/ui-kit` of the board. Persephone copies them there, with `boards.copyUiKit`, and a board that it makes has the first row already. Elsewhere
`npm run build:board` in the repository of the kit writes them to `dist/board`, and you copy them yourself:

| Copy | For |
|---|---|
| `core.js`, `core.css`, `render-grid.js`, `VERSION.txt`, `LICENSE.txt` | every board |
| `dates.js`, `dates.css` | [dates and times](../../dates/docs/index.md) |
| `advanced.js`, `advanced.css` | the [advanced components](../../advanced/docs/index.md) |
| `av-grid.js`, `av-grid.css`, and the files of dates and advanced | the [data grid](../../av-grid/docs/index.md) |
| `markdown-viewer.js`, `markdown-viewer.css`, `markdown-viewer.licenses.md` | the [Markdown viewer](../../markdown-viewer/docs/index.md) |

- **Copy only what the board uses.** What is missing can be added later, from the same version.
- **Never change a file, and never mix versions.** The first line of each says which one it is.

## Load them

All pages of this documentation import by the name of the package. In a board write the path of the file:

| In the examples | In a board |
|---|---|
| `from "@persephone-ui/core"` | `from "./lib/ui-kit/core.js"` |
| `from "@persephone-ui/dates"` | `from "./lib/ui-kit/dates.js"`, and `advanced` in the same way |
| `from "@persephone-ui/av-grid"` | `from "./lib/ui-kit/av-grid.js"` |
| `from "@persephone-ui/markdown-viewer"` | `from "./lib/ui-kit/markdown-viewer.js"` |
| `import "@persephone-ui/core/core.css"` | `<link rel="stylesheet" href="./lib/ui-kit/core.css">`, the same for the others |

The path is relative to the script that has the `import`: in `src/list.js` it begins with `../lib/`.

- **`<script type="module">`**, or `import` is an error. Modules don't load from `file://`: open the page in Persephone or from a server.
- **A strict policy**, `script-src 'self'; style-src 'self'`, is enough for the kit. Only `style="…"` in your own HTML, and in HTML inside of a Markdown text, has no effect then: write classes.
- **Order of the stylesheets:** `board-base.css` when the board has one, `core.css`, `dates.css`, `advanced.css`, `av-grid.css` and `markdown-viewer.css`, as far as the board has them, then your own.

## A small board

`style.css`:

```css
html, body { height: 100%; margin: 0; }
.my-page { height: 100%; }
.my-list { flex: 1; min-height: 0; }
```

`index.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Stations</title>
    <link rel="stylesheet" href="./lib/ui-kit/core.css">
    <link rel="stylesheet" href="./style.css">
</head>
<body>
    <div class="pk-page my-page">
        <section class="pk-panel">
            <header class="pk-panel-header">
                <h1 class="pk-panel-title">Stations</h1>
                <button class="pk-button pk-push" data-variant="primary" id="add">Add station</button>
            </header>
        </section>
        <section class="pk-panel my-list" id="list"></section>
    </div>
    <script type="module" src="./app.js"></script>
</body>
</html>
```

`app.js`:

```js
import { List, notify, startClearButtons, startTooltips } from "./lib/ui-kit/core.js";

startTooltips();
startClearButtons();

const items = [{ value: "harbour", label: "Harbour" }, { value: "airport", label: "Airport" }];
const list = new List({ label: "Stations", items, onChange: (value) => console.log(value) });
document.querySelector("#list").append(list.mount());

document.querySelector("#add").onclick = () => {
    items.push({ value: `station-${items.length + 1}`, label: `Station ${items.length + 1}` });
    list.update({ items: [...items] });
    notify("Station added");
};
```

How a good view looks: [design.md](design.md). Larger layouts, forms, loading and errors: [page.md](page.md). **The colours come by themselves**: Persephone and the VS Code extension set `--p-*` in every board, also when the
user changes the theme, and the kit follows. Elsewhere the page has Persephone's default theme.

## In the language of the user

Persephone and the VS Code extension say which language the user has. Replace the [texts of the kit](texts.md) as you replace your own, before the first component, and set `dateDefaults.locale` too. You don't
have to translate them: the language packs of Persephone, `assets/languages/<code>.lang.json` in its repository, have nearly all of them under `uikit.…`, with the names that they have in the kit.

## No frame around the page

Persephone draws a panel around a board. A board with a `.pk-page` has panels of its own, so it says `"ownPanels": true` in `board-manifest.json`: its panels then lie beside those of Persephone.
Nothing else is needed. `.pk-page` leaves out its padding there, and keeps it in an older Persephone and in VS Code.

## An old copy

`VERSION.txt` has the commit that the files were made from. The documentation of another version may be wrong for them, so before you change a board that has an old copy:

- **Either stay with it**, and read the documentation of that commit. Its address is in `VERSION.txt`.
- **Or update it first.** Read the [changelog](https://github.com/andriy-viyatyk/persephone-ui-kit/blob/main/CHANGELOG.md) from the date in `VERSION.txt` on, above all what is marked
  **Breaking**. Then replace all files of the kit at once (`boards.copyUiKit` with `update: true`), change what the changelog says, and look at every view of the board.

A board that works needs no update. Update it when it needs something new or a repair, and never without saying so.

---
title: "Advanced components"
summary: "Components made from the basic ones, which do more: tab list, find bar, path and tags input, suggestions below an input, number range, category list, image viewport, minimap."
---

# Advanced components: `@persephone-ui/advanced`

They are made only from what [`@persephone-ui/core`](../../core/docs/index.md) exports. When one does nearly what you need, look at its source: with the basic components and
[a class of your own](../../core/docs/extending.md) you can make yours.

```js
import "@persephone-ui/core/core.css";
import "@persephone-ui/advanced/advanced.css";
import { TagsInput } from "@persephone-ui/advanced";

const tags = new TagsInput({ label: "Tags", value: ["harbour"], onChange: (value) => console.log(value) });
element.append(tags.mount());
```

They work like all components of the kit; read [its index](../../core/docs/index.md) first. In a board, or a page without a build: [the files to copy](../../core/docs/board.md).

## Components

<!-- The list is made from the storybook: `npm run docs`. -->
<!-- components -->
- [Tab list](components/tab-list.md): Tabs below each other, for pages that the user opens, closes and moves. In a narrow list only the icons are seen, and a tab shows the rest above the page while the mouse is on it.
- [Tab bar](components/tab-bar.md): Tabs beside each other, above or below what they show, such as the sheets of a workbook. When there is no room for all, they scroll, and a button opens a menu with all of them.
- [Find bar](components/find-bar.md): Finds a text in a part of the page, says how often it is there, and goes from one place to the next: in a report, a document, a chat.
- [Path input](components/path-input.md): A field for a path, such as a category or a folder. Below it one finds what is there already, level by level.
- [Tags input](components/tags-input.md): A field with several words that the user types or picks: tags of a note, file patterns, addresses.
- [Suggestions](components/suggestions.md): A list below an input of the page, with what the user may mean, while anything else can be typed too: earlier searches, addresses, names.
- [Number range](components/number-range.md): From a number, up to a number, or both, for a filter. It can be typed, or entered with the mouse alone on a small calculator.
- [Category list](components/category-list.md): Names by which something beside it is filtered, with the number of what each one holds: tags, senders, kinds.
- [Tree with multi-selection](components/multi-tree.md): A tree as in a file manager: several items are selected with Ctrl and Shift, to delete, copy or drag them together.
- [Image viewport](components/image-viewport.md): Shows a picture or a drawing that the user can zoom and move: a photo, a map, a diagram.
- [Minimap](components/minimap.md): A small picture of a long page beside it, with a mark on what is in view: for a report, an article, a log.
<!-- /components -->

## Sums

`calculate("1200*1.2")` gives `1440`, and `undefined` when it isn't finished. The number range uses it; it is good for any field for a number.

## Another language

The texts of these components are in `advancedTexts`, and words such as “Close” or “From” in [`texts`](../../core/docs/helpers.md#the-texts-of-the-kit) of the core:

```js
Object.assign(advancedTexts, { newTab: "Нова вкладка", find: "Знайти" });
```

All of them have the type `AdvancedTexts`, see there.

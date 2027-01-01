---
title: "Finding things on a page"
summary: "For tests and agents: how to find a component, an item or a button in the page. Names, roles and states, and the fixed names of the parts that the kit draws by itself."
---

# Finding things on a page

Take the first of these that is enough:

1. **A `data-name`.** It says which one it is, and stays when the text, the language or the look changes.
2. **Role and name**, as a screen reader has them: `button "Save"`, `treeitem "Mail"`.
3. **A class of the kit**, only one that the page of the component describes.

## Names

| What | Its `data-name` |
|---|---|
| A whole component | Yours: `list.root.dataset.name = "stations"`. The kit never changes it |
| An item, or a button that you describe in an option | Its `name` |
| A part that the kit draws by itself | A fixed one, see below |

A fixed name says what the part is or does. It begins with the component where your page could have the same word for something of its own, such as “close”. It is the same in every such component, so
look for it in the one that you mean: `[data-name="rename-dialog"] [data-name="dialog-close"]`.

| Where | Fixed names |
|---|---|
| Dialog | `dialog-title`, `dialog-close` (the x) |
| Notification | `notification-close` (the x), `notifications-more` (the line that says how many wait) |
| Progress overlay | `progress-cover`, `progress-cancel` |
| Menu | A submenu has the `name` of the item that opens it, and `-menu`: `open-with-menu` |
| Tree | `try-again`, below a branch whose items couldn't be loaded |
| Tab list, tab bar | `close-tab`, `add-tab`, `add-tab-more` (its arrow); of a bar also `all-tabs` |
| Image viewport | `zoom-out`, `zoom-level`, `zoom-in` |
| Grid, list of columns | `grid-columns-list`, in it `reset-columns` |
| Grid, filter of a column | `grid-filter`, in it `filter-condition`, `filter-text`, `filter-clear`, `filter-apply`; the menu `filter-condition-menu` with the conditions by their `op`, such as `contains` |
| Markdown viewer | `copy`, of a block |

## Rows of lists and trees

- A row is an `option` or a `treeitem`. Its accessible name is its label alone: not the icon, not the buttons at its end, not what a page has added. A text in `trailing`, such as a number, is its description.
- Only the rows in view are in the page. Call `scrollTo(value)` first, or type in the search.
- The buttons in a row are for the mouse. A screen reader and the keyboard have the context menu for the same.

## States

What is there already says it: `aria-selected`, `aria-checked`, `aria-expanded`, `aria-disabled`, `aria-busy`, `disabled`, `checked`. `data-active` is the row where the keyboard is.
A menu, a dialog, a popover and a tooltip are in the page only while they are open.

For cells of a grid, and for clicking in it by script, see [look.md](../../av-grid/docs/look.md).

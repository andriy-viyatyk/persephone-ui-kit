---
title: "Design a view"
summary: "What makes a tool good to look at and quick to read: the frame, the room for the work, levels, which layout fits, where controls stand, how values and states look, and questions to check a finished view."
---

# Design a view

For tools that people open every day: think of an editor or a file manager, not of a website. Large areas with a picture, airy cards, long pages that scroll and explanations everywhere
are right there and wrong here. **The view is calm, and one sees at once what one came for.** Too tight is as bad as too airy.

This page is about how a view looks. What it does, for example when it saves, is decided by the page that is built, and how to write it is in [page.md](page.md).

## Principles

1. **The frame stands still.** The page itself never scrolls. Toolbar, side panels and status bar stay where they are; what scrolls is a list, a grid or a long form in its panel.
2. **The work gets the room.** What the user works with has about 70 % of the page. The rest is a frame in good proportion: squeezing it wins a few pixels and looks cheap.
3. **Levels can be seen.** Ground, panels on it with even gaps, headers larger than their content, labels lighter than values. When everything has the same size and weight, nothing is found.
4. **The important is visible at once.** The rest has a place of its own: in the details, in a tooltip, behind a menu, in a part that opens.
5. **What is used most is the easiest to see and to reach.** One thing in a view stands out. When three do, none does.
6. **Each thing is there once.** A title that repeats the tab, a count in two places, a label that says what the value says already: leave them out.

What follows is a menu and not a checklist. Take what fits the purpose.

## Which layout

Begin with what the user looks at most, and how many of them there are.

| What is shown | Layout |
|---|---|
| Many objects with the same fields | [grid](../../av-grid/docs/index.md) over the whole width; the details of the selected one in a panel beside it, so that the user keeps the place |
| Many objects that are known by their name | [list](components/list.md) at the left, 200 to 300 px, and the object in the large panel |
| Things in folders or groups | [tree](components/tree.md) at the left, the same way |
| Up to about eight objects with several values each | cards: panels of the same size beside each other, in a CSS grid |
| One object after the other, such as a review | the object large; the others in a narrow list, or only as previous and next |
| A few numbers that say how things are | a row of small panels, each with a label, a large number, and its change or target; below it what the numbers are made of |
| One text, picture or drawing | it fills the page; one toolbar above it |
| A few fields | a form in one column, not wider than about 480 px, with the main button below it |
| A table of a few rows | the grid as high as its rows, or an HTML table when it is tiny |

- **Two or three panels beside each other are enough.** A fourth belongs into tabs, a [popover](components/popover.md) or a part that opens.
- **Between panels of which one may need more room** lies a [splitter](components/splitter.md).
- **Panels in one row are equally high,** and what is beside each other begins on the same line.
- **Don't make panels for their own sake.** A panel holds one thing that belongs together. Three lines of text don't need three of them.

## Where things stand

| Place | What belongs there |
|---|---|
| Top | one bar: at the left the title, when the page has no other, and what decides what is seen (views, filters); at the right search, then the actions, the main one last. When the user comes to find something, search is the first at the left, and wide |
| Header of a panel | its title, a count as a [tag](components/tag.md), and the two or three actions for this panel |
| Left | how to get somewhere: list, tree, groups |
| Middle | the work |
| Right | what belongs to the selected thing: details, settings |
| Bottom | a small toolbar as a status bar: counts, the last refresh, something that runs |

- **At most one filled button** in a view, `data-variant="primary"`, and none when the main thing isn't a button, such as searching. The others are plain, and those in a header or a row mostly icons.
- **Icon and a short text** for the main actions; **only an icon,** with a tooltip, for what everybody knows: refresh, search, edit, delete, settings.
- **A bar holds five to seven controls.** What is used less goes behind one button with “…”, and is not made smaller.
- **An action stands beside what it changes:** for one value at the value, for a panel in its header, for the page at the top.
- **Groups come from distance,** not from lines and frames. Inside a panel a title and some space are enough.

## Text and values

- **Labels** in `--pk-text-muted`, values in `--pk-text`, what stands out in `--pk-text-strong`. In a list of `label: value` all values begin on the same line.
- **Three sizes of text** in a view are enough, and nothing is smaller than `--pk-font-size-small`.
- **Numbers** stand at the right in a column, with the same number of decimals, and with their unit in the header and not in each row.
- **Dates** have one format on the whole page, that of the user. “5 min ago” is good for what has just happened, with the exact time in the tooltip.
- **A state** is a [dot](components/dot.md) and a word in the normal colour of text. When nearly all are fine, only the others have one. Dots below each other are read at a glance; a column of coloured backgrounds accents every row the same, and so none.
- **A colour has one meaning** on the whole page, and is never the only sign. Without a meaning it is left out: a calm view is mostly grey, with one accent.
- **Long text** is cut with “…” and is complete in the tooltip. A name may take two lines in a title, never in a row.
- **No help text in the view.** The user opens it every day. What needs an explanation has it in a tooltip, or as the hint of a field.

## How the states look

A view is designed when these are, too. They are seen in the place where the content would be, and the frame around it stays:

- **Loading:** in the panel that waits, not over the whole page. What is there already stays visible.
- **Empty:** one line that says what is empty, and the one action that helps. No picture. Before anything is selected, the details say so in one line too.
- **An error:** in the place it is about, in words that say what the user can do.
- **Much:** 5,000 rows, a name of 80 letters, a number with nine digits.
- **Little:** one row, one number. A grid with two columns doesn't stretch them over the whole page.
- **Narrow:** 400 px. Which of the panels stays, and how does one get to the other? [How to write it](page.md#a-narrow-window).
- **Another theme:** a dark and a light one.

## Look at it

Ask in this order, in front of the running page and not of its code:

1. Does one see within two seconds what this view is for?
2. Does anything scroll that shouldn't, above all the page itself?
3. Does the work have most of the room, without a squeezed frame?
4. Are headers larger than content, and labels lighter than values? Are gaps even, and do edges that should be in line lie in line?
5. Does exactly one thing stand out, and is it the right one?
6. Is something there twice, or something that could wait behind a menu or in a tooltip? Is something hidden that is needed all the time?
7. Is there a text that somebody who opens this every day doesn't need?
8. How does it look empty, while loading, with an error, with very long and very many things, 400 px wide, in the other theme?
9. Is something made by hand that the kit has?

Repair what the answers show, the most disturbing first, and look again.

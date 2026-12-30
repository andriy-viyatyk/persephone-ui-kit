# @persephone-ui/render-grid

A framework-agnostic DOM virtualization engine: lists and grids of **100,000+ rows** that cost what
their viewport costs. Cells are absolutely positioned and pooled, so scrolling reuses elements
instead of creating them, and a full repaint of every visible cell makes no DOM insertions.
**No dependencies, no stylesheet.**

It is the engine under `@persephone-ui/av-grid`, extracted so that
anything else that scrolls a lot of things can use it on its own: a virtualized list, a combobox's
dropdown, a log view, a tile view. It is **12 kB gzipped**, about a sixth of the whole grid.

```bash
npm install @persephone-ui/render-grid
```

## A virtualized list

```html
<div id="host" style="height: 400px"></div>
```

```js
import { RenderGrid, applyCellStyle } from "@persephone-ui/render-grid";

const items = Array.from({ length: 100_000 }, (_, i) => `Item ${i + 1}`);

const list = new RenderGrid(document.getElementById("host"), {
    rowCount: () => items.length,
    columnCount: 1,
    rowHeight: 28,
    columnWidth: () => "100%",
    height: "100%",
    renderCell: (p) => {
        // Always in this order: the element already here, then a pooled one, then a new one.
        const el = p.previous ?? p.recycle?.() ?? document.createElement("div");
        applyCellStyle(el, p.style);          // its place and its size
        el.className = "item";
        el.textContent = items[p.row];
        return el;
    },
});

// After the data changes:
list.model.update({ all: true });
```

**The renderer puts the cell in its place**, with `applyCellStyle`. The engine computes `p.style` and does
not write it, because the element is yours: its class, its content, its listeners on an ancestor.
Without that line the cells lie on top of each other or in normal flow.

The other rule is the order in the first line. Without `p.previous` a full repaint costs about 12× as
much, and without `p.recycle()` every scrolled frame makes new elements.

## Documentation

[`docs/api.md`](docs/api.md) is the complete reference: every option, sticky rows and columns, reuse keys
for rows that are not all alike, keeping a cell's state across scrolling, rows measured from the DOM and
lists that follow their end (`MeasuredRowGrid`), and scrolling after a paint.

## Where it comes from

It was `av-render-grid`, in the repository of [av-grid](https://github.com/andriy-viyatyk/av-grid), up to version 2.16.1.
Now it is part of the Persephone UI kit: the lists of `@persephone-ui/core` and the grid of `@persephone-ui/av-grid` are
made with it.

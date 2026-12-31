---
title: "A long document"
summary: "A document or a report with its contents beside it, search and a minimap, and how to go to a heading."
---

# A long document

The contents on the left, the text with a [find bar](../../advanced/docs/components/find-bar.md) and a [minimap](../../advanced/docs/components/minimap.md) on the right, both of `@persephone-ui/advanced`. Take only what the
length of the text needs: below three screens the scrollbar is enough.

```html
<div style="display: flex; height: 560px">
    <section class="pk-panel contents" style="width: 220px">
        <header class="pk-panel-header"><h2 class="pk-panel-title">Contents</h2></header>
        <div class="pk-panel-body" data-flush></div>
    </section>
    <section class="pk-panel" style="flex: 1; min-width: 0; margin-left: var(--pk-gap-panels)">
        <header class="pk-panel-header">
            <h2 class="pk-panel-title">Tides of the year</h2>
            <button class="pk-icon-button pk-push find" title="Find" aria-label="Find"><svg data-icon="search"></svg></button>
        </header>
        <div style="display: flex; flex: 1; min-height: 0">
            <div class="pk-panel-body text" style="flex: 1"></div>
        </div>
    </section>
</div>
```

```js
const months = ["January", "February", "March", "April", "May", "June"];
const text = months.map((month) => `## ${month}\n\nThe highest water was *4.2 m*.\n\n| Station | Level |\n|---|--:|\n| North pier | 4.2 |\n| Lighthouse | 3.9 |\n`).join("\n");

const scroller = root.querySelector(".text");
const viewer = new MarkdownViewer({ text });
scroller.append(viewer.mount());

// Both lie in the same flex container as what is scrolled, right behind it.
const bar = new FindBar({ target: scroller, shortcuts: document });
scroller.after(bar.mount(), new Minimap({ target: scroller }).mount());
root.querySelector(".find").onclick = () => bar.open();

// Search in viewer.root: the minimap is a copy, with the same headings.
const headings = [...viewer.root.querySelectorAll("h1[data-anchor], h2[data-anchor], h3[data-anchor]")];
const contents = new List({
    label: root.querySelector(".contents h2"),
    items: headings.map((heading) => ({ value: heading.dataset.anchor, label: heading.textContent })),
    onChange: (name) => name && viewer.scrollToAnchor(name),
});
root.querySelector(".contents .pk-panel-body").append(contents.mount());
fillIcons(root);
```

## Headings

- `data-anchor` of a heading is its name in links, as on GitHub: “What's new?” is `whats-new`, a second one `whats-new-1`. Of “🚀 Features” it is
  `features`; a link as GitHub writes it, `#-features`, finds it too. Headings have no `id`, because two texts in a page
  may have the same ones.
- A link `[…](#whats-new)` in the text scrolls there by itself. `viewer.scrollToAnchor("whats-new")` does the same and returns whether there is such a heading.
  When it is in a closed `<details>`, that is opened.
- To open a document at a heading, call `scrollToAnchor` after its element is in the page.
- After an `update` with another text make the contents anew.

## Other things around it

- A page that is scrolled as a whole: `document.body.append(new Minimap().mount())`, and room for it at the right edge; the find bar gets `target: viewer.root`.
- Tables that the user wants to sort or filter are better in a [grid](../../av-grid/docs/index.md), opened by a [button on the table](blocks.md#buttons).
- Data at the beginning of the file, between two lines `---`, is shown as a block of code, also when comments stand before its first key. Take it off before, when nobody needs to see it.

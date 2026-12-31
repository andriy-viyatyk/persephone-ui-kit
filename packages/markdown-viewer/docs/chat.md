---
title: "A chat, and a text that is arriving"
summary: "One viewer for each message, an answer that arrives in pieces, scrolling along with it, and one search for all messages."
---

# A chat

One compact viewer for each message, all with the same options. One [find bar](../../advanced/docs/components/find-bar.md) of `@persephone-ui/advanced` for the element with all messages.

```html
<section class="pk-panel" style="height: 420px">
    <header class="pk-panel-header">
        <h2 class="pk-panel-title">Tides</h2>
        <button class="pk-icon-button pk-push find" title="Find" aria-label="Find"><svg data-icon="search"></svg></button>
    </header>
    <div style="display: flex; flex: 1; min-height: 0">
        <div class="pk-panel-body messages" style="flex: 1"></div>
    </div>
</section>
```

```js
const messages = root.querySelector(".messages");
const options = {
    compact: true,
    onLink: (url) => open(decodeURIComponent(url)),
    // An image tells its server that the text was read, and an address can carry data away.
    resolveUrl: (url, kind) => (kind === "image" ? undefined : url),
    blockButtons: (block) => (block.kind === "code" ? [{ icon: "open-link", label: "Open in the editor", onClick: () => open(block.text) }] : []),
};
const viewers = [];

function addMessage(text) {
    const viewer = new MarkdownViewer({ ...options, text });
    viewers.push(viewer);
    messages.append(viewer.mount());
    return viewer;
}

/** Returns a function that takes the pieces of an answer. */
function addAnswer() {
    const viewer = addMessage("");
    let text = "";
    let timer;
    return (piece) => {
        text += piece;
        timer ??= setTimeout(() => {
            timer = undefined;
            const isAtEnd = messages.scrollTop + messages.clientHeight > messages.scrollHeight - 20;
            viewer.update({ text }); // all that is there so far
            if (isAtEnd) messages.scrollTop = messages.scrollHeight; // unless the user has scrolled up
        }, 50);
    };
}

addMessage("When is the **high water** at the lighthouse?");
const write = addAnswer();
for (const piece of ["At 14:20, and ", "again at 02:45:\n\n```json\n", '{ "level": 4.2 }\n', "```\n"]) write(piece);

const bar = new FindBar({ target: messages, shortcuts: document });
messages.after(bar.mount());
root.querySelector(".find").onclick = () => bar.open();
fillIcons(root);
```

- **Give all of the text, not the new piece.** Only what is different is drawn. What is finished stays, and with it a selection, opened details, and the buttons and the scroll of
  code that is still growing.
- An update takes 1 to 3 ms for a message of up to 9 KB, 35 ms for 150 KB. The 50 ms above are for texts that arrive letter by letter.
- A block that your page draws, such as a diagram, stays code until its last fence has arrived: see [blocks.md](blocks.md#a-diagram-or-a-chart).
- The find bar follows by itself, also while an answer is arriving.
- To empty the chat: `for (const viewer of viewers.splice(0)) viewer.dispose()`, then `messages.replaceChildren()`.
- A single line break is a space in Markdown. To show what a user has typed just as it is, take no viewer, but `textContent` and `white-space: pre-wrap`.

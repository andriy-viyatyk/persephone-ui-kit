# The markdown viewer: `@persephone-ui/markdown-viewer`

Shows Markdown in a board, for example the messages of a chat, and later in Persephone. Its model is
`src/renderer/editors/markdown` of Persephone, about 2,900 lines, of which only the common part moves here.

## Decided

| What | Why |
|---|---|
| Highlighted code, and buttons on blocks such as code and tables: "Copy", "Open in…". | The user: boards need it. |
| No Mermaid. Who uses the viewer adds own kinds of blocks, by the language of the code block. | The user: it is another, larger library. |
| The minimap isn't part of it. | The user. It is `Minimap` in `core`. |
| Compact mode looks like the text of the board Agent Chat. | The user doesn't like Persephone's. |

## The compact mode

As in Agent Chat (`markdown.css` of that board). Persephone's compact mode has the same size, 14 px, but everything is pressed together.

| | Agent Chat | Persephone, compact |
|---|---|---|
| Font | `system-ui`, "Segoe UI", …; code in the font of the kit | its sans font |
| Line height | 1.6; headings 1.25; code 1.45 | 1.2; headings 1.1; code 1.3 |
| Below a paragraph, list, table, quote, code | 12 px | 3 px |
| Headings | 1.9, 1.5, 1.25, 1, 0.9, 0.85 em; 16 px above, 8 px below; a line below the first two | 1.4, 1.2, 1.05 em; 6 px above, 4 px below |
| Cell of a table | 6 px 12 px | 3 px 6 px |
| Code block | 12 px inside, on the colour of a panel with an edge | 6 px 10 px |
| Between items of a list | 0.25 em | 0.1 em |

No text gets smaller than 12 px: the last two headings are then 12.6 and 12 px, and code in a text 12.6 px.

## How step 1 is built

- `marked` and `DOMPurify` instead of `unified` with its plugins: 69 KB instead of 341 KB, both minified. With `highlight.js` and 40 languages the package has 278 KB, 88 KB compressed. Two boards use them already.
  Persephone's rules for untrusted documents have to be made anew for it, and tested, before it moves over.
- `highlight.js` instead of Monaco, with an option for another highlighter.
- What belongs to Persephone stays there and is given as options: where links lead, which pictures may load, wiki and guide links.

- A text gets no classes, ids and free styles in the page; Persephone allows all three. Links use names of their own (`data-anchor`).
- Images: from the web, the page's own place or `data:`, unless `resolveUrl` says otherwise. One that is left out becomes a link.

## How step 2 is built

- "Copy" is there by itself; `blockButtons` adds more, `onCopy` copies in another way. The buttons stand as in Persephone, half over the upper edge, while the mouse
  or the keyboard is there. Images below 100 x 48 px and those in a link have none.
- A table is copied as text with tabs, for Excel and the grid, and as HTML, for Word and Teams, as in Persephone and Agent Chat.
- `blocks` draws a block of code by its language. It returns an element or something like a `View`, so Persephone's `MermaidBlockView` fits.

## How step 3 is built

- The viewer compares the new text with the old one and draws only what is different, also inside of lists, quotes and tables. It needs no option for that.
- A block of code whose last fence is missing isn't given to `blocks`: half a diagram would only be an error. It also stays code at the end of a finished text.
- The search is `FindBar` in `core`, because a chat has many texts and one search. It looks as in Persephone; new: it finds text in code too, words only in the
  order in which they are typed, and follows the content. Persephone finds each word by itself, and nothing in code.
- An update takes 1 to 3 ms for a message of up to 9 KB, 10 ms for 47 KB, 35 ms for 157 KB: the text is read anew each time.

## How step 4 is built

- `packages/markdown-viewer/docs`: `index.md`, one page each for a chat, a long document, links and images, and blocks; `api.md` is generated.
- `dist/markdown-viewer.js`, one file for a page without a build: otherwise the pages couldn't say how a board loads the viewer.
- A link to a heading, and `scrollToAnchor`, scroll only what is around the text; the page outside moves no more than it has to.

## For Persephone, when it moves over

- Mermaid: `blocks: { mermaid }`, "Open in the editor" in `blockButtons`, and in `onCopy` the diagram as a picture.
- Its links `#…` written for the old names of headings (letters without accents only) are not found here.
- `::: mermaid` of Azure DevOps has to be changed into a block of code before the text is given to the viewer.

## Steps

1. [x] **Text.** All of Markdown in the kit's look, normal and compact; highlighted code; links; cleaning of unsafe HTML.
2. [x] **Blocks.** Buttons on code, tables and pictures; own kinds of blocks.
3. [x] **Changing text and search.** A message that is still arriving draws only what has changed; search with a count and next / previous.
4. [x] **Pages for agents**, and an example together with the minimap.

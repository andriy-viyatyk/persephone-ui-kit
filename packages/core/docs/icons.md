---
title: "Icons"
summary: "The names of all icons, and how to draw one."
---

# Icons

They have the colour of the text around them.

- In HTML: `<svg data-icon="save"></svg>`, and after adding it `fillIcons(element)`.
- By script: `button.prepend(icon("save"))`. `iconNames` has all names; one that doesn't exist throws.
- As an option of a component, such as `icon: "save"`: the name, or an element of your own.
- An icon of your own: an `<svg class="pk-icon" viewBox="0 0 24 24">` with `currentColor`. First look whether one of these fits.
- Some show something else than one expects: `transcript` is a microphone, `group` two squares in a frame and no people, `open-link` a bent arrow to the right, `tools` a wrench, `web-scraper` a
  net of dots. `arrow-left` and the others look like `chevron-…`; arrows with a shaft are `filter-arrow-up` and `filter-arrow-down`. There is none for people or a chat.
- An `<svg>` of another set has the right size by itself in a button, an input, a tag, a header, and as the `icon` of an item. Elsewhere give it the class.

`arrow-down`, `arrow-left`, `arrow-right`, `arrow-up`, `backspace`, `board`, `bookmark`, `bookmark-filled`, `calendar`, `case-sensitive`, `check`, `chevron-down`, `chevron-left`, `chevron-right`, `chevron-up`, `circle`, `clear-list`, `clock`, `close`, `columns`, `compact-view`, `compare`, `confirm`, `copy`, `cut`, `delete`, `download`, `drag-handle`, `draw-arrow`, `draw-line`, `draw-rectangle`, `duplicate`, `edit`, `error`, `extension`, `filter-arrow-down`, `filter-arrow-up`, `filter-table`, `folder`, `folder-open`, `folder-up`, `git`, `globe`, `group`, `help-circle`, `highlighter`, `history`, `home`, `info`, `key-off`, `lock`, `log`, `memory`, `minus`, `moon`, `more-horiz`, `more-vert`, `nav-panel`, `new-file`, `new-folder`, `new-window`, `next-track`, `normal-view`, `open-file`, `open-link`, `paste`, `pause`, `pin`, `pin-filled`, `play`, `plus`, `question`, `refresh`, `remove`, `rename`, `resize-handle`, `run`, `run-all`, `save`, `script-library`, `search`, `settings`, `shuffle`, `snip`, `sort-alpha`, `star`, `star-filled`, `stop`, `stroke-medium`, `stroke-thick`, `stroke-thin`, `success`, `sun`, `swap`, `tabs`, `tag`, `terminal`, `tools`, `transcript`, `translate`, `tree-collapsed`, `tree-expanded`, `undo`, `unlock`, `upload`, `view-landscape`, `view-landscape-big`, `view-list`, `view-portrait`, `view-portrait-big`, `volume`, `volume-muted`, `warning`, `web-scraper`, `wrap-text`

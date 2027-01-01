---
title: "Links, images and safety"
summary: "Where links lead, relative addresses, which images may load, and what is taken out of a text."
---

# Links, images and safety

`resolveUrl(url, kind)` is asked for each address when the text is drawn, `onLink(url, event)` when the user clicks.

```js
const folder = "C:/work/docs/";
const viewer = new MarkdownViewer({
    text: "See [the map](maps/My%20map.md), [the rules](#rules) and [the office](https://example.com).\n\n![Harbour](harbour.png)\n\n# Rules",
    resolveUrl: (url, kind) => {
        if (/^[a-z][a-z\d+.-]+:/i.test(url)) return kind === "link" ? url : undefined; // from the web: links, but no images
        return kind === "link" ? folder + url : "/files/" + url; // where your server or your board has the files
    },
    onLink: (url, event) => {
        if (/^https?:/.test(url)) window.open(url, "_blank", "noopener");
        else open(decodeURIComponent(url)); // "C:/work/docs/maps/My map.md"
    },
});
element.append(viewer.mount());
```

## Links

- An address in Markdown is relative to its document; the viewer doesn't know where that is, so it would be relative to your page. Change it in `resolveUrl`.
- Addresses are written as in HTML: a path needs `decodeURIComponent` before a file is opened with it.
- `onLink` also gets clicks with the middle button and with Ctrl: look at `event` when that should open a new tab.
- `#rules` scrolls to the heading by itself. It isn't given to `resolveUrl`, and only to `onLink` when there is no such heading.
- Without `resolveUrl` a link may be `http`, `https`, `mailto`, `tel`, `file` or a path. A scheme of your own, `my-app:…`, works when `resolveUrl` returns it.
- `undefined` leaves only the text of the link. So does an address that is empty, `[the map]()`: you aren't asked for it.
- When what `resolveUrl` returns changes, give another function with `update`: only the parts with other addresses are drawn anew.

## Images

- Without `resolveUrl` an image may come from the web, from the place of your page, or be in the text as `data:image/…`. Never from a disk or a network share.
- **For a text of an agent or a stranger return `undefined` for images.** One from the web tells its server that the text was read, and its address can carry data away.
- With `undefined` a link stands in the place of an image from the web, and its description in the place of any other.
- **What `resolveUrl` returns for an image is used without another check.** Don't return an address that you haven't looked at.
- An image is as wide as it is, and never wider than the text. `<img src="…" width="50%">` works in the text.

## What is taken out

HTML in the text is shown, for example `<details>`, `<kbd>` or a table. These are taken out:

- scripts, forms, frames, videos, SVG, stylesheets, and all `on…` attributes; of `<input>` only the checkboxes of a list of tasks stay, and they can't be changed
- classes and ids, so that a text can't look like a part of your page. An `id` becomes a `data-anchor`, to which links lead
- styles that move something or load something; colours, sizes, alignment and borders stay. On a page with the policy `style-src 'self'`, as some boards have it, the browser takes no notice of those either

The address of a link never runs a script, whatever `resolveUrl` returns.

# @persephone-ui/av-grid

A data grid for 100,000 rows and more: sorting, filters, search, editing, copy and paste with spreadsheets, pinned and grouped columns. Part of the
[Persephone UI kit](https://github.com/andriy-viyatyk/persephone-ui-kit). Plain TypeScript and CSS, no framework, no third-party dependency.

```bash
npm install @persephone-ui/core @persephone-ui/dates @persephone-ui/advanced @persephone-ui/av-grid
```

```js
import "@persephone-ui/core/core.css";
import "@persephone-ui/dates/dates.css"; // the filters use both
import "@persephone-ui/advanced/advanced.css";
import "@persephone-ui/av-grid/av-grid.css";
import { startTooltips } from "@persephone-ui/core";
import { AVGrid } from "@persephone-ui/av-grid";

startTooltips(); // once per page: cut off texts in cells and headers are shown as tooltips

const grid = AVGrid.create(element, {
    rows,
    columns: [
        { key: "id", name: "#", width: 80, dataType: "number", pinned: "left" },
        { key: "title", name: "Title", width: "100%" },
        { key: "state", name: "State", width: 110 },
        { key: "created", name: "Created", width: 120, displayFormat: "date" },
        { key: "isUrgent", name: "Urgent", width: 90, dataType: "boolean" },
    ],
    filterBar: true,
});
```

`element` is an element or a selector, and needs a height. Only `rows` is required: without `columns` they are found in the rows.

## Where it comes from

It was the package [`av-grid`](https://www.npmjs.com/package/av-grid) up to version 2.16.1. Options and behavior are mostly the same, but it has the look and the themes of the kit, other
stylesheets, and some other names: the [changelog](https://github.com/andriy-viyatyk/persephone-ui-kit/blob/main/CHANGELOG.md) lists them.

## Documentation

[`docs/index.md`](https://github.com/andriy-viyatyk/persephone-ui-kit/blob/main/packages/av-grid/docs/index.md), for people and for AI agents. It is in the package too, so it always belongs to the version that is installed:
`node_modules/@persephone-ui/av-grid/docs/index.md`.

All packages of the kit have the same version. Use them together in one version.

## License

MIT

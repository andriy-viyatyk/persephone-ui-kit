# @persephone-ui/core

The basis of the [Persephone UI kit](https://github.com/andriy-viyatyk/persephone-ui-kit): rounded controls on rounded panels, dense enough for a developer tool, in every theme
of [Persephone](https://github.com/andriy-viyatyk/persephone). Themes, icons, and the basic components: inputs, select, list, tree, menu, popover, dialog, notification, splitter.
Plain TypeScript and CSS, no framework, no third-party dependency.

```bash
npm install @persephone-ui/core
```

```js
import "@persephone-ui/core/core.css";
import { fillIcons, Select, startTooltips } from "@persephone-ui/core";

startTooltips(); // every title="…" is a tooltip in the look of the kit
fillIcons(); // draws <svg data-icon="save"></svg>

const method = new Select({
    label: "Method",
    items: [{ value: "GET", label: "GET" }, { value: "POST", label: "POST" }],
    onChange: (value) => console.log(value),
});
document.querySelector("#method").append(method.mount());
```

A button, an input, a checkbox and a panel are a class on a native element; a select, a list or a dialog is a TypeScript class. The documentation begins with the rules for both.

## Documentation

[`docs/index.md`](https://github.com/andriy-viyatyk/persephone-ui-kit/blob/main/packages/core/docs/index.md), for people and for AI agents. It is in the package too, so it always belongs to the version that is installed:
`node_modules/@persephone-ui/core/docs/index.md`.

All packages of the kit have the same version. Use them together in one version.

## License

MIT

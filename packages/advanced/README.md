# @persephone-ui/advanced

Components made from the basic ones of `@persephone-ui/core`, which do more: tab list and tab bar, find bar, path and tags input, suggestions, number range, category list, a
tree with multi-selection, image viewport, minimap. Part of the [Persephone UI kit](https://github.com/andriy-viyatyk/persephone-ui-kit). Plain TypeScript and CSS, no
framework, no third-party dependency.

```bash
npm install @persephone-ui/core @persephone-ui/advanced
```

```js
import "@persephone-ui/core/core.css";
import "@persephone-ui/advanced/advanced.css";
import { TagsInput } from "@persephone-ui/advanced";

const tags = new TagsInput({ label: "Tags", value: ["harbour"], onChange: (value) => console.log(value) });
element.append(tags.mount());
```

## Documentation

[`docs/index.md`](https://github.com/andriy-viyatyk/persephone-ui-kit/blob/main/packages/advanced/docs/index.md), for people and for AI agents. It is in the package too, so it always belongs to the version that is installed:
`node_modules/@persephone-ui/advanced/docs/index.md`.

All packages of the kit have the same version. Use them together in one version.

## License

MIT

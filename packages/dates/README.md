# @persephone-ui/dates

Fields and calendars for dates, ranges of dates and times, and functions for dates as texts. Part of the
[Persephone UI kit](https://github.com/andriy-viyatyk/persephone-ui-kit). Plain TypeScript and CSS, no framework, no third-party dependency.

```bash
npm install @persephone-ui/core @persephone-ui/dates
```

```js
import "@persephone-ui/core/core.css";
import "@persephone-ui/dates/dates.css";
import { DateInput } from "@persephone-ui/dates";

const start = new DateInput({ label: "Start", value: "2026-03-11", onChange: (value) => console.log(value) });
element.append(start.mount());
```

A date is a text, `"2026-03-11"`, and never a `Date`, so there is no time zone to go wrong.

## Documentation

[`docs/index.md`](https://github.com/andriy-viyatyk/persephone-ui-kit/blob/main/packages/dates/docs/index.md), for people and for AI agents. It is in the package too, so it always belongs to the version that is installed:
`node_modules/@persephone-ui/dates/docs/index.md`.

All packages of the kit have the same version. Use them together in one version.

## License

MIT

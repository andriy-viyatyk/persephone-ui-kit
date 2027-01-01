# persephone-ui-kit

Libraries for user interfaces in the style of [Persephone](https://github.com/andriy-viyatyk/persephone): rounded
controls on rounded panels, dense enough for a developer tool, in every Persephone theme. Plain TypeScript and CSS,
no framework.

They are made for Persephone itself, for its boards, and for the AI agents that write those boards.

**To build something with the kit, start with [`packages/core/docs/index.md`](packages/core/docs/index.md)**: setup, rules, and an index with one
page for each component. The data grid has [its own](packages/av-grid/docs/index.md), and so has the [Markdown viewer](packages/markdown-viewer/docs/index.md).

On npm: `@persephone-ui/core`, `dates`, `advanced`, `av-grid`, `markdown-viewer` and `render-grid`, all with the same version.

| Command | |
|---|---|
| `npm install` | once; Node 24 |
| `npm run dev` | the storybook at <http://localhost:5190>, straight from the source |
| `npm run build` | the packages into `packages/*/dist`, and the storybook |
| `npm run build:board` | the files that a board copies, into `dist/board`: [how a board uses them](packages/core/docs/board.md) |
| `npm run typecheck` | |
| `npm test` | |
| `npm run docs` | writes the generated pages for agents, after a change of a story or an option |

- What belongs in a component and what doesn't: [`docs/principles.md`](docs/principles.md)
- How it is built, and how to add a component: [`docs/architecture.md`](docs/architecture.md)
- What has changed for who uses it: [`CHANGELOG.md`](CHANGELOG.md)
- How a version gets on npm: [`docs/releasing.md`](docs/releasing.md)
- What is in progress, done and next: [`dev/status.md`](dev/status.md)

# persephone-ui-kit

Libraries for user interfaces in the style of [Persephone](https://github.com/andriy-viyatyk/persephone): rounded
controls on rounded panels, dense enough for a developer tool, in every Persephone theme. Plain TypeScript and CSS,
no framework.

They are made for Persephone itself, for its boards, and for the AI agents that write those boards.

**Status:** started. The first components are in review; nothing is published.

| Command | |
|---|---|
| `npm install` | once; Node 24 |
| `npm run dev` | the storybook at <http://localhost:5190>, straight from the source |
| `npm run build` | the packages into `packages/*/dist`, and the storybook |
| `npm run typecheck` | |

- How it is built, and how to add a component: [`docs/architecture.md`](docs/architecture.md)
- What is done and what comes next: [`docs/plan.md`](docs/plan.md)

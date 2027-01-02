# persephone-ui-kit

Start with [`dev/status.md`](dev/status.md): what is in progress, what waits for the user, what is next. Read
[`docs/architecture.md`](docs/architecture.md) before you change code, [`docs/principles.md`](docs/principles.md) before you add anything to a component, and [`docs/grid.md`](docs/grid.md) before you change the grid.

To *use* the kit, in a page or a board, you need none of this: read [`packages/core/docs/index.md`](packages/core/docs/index.md).

## Tracking the work

| File | Holds | Change it |
|---|---|---|
| [`dev/status.md`](dev/status.md) | the work of today: in progress, waiting for the user, next | when a step starts, goes to review, gets feedback or ends |
| [`dev/plan.md`](dev/plan.md) | all steps in order, and open questions | when a step is approved, added or moved |
| [`dev/log.md`](dev/log.md) | what was done and when | when a step is approved |
| [`dev/decisions.md`](dev/decisions.md) | what was decided, by whom, and why | when the user decides or rejects something |
| [`dev/feedback.md`](dev/feedback.md) | what boards and pages were missing, before it is decided | when a board needed a workaround, and after a review |
| `dev/tasks/<name>.md` | the plan and progress of one large step | only when a step doesn't fit into one session, such as `av-grid` |

- A step goes: **in progress** → **in review** (the user looks at it) → **approved**. Only the user approves.
- Under "In progress" write what is done, what is missing and what was tested, so that a new session can go on from there.
- When a step is approved, tick it in the plan, add it to the log and empty "In progress", all in the commit of the step.
- "What's next?" or "let's continue" is answered from `status.md`. Check it against `git status` and `git log` first.

## How we work

- **One component at a time.** Build it, look at it in the storybook, show it to the user, change it until they are
  content. Don't start the next one before that.
- **Look at it in a browser** in the themes Persephone, Persephone Light and Monokai before you show it. Monokai has an
  accent that is almost grey and finds most mistakes with colours.
- **The kit is for many applications, not only for Persephone.** What is common goes into a component; what is specific stays in the application, and the
  component gets a class, an attribute or a hook for it. Better a second component made from the basic one than a basic one that can do everything:
  [`docs/principles.md`](docs/principles.md).
- **Persephone shows what is needed in practice.** Read the counterpart of a component in `C:\projects\persephone\src\renderer\uikit`, and where it is
  used. Carry over what others would need too, not all that it can do, and not its look.
- Persephone and the repository `av-grid` are read-only from here.
- **Only own code.** Code comes from Persephone, av-grid or this repository. Never copy from a UI kit made for a
  customer, and never name a customer here.
- Invented data only in examples.
- **What breaks a page that updates** goes into [`CHANGELOG.md`](CHANGELOG.md) with **Breaking** and what to change, in the same commit. New things that a
  page can use too, but without that word.
- After a change of a story, an option or its comment run `npm run docs`, and look at what it changed.
- Commit, push and publish only when the user asks.
